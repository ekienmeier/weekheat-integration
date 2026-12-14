"""A room at work: one runner per room listens, decides with `domain/control/` and writes.

A room runs when one of its thermostats is back or set, a window opens (after its delay) or
closes, the room sensor changes, its next change is due, the days changed, every 15 minutes, and
when Home Assistant has started (decisions.md, round 3, point 9). Runs never overlap: one waits
for the other, like the room blueprint's `mode: queued`. A paused room (*Zeitplan* off) does not
run. The memory is stored at once when a hold starts or ends, otherwise a little later (round 4,
point 2).
"""

import asyncio
from dataclasses import dataclass, field
from datetime import datetime, timedelta

from homeassistant.const import ATTR_TEMPERATURE, STATE_ON
from homeassistant.core import (
    CALLBACK_TYPE,
    Event,
    EventStateChangedData,
    HomeAssistant,
    State,
    callback,
)
from homeassistant.helpers.event import (
    async_track_point_in_time,
    async_track_state_change_event,
    async_track_time_change,
)
from homeassistant.helpers.start import async_at_started
from homeassistant.util import dt as dt_util

from ..domain.control.context import Cause, RunCause
from ..domain.control.memory import RoomMemory, RoomRun, confirm_write
from ..domain.control.run import decide_run
from ..domain.exercise import ExercisePlan, ExerciseSettings, exercise_plan
from ..domain.periods import minute_of_day
from ..domain.plans import plan_for_day
from ..domain.report import run_report
from ..domain.room import RoomConfig
from ..domain.schedule import next_change, wanted_setpoint
from ..storage.codec import RoomRecord
from ..storage.store import WeekheatStore
from .days import REFRESH_MINUTES, DayKeeper
from .logbook import LOG_EXERCISE, async_log_run, async_log_text
from .readings import UNREACHABLE_STATES, number, room_readings
from .writer import async_exercise_valves, async_write

TICK_SECOND = 30  # the second of the 15-minute tick: after the day keeper's decision at second 5


def is_reachable(state: State | None) -> bool:
    """Whether a state is one of a device that can be reached."""
    return state is not None and state.state not in UNREACHABLE_STATES


def thermostat_cause(entity_id: str, old: State | None, new: State | None) -> RunCause | None:
    """Why a thermostat's change makes its room run: it is back, or its setpoint changed."""
    if not is_reachable(new):
        return None
    if not is_reachable(old):
        return RunCause(Cause.BACK, entity_id)
    old_c = number(old.attributes.get(ATTR_TEMPERATURE)) if old else None
    new_c = number(new.attributes.get(ATTR_TEMPERATURE)) if new else None
    return None if old_c == new_c else RunCause(Cause.SETPOINT, entity_id, new_c)


def is_hold_changed(before: RoomMemory, after: RoomMemory) -> bool:
    """Whether a run started or ended a hold (a window, or the room sensor)."""
    return before.is_held != after.is_held or before.is_room_closed != after.is_room_closed


