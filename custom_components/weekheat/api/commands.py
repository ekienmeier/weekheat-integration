"""Weekheat's WebSocket commands (decisions.md, round 7, point 3; guideline H8).

| Command | Who |
|---|---|
| `weekheat/subscribe` | every user: the snapshot, now and after every change |
| `weekheat/exception/set` | every user: set or remove a day's exception |
| `weekheat/plans/save` | administrators: a room's plans and week, from a revision |
| `weekheat/week/save` | administrators: the home's day types and week, from a revision |
| `weekheat/rooms/order` | administrators: the rooms' order (round 8, point 1) |

Each checks the message's shape, hands on to the runtime and answers with an error code the
frontend translates (guideline F4). Nothing here decides anything.
"""

from dataclasses import asdict
from typing import Any, Final

import probatio
from homeassistant.components.websocket_api.connection import ActiveConnection
from homeassistant.components.websocket_api.decorators import (
    async_response,
    require_admin,
    websocket_command,
)
from homeassistant.components.websocket_api.messages import event_message
from homeassistant.core import HomeAssistant
from homeassistant.helpers import config_validation as cv
from homeassistant.helpers.typing import VolDictType

from ..const import DOMAIN
from ..domain.exceptions import ExceptionDay, ExceptionKind
from ..runtime.entry import WeekheatConfigEntry, WeekheatRuntime
from ..runtime.exception_writer import ExceptionsCalendarError, async_set_exception
from ..runtime.room import PlansChangedError, PlansInvalidError, RoomRunner
from ..runtime.week_writer import WeekChangedError, WeekInvalidError, async_save_week
from ..storage.codec import decode_plans, decode_week
from .messages import Snapshot
from .panel import async_version
from .subscription import Subscription

NOT_RUNNING: Final = "not_running"  # the error while Weekheat is not set up or not running
UNKNOWN_ROOM: Final = "unknown_room"  # the error for a room Weekheat does not have
# A period as the frontend sends it: the store's JSON (`storage/codec.py`).
PERIOD: Final = probatio.Schema(
    {
        probatio.Required("start"): probatio.Match(r"^\d{2}:\d{2}$"),
        probatio.Optional("temperature"): probatio.Coerce(float),
        probatio.Optional("off"): bool,
    }
)
# A plan as the frontend sends it.
PLAN: Final = probatio.Schema(
    {
        probatio.Required("id"): cv.string,
        probatio.Required("name"): str,
        probatio.Required("periods"): [PERIOD],
        probatio.Optional("keywords"): [str],
    }
)
# A room's plans and week as the frontend sends them (`PlansJson`).
PLANS: Final = probatio.Schema(
    {
        probatio.Required("plans"): [PLAN],
        probatio.Required("day_types"): {cv.string: cv.string},
        probatio.Required("holiday"): cv.string,
        probatio.Required("own_weekdays"): {cv.string: cv.string},
    }
)
# The home's week as the frontend sends it (`WeekJson`).
WEEK: Final = probatio.Schema(
    {
        probatio.Required("day_types"): [
            {probatio.Required("id"): cv.string, probatio.Required("name"): str}
        ],
        probatio.Required("weekdays"): {cv.string: cv.string},
    }
)
# A day's exception as the frontend sends it: its kind, the day type's or plan's name, a note.
EXCEPTION: Final = probatio.Any(
    None,
    probatio.Schema(
        {
            probatio.Required("kind"): probatio.In([kind.value for kind in ExceptionKind]),
            probatio.Optional("name"): probatio.Any(None, str),
            probatio.Optional("note"): probatio.Any(None, str),
        }
    ),
)

# The message of `weekheat/subscribe`.
SUBSCRIBE: Final[VolDictType] = {probatio.Required("type"): "weekheat/subscribe"}
# The message of `weekheat/exception/set`; `exception` null removes the day's exception.
SET_EXCEPTION: Final[VolDictType] = {
    probatio.Required("type"): "weekheat/exception/set",
    probatio.Required("date"): cv.date,
    probatio.Required("exception"): EXCEPTION,
}
# The message of `weekheat/plans/save`; `revision` is the one the frontend started from.
SAVE_PLANS: Final[VolDictType] = {
    probatio.Required("type"): "weekheat/plans/save",
    probatio.Required("room_id"): cv.string,
    probatio.Required("revision"): cv.string,
    probatio.Required("plans"): PLANS,
}
# The message of `weekheat/week/save`; `revision` is the one the frontend started from.
SAVE_WEEK: Final[VolDictType] = {
    probatio.Required("type"): "weekheat/week/save",
    probatio.Required("revision"): cv.string,
    probatio.Required("week"): WEEK,
}
# The message of `weekheat/rooms/order`.
SET_ORDER: Final[VolDictType] = {
    probatio.Required("type"): "weekheat/rooms/order",
    probatio.Required("room_ids"): [cv.string],
}


def loaded_entry(hass: HomeAssistant) -> WeekheatConfigEntry | None:
    """Weekheat's config entry while it runs; None otherwise."""
    entries: list[WeekheatConfigEntry] = hass.config_entries.async_loaded_entries(DOMAIN)
    return entries[0] if entries else None


