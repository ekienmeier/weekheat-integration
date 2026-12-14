"""The running Weekheat and the type of its config entry, shared by every surface (guideline H2).

It lives in the runtime layer, not in the integration's `__init__.py`, so that the surfaces (the
platforms, the flows, the WebSocket commands) can use it without importing each other (A2).
`async_start` builds and starts everything from the config entry; `WeekheatRuntime.stop` stops it.
"""

import logging
from dataclasses import dataclass, field

from homeassistant.config_entries import ConfigEntry
from homeassistant.core import CALLBACK_TYPE, HomeAssistant

from ..const import SUBENTRY_ROOM
from ..storage.settings import (
    WORKDAY_SENSOR,
    decode_day_options,
    decode_exercise,
    decode_room,
)
from ..storage.store import WeekheatStore
from .days import DayKeeper
from .exercise import ExerciseClock
from .repairs import needed_entities, start_checks
from .room import RoomRunner

_LOGGER = logging.getLogger(__name__)  # Weekheat's log


@dataclass
class WeekheatRuntime:
    """Weekheat at work: its store, the decided days and the rooms."""

    store: WeekheatStore  # the rooms' records
    keeper: DayKeeper  # the decided days
    rooms: dict[str, RoomRunner] = field(default_factory=dict)  # by the room's sub-entry id
    stops: list[CALLBACK_TYPE] = field(default_factory=list)  # what stops the home's listeners
    exercise: ExerciseClock | None = None  # the valve exercise, once started

    def stop(self) -> None:
        """Stop every room and listener (guideline H3)."""
        for room in self.rooms.values():
            room.stop()
        for stop in self.stops:
            stop()


# Weekheat's config entry; its runtime_data is the running Weekheat.
type WeekheatConfigEntry = ConfigEntry[WeekheatRuntime]


def room_runners(
    hass: HomeAssistant, entry: ConfigEntry, runtime: WeekheatRuntime
) -> dict[str, RoomRunner]:
    """A runner for each room that has a record in the store."""
    runners = {}
    for room_id, subentry in entry.subentries.items():
        if subentry.subentry_type != SUBENTRY_ROOM:
            continue
        if runtime.store.record(room_id) is None:
            _LOGGER.warning("Weekheat has no plans for the room %s", subentry.title)
            continue
        config = decode_room(subentry.title, subentry.data)
        runners[room_id] = RoomRunner(hass, room_id, config, runtime.store, runtime.keeper)
    return runners


async def async_start(hass: HomeAssistant, entry: ConfigEntry) -> WeekheatRuntime:
    """Load the store, decide the days and start every room."""
    store = WeekheatStore(hass)
    await store.async_load()
    options = decode_day_options(entry.options) if WORKDAY_SENSOR in entry.options else None
    runtime = WeekheatRuntime(store, DayKeeper(hass, options))
    await runtime.keeper.async_refresh()
    runtime.stops.append(runtime.keeper.start())
    start_rooms(hass, entry, runtime)
    rooms = (room.config for room in runtime.rooms.values())
    runtime.stops.append(start_checks(hass, needed_entities(options, rooms)))
    return runtime


def start_rooms(hass: HomeAssistant, entry: ConfigEntry, runtime: WeekheatRuntime) -> None:
    """Start every room, and the valve exercise of them all."""
    runtime.rooms = room_runners(hass, entry, runtime)
    for room in runtime.rooms.values():
        room.start()
    runtime.exercise = ExerciseClock(hass, decode_exercise(entry.options), runtime.rooms)
    runtime.stops.append(runtime.exercise.start())