@dataclass(eq=False)
class RoomRunner:
    """One room at work; it starts with `start`."""

    hass: HomeAssistant  # Home Assistant
    room_id: str  # the room's sub-entry id, its key in the store
    config: RoomConfig  # the room's configuration
    store: WeekheatStore  # where its record is
    keeper: DayKeeper  # the decided days
    _lock: asyncio.Lock = field(default_factory=asyncio.Lock)  # held while a run decides and writes
    _stops: list[CALLBACK_TYPE] = field(default_factory=list)  # what stops the listeners
    _timers: dict[str, CALLBACK_TYPE] = field(default_factory=dict)  # timers by what they wait for
    # The valves are being exercised: the thermostats' own changes are not changes by hand.
    is_exercising: bool = False

    def record(self) -> RoomRecord | None:
        """The room's stored record; None if the store has none."""
        return self.store.record(self.room_id)

    def start(self) -> None:
        """Listen to the room's devices, the clock and the days; run once Home Assistant runs."""
        config = self.config
        tracked = [*config.thermostats, *config.windows, *filter(None, [config.room_sensor])]
        tick = async_track_time_change(
            self.hass, self._on_tick, minute=REFRESH_MINUTES, second=TICK_SECOND
        )
        self._stops += [async_track_state_change_event(self.hass, tracked, self._on_state), tick]
        self._stops.append(self.keeper.add_listener(lambda: self.schedule(RunCause())))
        for window in config.windows:
            self._on_window(window, self.hass.states.get(window), is_start=True)
        cause = RunCause() if self.hass.is_running else RunCause(Cause.START)
        self._stops.append(
            async_at_started(self.hass, callback(lambda _hass: self.schedule(cause)))
        )

    def stop(self) -> None:
        """Stop listening and every timer."""
        for stop in [*self._stops, *self._timers.values()]:
            stop()
        self._stops, self._timers = [], {}

    @callback
    def schedule(self, cause: RunCause) -> None:
        """Run the room in the background (after a run that is still going)."""
        self.hass.async_create_background_task(self.async_run(cause), f"weekheat {self.room_id}")

    @callback
    def _on_tick(self, _now: datetime) -> None:
        """Run every 15 minutes: retries failed writes and catches anything missed."""
        self.schedule(RunCause())

    @callback
    def _on_state(self, event: Event[EventStateChangedData]) -> None:
        """Run when one of the room's devices changed in a way that matters."""
        entity_id, old, new = (
            event.data["entity_id"],
            event.data["old_state"],
            event.data["new_state"],
        )
        if entity_id in self.config.thermostats:
            cause = None if self.is_exercising else thermostat_cause(entity_id, old, new)
            if cause is not None:
                self.schedule(cause)
        elif entity_id in self.config.windows:
            self._on_window(entity_id, new)
        else:
            self.schedule(RunCause())

    def _on_window(self, entity_id: str, new: State | None, *, is_start: bool = False) -> None:
        """A window opened: run once its delay has passed since it opened (also when it was open
        before Weekheat started); closed: run now (not when starting: the first run follows)."""
        self._cancel(entity_id)
        if new is None or new.state != STATE_ON:
            if not is_start:
                self.schedule(RunCause())
            return
        due = new.last_changed + timedelta(seconds=self.config.window_delay_seconds)
        self._timers[entity_id] = async_track_point_in_time(self.hass, self._on_timer, due)

    @callback
    def _on_timer(self, _now: datetime) -> None:
        """A timer is due: a window's delay, or the next change."""
        self.schedule(RunCause())

    def _cancel(self, key: str) -> None:
        """Cancel a timer, if there is one."""
        stop = self._timers.pop(key, None)
        if stop is not None:
            stop()

    async def async_run(self, cause: RunCause) -> RoomRun | None:
        """Run the room now (after a run that is still going); None if it is paused or unknown."""
        async with self._lock:
            record = self.record()
            if record is None or not record.is_scheduled:
                return None
            now = dt_util.now()
            room_run = self._decide(record, cause, now)
            await self._keep(record, room_run.memory)
            memory, not_reported = await self._write(room_run)
            self.store.save_later(self.room_id, _with_memory(self.record() or record, memory))
            await self._log(record, room_run, now, not_reported)
            self._plan_next(record, now)
            return room_run

    async def _write(self, room_run: RoomRun) -> tuple[RoomMemory, list[str]]:
        """Carry out a run's writes, one after the other; the memory with the writes the
        thermostats reported, and the thermostats that did not report theirs."""
        memory, not_reported = room_run.memory, []
        for write in room_run.writes:
            if await async_write(self.hass, write):
                memory = confirm_write(memory, write)
            else:
                not_reported.append(write.entity_id)
        return memory, not_reported

    async def _log(
        self, record: RoomRecord, room_run: RoomRun, now: datetime, not_reported: list[str]
    ) -> None:
        """Add the run's logbook entry, if it wrote anything."""
        plan = plan_for_day(record.plans, self.keeper.day(now.date()))
        report = run_report(room_run, plan, minute_of_day(now))
        if report is not None:
            await async_log_run(self.hass, self.config.name, report, room_run.writes, not_reported)

    async def async_exercise(self, settings: ExerciseSettings) -> None:
        """Exercise the room's valves (not when it is paused), then run it once."""
        async with self._lock:
            plan = self._exercise_plan(settings)
            if plan is None:
                return
            await async_log_text(self.hass, self.config.name, LOG_EXERCISE)
            self.is_exercising = True
            try:
                await async_exercise_valves(self.hass, plan)
            finally:
                self.is_exercising = False
        await self.async_run(RunCause())

    def _exercise_plan(self, settings: ExerciseSettings) -> ExercisePlan | None:
        """The room's exercise now; None if it is paused or none of its thermostats answers."""
        record = self.record()
        if record is None or not record.is_scheduled:
            return None
        readings = room_readings(
            self.hass, self.config, dt_util.now(), is_heating_on=record.is_heating_on
        )
        return exercise_plan(self.config, readings, settings)

    def _decide(self, record: RoomRecord, cause: RunCause, now: datetime) -> RoomRun:
        """What the room does now."""
        wanted_c = wanted_setpoint(record.plans, self.keeper.day(now.date()), minute_of_day(now))
        readings = room_readings(self.hass, self.config, now, is_heating_on=record.is_heating_on)
        return decide_run(self.config, record.memory, readings, wanted_c, cause)

    async def _keep(self, record: RoomRecord, memory: RoomMemory) -> None:
        """Store a run's memory: at once if a hold started or ended, else a little later."""
        if memory == record.memory:
            return
        kept = _with_memory(record, memory)
        if is_hold_changed(record.memory, memory):
            await self.store.async_save_now(self.room_id, kept)
        else:
            self.store.save_later(self.room_id, kept)

    def _plan_next(self, record: RoomRecord, now: datetime) -> None:
        """Wake at the room's next change."""
        self._cancel("next")
        change = next_change(record.plans, self.keeper.days_from(now.date()), now)
        if change is not None:
            self._timers["next"] = async_track_point_in_time(self.hass, self._on_timer, change.at)


def _with_memory(record: RoomRecord, memory: RoomMemory) -> RoomRecord:
    """A record with another memory."""
    return RoomRecord(record.plans, memory, record.is_heating_on, record.is_scheduled)
