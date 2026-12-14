"""A test home in Home Assistant's harness, for the runtime's tests.

The room "Bad" (sub-entry id "bad") has two fake thermostats that take a setpoint at once (unless
made unavailable or told to ignore writes), a window, and the starter plans. Workday counts Monday
to Friday unless a date is a holiday; the calendars answer from `events`. The home starts on
Monday 2026-11-16 at 05:00 in Vienna; `at` moves the time and lets every timer fire.
"""

import asyncio
from dataclasses import dataclass, field
from datetime import date, datetime, time, timedelta
from typing import Any
from zoneinfo import ZoneInfo

from freezegun.api import FrozenDateTimeFactory
from homeassistant.const import EVENT_LOGBOOK_ENTRY
from homeassistant.core import (
    Event,
    HomeAssistant,
    ServiceCall,
    ServiceResponse,
    SupportsResponse,
    callback,
)
from homeassistant.exceptions import HomeAssistantError
from homeassistant.util import dt as dt_util
from pytest_homeassistant_custom_component.common import MockConfigEntry, async_fire_time_changed

from custom_components.weekheat.const import DOMAIN, SUBENTRY_ROOM
from custom_components.weekheat.domain.constants import OFF_C
from custom_components.weekheat.domain.days import KeywordRule
from custom_components.weekheat.domain.exercise import ExerciseSettings
from custom_components.weekheat.domain.room import RoomConfig
from custom_components.weekheat.storage.codec import RoomRecord, encode_store
from custom_components.weekheat.storage.settings import DayOptions, encode_options, encode_room
from custom_components.weekheat.storage.store import STORE_KEY, STORE_VERSION

from ..domain.room_sim import STARTER

A, B = "climate.bad_a", "climate.bad_b"  # the room's thermostats
WINDOW = "binary_sensor.bad_window"  # its window
WORKDAY = "binary_sensor.workday_sensor"  # the Workday sensor
EXCEPTIONS = "calendar.weekheat_ausnahmen"  # the exceptions calendar
FAMILY = "calendar.familie"  # a keyword calendar
ROOM = RoomConfig("Bad", (A, B), windows=(WINDOW,), window_delay_seconds=30)  # the room
START = datetime(2026, 11, 16, 5, 0, tzinfo=ZoneInfo("Europe/Vienna"))  # Monday 05:00
ZONE = "Europe/Vienna"  # the home's time zone
MONDAY = START.date()  # the first day
# The day settings: "schulfrei" in the family calendar makes a day free.
DAY = DayOptions(
    WORKDAY, EXCEPTIONS, keyword_calendars=(FAMILY,), keyword_rules=(KeywordRule("schulfrei"),)
)


# The sub-entries: the room, and one of another type that Weekheat leaves alone.
SUBENTRIES = [
    {
        "data": encode_room(ROOM),
        "subentry_type": SUBENTRY_ROOM,
        "title": "Bad",
        "subentry_id": "bad",
        "unique_id": None,
    },
    {"data": {}, "subentry_type": "other", "title": "Other", "subentry_id": "x", "unique_id": None},
]
SETTLE_ROUNDS = 20  # loop rounds in which runs and writes finish


def targets(call: ServiceCall) -> list[str]:
    """The entities an action call is for."""
    entity_ids = call.data["entity_id"]
    return [entity_ids] if isinstance(entity_ids, str) else list(entity_ids)