def running(
    hass: HomeAssistant, connection: ActiveConnection, msg_id: int
) -> WeekheatRuntime | None:
    """The running Weekheat; None (and the error sent) when it does not run."""
    entry = loaded_entry(hass)
    if entry is None:
        connection.send_error(msg_id, NOT_RUNNING, "Weekheat is not running")
        return None
    return entry.runtime_data


def running_room(
    hass: HomeAssistant, connection: ActiveConnection, msg: dict[str, Any]
) -> RoomRunner | None:
    """The room the message names; None (and the error sent) without it."""
    runtime = running(hass, connection, msg["id"])
    room = runtime.rooms.get(msg["room_id"]) if runtime else None
    if runtime is not None and room is None:
        connection.send_error(msg["id"], UNKNOWN_ROOM, "Weekheat has no such room")
    return room


@websocket_command(SUBSCRIBE)
@async_response
async def ws_subscribe(
    hass: HomeAssistant, connection: ActiveConnection, msg: dict[str, Any]
) -> None:
    """The snapshot, now and after every change, until the frontend unsubscribes."""
    entries: list[WeekheatConfigEntry] = hass.config_entries.async_entries(DOMAIN)
    if not entries:
        connection.send_error(msg["id"], NOT_RUNNING, "Weekheat is not set up")
        return
    version = await async_version(hass)

    def send(message: Snapshot) -> None:
        """Hand a snapshot to the frontend."""
        connection.send_message(event_message(msg["id"], {"snapshot": asdict(message)}))

    subscription = Subscription(hass, entries[0], send, connection.user.is_admin, version)
    connection.subscriptions[msg["id"]] = subscription.stop
    connection.send_result(msg["id"])
    subscription.start()


@websocket_command(SET_EXCEPTION)
@async_response
async def ws_set_exception(
    hass: HomeAssistant, connection: ActiveConnection, msg: dict[str, Any]
) -> None:
    """Make an exception the day's (null: remove it); every user may (round 1, point 7)."""
    runtime = running(hass, connection, msg["id"])
    if runtime is None:
        return
    try:
        await async_set_exception(
            hass, runtime.keeper, msg["date"], exception_day(msg["exception"])
        )
    except ExceptionsCalendarError as error:
        connection.send_error(msg["id"], str(error), "The exceptions calendar cannot be written")
        return
    connection.send_result(msg["id"])


def exception_day(sent: dict[str, Any] | None) -> ExceptionDay | None:
    """An exception as the frontend sent it; one that needs a name and has none is none."""
    if sent is None:
        return None
    kind = ExceptionKind(sent["kind"])
    name = (sent.get("name") or "").strip() or None
    note = (sent.get("note") or "").strip() or None
    if kind in {ExceptionKind.DAY_TYPE, ExceptionKind.PLAN} and name is None:
        return None
    return ExceptionDay(
        kind, name if kind in {ExceptionKind.DAY_TYPE, ExceptionKind.PLAN} else None, note
    )


@require_admin
@websocket_command(SAVE_PLANS)
@async_response
async def ws_save_plans(
    hass: HomeAssistant, connection: ActiveConnection, msg: dict[str, Any]
) -> None:
    """Store a room's plans and week; answers with their new revision."""
    room = running_room(hass, connection, msg)
    if room is None:
        return
    try:
        revision = await room.async_save_plans(decode_plans(msg["plans"]), msg["revision"])
    except PlansChangedError:
        connection.send_error(msg["id"], "plans_changed", "The plans were saved meanwhile")
    except PlansInvalidError as error:
        connection.send_error(msg["id"], "plans_invalid", ",".join(sorted(error.problems)))
    else:
        connection.send_result(msg["id"], {"revision": revision})


@require_admin
@websocket_command(SAVE_WEEK)
@async_response
async def ws_save_week(
    hass: HomeAssistant, connection: ActiveConnection, msg: dict[str, Any]
) -> None:
    """Store the home's week; answers with its new revision."""
    runtime = running(hass, connection, msg["id"])
    if runtime is None:
        return
    try:
        revision = await async_save_week(runtime, decode_week(msg["week"]), msg["revision"])
    except WeekChangedError:
        connection.send_error(msg["id"], "week_changed", "The week was saved meanwhile")
    except WeekInvalidError as error:
        connection.send_error(msg["id"], "week_invalid", ",".join(sorted(error.problems)))
    else:
        connection.send_result(msg["id"], {"revision": revision})


@require_admin
@websocket_command(SET_ORDER)
@async_response
async def ws_set_order(
    hass: HomeAssistant, connection: ActiveConnection, msg: dict[str, Any]
) -> None:
    """Show the rooms in this order; it must name every room once."""
    runtime = running(hass, connection, msg["id"])
    if runtime is None:
        return
    try:
        await runtime.store.async_set_order(msg["room_ids"])
    except ValueError:
        connection.send_error(msg["id"], "invalid_order", "The order must name every room once")
        return
    for room in runtime.rooms.values():
        room.notify()
    connection.send_result(msg["id"])


# Every command, registered by `async_setup_api`.
COMMANDS: Final = (ws_subscribe, ws_set_exception, ws_save_plans, ws_save_week, ws_set_order)
