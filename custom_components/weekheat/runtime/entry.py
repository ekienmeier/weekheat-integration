"""The running Weekheat and the type of its config entry, shared by every surface (guideline H2).

It lives in the runtime layer, not in the integration's `__init__.py`, so that the surfaces (the
platforms, the flows, the WebSocket commands) can use it without importing each other (A2).
`async_start` builds and starts everything from the config entry; `WeekheatRuntime.stop` stops it.
"""

from collections.abc import Iterable
from dataclasses import dataclass, field, replace

from homeassistant.config_entries import ConfigEntry, ConfigSubentry
from homeassistant.core import CALLBACK_TYPE, HomeAssistant
from homeassistant.util.ulid import ulid_now

from ..const import SUBENTRY_ROOM
from ..domain.card_week import with_rules
from ..domain.constants import USUAL_WORKDAYS
from ..domain.plans import room_keywords, starter_plans
from ..domain.week import DayType, HomeWeek, week_for
from ..storage.codec import RoomRecord
from ..storage.settings import (
    decode_day_options,
    decode_exercise,
    decode_room,
    legacy_rules,
    without_rules,
)
from ..storage.store import WeekheatStore
from .card_reader import card_automation_of
from .days import DayKeeper
from .exercise import ExerciseClock
from .leftovers import start_leftover_checks
from .repairs import needed_entities, start_checks
from .room import RoomRunner
from .texts import PLAN_FREE_DAY, PLAN_WORKING_DAY, async_texts, type_names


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


async def async_open_store(hass: HomeAssistant) -> WeekheatStore:
    """Weekheat's store, loaded; an older one migrated with day types named in Home Assistant's
    language."""
    store = WeekheatStore(hass, type_names(await async_texts(hass)))
    await store.async_load()
    return store


async def async_home_week(
    hass: HomeAssistant, store: WeekheatStore, workdays: Iterable[str] = USUAL_WORKDAYS
) -> HomeWeek:
    """The home's week; if it has none yet, a new one (written now): the first day type on the
    `workdays`, the second on the others, named in Home Assistant's language."""
    names = type_names(await async_texts(hass))
    days = frozenset(workdays)
    return await store.async_ensure_week(
        lambda: week_for(DayType(ulid_now(), names[0]), DayType(ulid_now(), names[1]), days)
    )


async def async_new_record(
    hass: HomeAssistant, store: WeekheatStore, *, is_scheduled: bool = True
) -> RoomRecord:
    """A new room's record: the starter plans for the home's week, named in Home Assistant's
    language."""
    texts = await async_texts(hass)
    week = await async_home_week(hass, store)
    working, free = texts.text(PLAN_WORKING_DAY), texts.text(PLAN_FREE_DAY)
    return RoomRecord(starter_plans(ulid_now, working, free, week), is_scheduled=is_scheduled)


async def async_adopt_rules(hass: HomeAssistant, entry: ConfigEntry, store: WeekheatStore) -> None:
    """Move keyword rules the options still hold from before round 12 onto the rooms' plans
    (`with_rules`), then drop them from the options; nothing if they hold none."""
    rules = legacy_rules(entry.options)
    if rules is None:
        return
    for room_id in store.room_ids():
        record = store.record(room_id)
        if record is not None:
            await store.async_save_now(
                room_id, replace(record, plans=with_rules(record.plans, rules))
            )
    hass.config_entries.async_update_entry(entry, options=without_rules(entry.options))


def home_now(store: WeekheatStore, week: HomeWeek) -> tuple[HomeWeek, tuple[str, ...]]:
    """The home's week (the one given until the store has one) and every room's keywords."""
    records = (store.record(room_id) for room_id in store.room_ids())
    keywords = room_keywords([record.plans for record in records if record is not None])
    return store.week() or week, keywords


async def async_prepare_rooms(
    hass: HomeAssistant, entry: ConfigEntry, store: WeekheatStore
) -> None:
    """Give every room its record: the one a flow prepared, the one it had, or a new one."""
    rooms = room_subentries(entry)
    await store.async_adopt({room_id: room.unique_id for room_id, room in rooms.items()})
    for room_id in rooms:
        if store.record(room_id) is None:
            await store.async_save_now(room_id, await async_new_record(hass, store))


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
    store = await async_open_store(hass)
    week = await async_home_week(hass, store)
    await async_prepare_rooms(hass, entry, store)
    await async_adopt_rules(hass, entry, store)
    options = decode_day_options(entry.options) if entry.options else None
    runtime = WeekheatRuntime(store, DayKeeper(hass, options, lambda: home_now(store, week)))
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
