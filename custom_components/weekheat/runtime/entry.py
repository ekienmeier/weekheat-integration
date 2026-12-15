"""The running Weekheat and the type of its config entry, shared by every surface (guideline H2).

It lives in the runtime layer, not in the integration's `__init__.py`, so that the surfaces (the
platforms, the flows, the WebSocket commands) can use it without importing each other (A2).
`async_start` builds and starts everything from the config entry; `WeekheatRuntime.stop` stops it.
"""

from dataclasses import dataclass, field

from homeassistant.config_entries import ConfigEntry, ConfigSubentry
from homeassistant.core import CALLBACK_TYPE, HomeAssistant
from homeassistant.util.ulid import ulid_now

from ..const import SUBENTRY_ROOM
from ..domain.plans import starter_plans
from ..storage.codec import RoomRecord
from ..storage.settings import (
    decode_day_options,
    decode_exercise,
    decode_room,
)
from ..storage.store import WeekheatStore
from .card_reader import card_automation_of
from .days import DayKeeper
from .exercise import ExerciseClock
from .leftovers import start_leftover_checks
from .repairs import needed_entities, start_checks
from .room import RoomRunner
from .texts import PLAN_FREE_DAY, PLAN_WORKING_DAY, async_texts


@dataclass
class WeekheatRuntime:
    """Weekheat at work: its store, the decided days and the rooms."""

    store: WeekheatStore  # the rooms' records
    keeper: DayKeeper  # the decided days
    rooms: dict[str, RoomRunner] = field(default_factory=dict)  # by the room's sub-entry id
    stops: list[CALLBACK_TYPE] = field(default_factory=list)  # what stops the home's listeners
    exercise: ExerciseClock | None = None  # the valve exercise, once started

    def stop(self) -> None:
        """Stop every room and listener (guideline H3); a second call does nothing."""
        for room in self.rooms.values():
            room.stop()
        stops, self.stops = self.stops, []
        for stop in stops:
            stop()


# Weekheat's config entry; its runtime_data is the running Weekheat.
type WeekheatConfigEntry = ConfigEntry[WeekheatRuntime]


def room_subentries(entry: ConfigEntry) -> dict[str, ConfigSubentry]:
    """The rooms' sub-entries, by sub-entry id."""
    return {
        room_id: subentry
        for room_id, subentry in entry.subentries.items()
        if subentry.subentry_type == SUBENTRY_ROOM
    }


async def async_new_record(hass: HomeAssistant, *, is_scheduled: bool = True) -> RoomRecord:
    """A new room's record: the starter plans, named in Home Assistant's language."""
    texts = await async_texts(hass)
    plans = starter_plans(ulid_now, texts.text(PLAN_WORKING_DAY), texts.text(PLAN_FREE_DAY))
    return RoomRecord(plans, is_scheduled=is_scheduled)


async def async_prepare_rooms(
    hass: HomeAssistant, entry: ConfigEntry, store: WeekheatStore
) -> None:
    """Give every room its record: the one a flow prepared, the one it had, or a new one."""
    rooms = room_subentries(entry)
    await store.async_adopt({room_id: room.unique_id for room_id, room in rooms.items()})
    for room_id in rooms:
        if store.record(room_id) is None:
            await store.async_save_now(room_id, await async_new_record(hass))


def room_runners(
    hass: HomeAssistant, entry: ConfigEntry, runtime: WeekheatRuntime
) -> dict[str, RoomRunner]:
    """A runner for each room."""
    return {
        room_id: RoomRunner(
            hass,
            room_id,
            decode_room(room.title, room.data),
            runtime.store,
            runtime.keeper,
            card_automation=card_automation_of(room.unique_id),
        )
        for room_id, room in room_subentries(entry).items()
    }


async def async_start(hass: HomeAssistant, entry: ConfigEntry) -> WeekheatRuntime:
    """Load the store, decide the days and start every room."""
    store = WeekheatStore(hass)
    await store.async_load()
    await async_prepare_rooms(hass, entry, store)
    options = decode_day_options(entry.options) if entry.options else None
    runtime = WeekheatRuntime(store, DayKeeper(hass, options))
    await runtime.keeper.async_refresh()
    runtime.stops.append(runtime.keeper.start())
    start_rooms(hass, entry, runtime)
    rooms = (room.config for room in runtime.rooms.values())
    runtime.stops.append(start_checks(hass, needed_entities(options, rooms)))
    imported = {room.unique_id for room in room_subentries(entry).values() if room.unique_id}
    runtime.stops.append(start_leftover_checks(hass, imported))
    return runtime


def start_rooms(hass: HomeAssistant, entry: ConfigEntry, runtime: WeekheatRuntime) -> None:
    """Start every room, and the valve exercise of them all."""
    runtime.rooms = room_runners(hass, entry, runtime)
    for room in runtime.rooms.values():
        room.start()
    runtime.exercise = ExerciseClock(hass, decode_exercise(entry.options), runtime.rooms)
    runtime.stops.append(runtime.exercise.start())