@dataclass
class Home:
    """The test home."""

    hass: HomeAssistant  # Home Assistant
    freezer: FrozenDateTimeFactory  # the frozen clock
    hass_storage: dict[str, Any]  # Home Assistant's storage in the test
    taken: list[tuple[str, float]] = field(default_factory=list)  # the setpoints written
    holidays: set[date] = field(default_factory=set)  # dates Workday calls no workday
    events: dict[str, list[dict[str, str]]] = field(default_factory=dict)  # by calendar
    deaf: set[str] = field(default_factory=set)  # thermostats that ignore writes
    failing: set[str] = field(default_factory=set)  # thermostats whose action fails
    # The valve exercise: on Sundays, which no test reaches, unless a test sets another.
    exercise: ExerciseSettings = field(default_factory=lambda: ExerciseSettings("sun"))
    logged: list[str] = field(default_factory=list)  # the logbook entries, "name: message"
    entry: MockConfigEntry | None = None  # Weekheat's config entry, once set up

    async def prepare(self) -> None:
        """The time zone, the clock, the devices and the actions; nothing of Weekheat yet."""
        await self.hass.config.async_set_time_zone(ZONE)
        self.freezer.move_to(START)
        for entity_id in (A, B):
            self.thermostat(entity_id, OFF_C)
        self.hass.states.async_set(WINDOW, "off")
        self.hass.states.async_set(WORKDAY, "on", {"workdays": ["mon", "tue", "wed", "thu", "fri"]})
        for calendar in (EXCEPTIONS, FAMILY):
            self.hass.states.async_set(calendar, "off")
        self.register_actions()
        self.hass.bus.async_listen(EVENT_LOGBOOK_ENTRY, self._on_logbook)

    @callback
    def _on_logbook(self, event: Event) -> None:
        """Note a logbook entry."""
        self.logged.append(f"{event.data['name']}: {event.data['message']}")

    def register_actions(self) -> None:
        """Fake climate, Workday and calendar actions."""
        services = self.hass.services
        services.async_register("climate", "set_temperature", self._set_temperature)
        services.async_register("climate", "set_hvac_mode", self._set_hvac_mode)
        only = SupportsResponse.ONLY
        services.async_register("workday", "check_date", self._check_date, supports_response=only)
        services.async_register("calendar", "get_events", self._get_events, supports_response=only)

    def thermostat(self, entity_id: str, setpoint_c: float, mode: str = "heat") -> None:
        """Set a thermostat's state."""
        self.hass.states.async_set(
            entity_id, mode, {"temperature": setpoint_c, "current_temperature": 19.0}
        )

    def setpoint(self, entity_id: str) -> float:
        """A thermostat's setpoint."""
        state = self.hass.states.get(entity_id)
        assert state is not None
        return float(state.attributes["temperature"])

    async def _set_temperature(self, call: ServiceCall) -> None:
        """climate.set_temperature: the thermostats take it, unless deaf or unavailable."""
        for entity_id in targets(call):
            if entity_id in self.failing:
                raise HomeAssistantError(entity_id)
            state = self.hass.states.get(entity_id)
            if entity_id in self.deaf or state is None or state.state == "unavailable":
                continue
            self.taken.append((entity_id, float(call.data["temperature"])))
            self.thermostat(entity_id, float(call.data["temperature"]), state.state)

    async def _set_hvac_mode(self, call: ServiceCall) -> None:
        """climate.set_hvac_mode: the mode changes, the setpoint stays."""
        for entity_id in targets(call):
            self.thermostat(entity_id, self.setpoint(entity_id), call.data["hvac_mode"])

    async def _check_date(self, call: ServiceCall) -> ServiceResponse:
        """workday.check_date: Monday to Friday, except the holidays."""
        day: date = call.data["check_date"]
        return {WORKDAY: {"workday": day.weekday() < 5 and day not in self.holidays}}

    async def _get_events(self, call: ServiceCall) -> ServiceResponse:
        """calendar.get_events: the events of each calendar asked for."""
        return {key: {"events": self.events.get(key, [])} for key in targets(call)}

    def all_day(self, calendar: str, title: str, day: date) -> None:
        """Add an all-day event."""
        end = day + timedelta(days=1)
        self.events.setdefault(calendar, []).append(
            {"start": day.isoformat(), "end": end.isoformat(), "summary": title}
        )

    async def start(
        self,
        rooms: dict[str, RoomRecord] | None = None,
        *,
        options: bool = True,
        unique_id: str | None = None,
    ) -> MockConfigEntry:
        """Set Weekheat up with the room; the stored records default to the starter plans."""
        self.store({"bad": RoomRecord(STARTER)} if rooms is None else rooms)
        settings = encode_options(DAY, self.exercise) if options else {}
        subentries = [{**SUBENTRIES[0], "unique_id": unique_id}, *SUBENTRIES[1:]]
        self.entry = MockConfigEntry(domain=DOMAIN, options=settings, subentries_data=subentries)
        self.entry.add_to_hass(self.hass)
        assert await self.hass.config_entries.async_setup(self.entry.entry_id)
        await self.settle()
        return self.entry

    def store(self, rooms: dict[str, RoomRecord]) -> None:
        """Put records into Weekheat's store, before Weekheat starts."""
        data = encode_store(rooms)
        self.hass_storage[STORE_KEY] = {"version": STORE_VERSION, "key": STORE_KEY, "data": data}

    async def settle(self) -> None:
        """Let every run and write finish that does not wait for the clock.

        Background tasks are not waited for: a write that waits for a thermostat only ends when
        `at` moves the clock past its timeout.
        """
        for _ in range(SETTLE_ROUNDS):
            await self.hass.async_block_till_done()
            await asyncio.sleep(0)

    async def at(self, clock: str, days: int = 0) -> None:
        """Move the clock to a time of day (`days` later), firing every timer on the way."""
        now = dt_util.now()
        target = datetime.combine(
            now.date() + timedelta(days=days), time.fromisoformat(clock), now.tzinfo
        )
        while dt_util.now() < target:
            step = min(target, dt_util.now() + timedelta(minutes=1))
            self.freezer.move_to(step)
            async_fire_time_changed(self.hass, step)
            await self.settle()

    def take(self) -> list[tuple[str, float]]:
        """The setpoints written since the last call."""
        taken, self.taken = self.taken, []
        return taken
