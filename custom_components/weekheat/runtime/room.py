"""A room at work: one runner per room listens, decides with `domain/control/` and writes.

A room runs when one of its thermostats is back or set, a window opens (after its delay) or
closes, the room sensor changes, its next change is due, the days changed, every 15 minutes, and
when Home Assistant has started (decisions.md, round 3, point 9). Runs never overlap: one waits
for the other, like the room blueprint's `mode: queued`. A paused room (*Zeitplan* off) does not
run. The memory is stored at once when a hold starts or ends, otherwise a little later (round 4,
point 2).
"""

import asyncio
from collections.abc import Callable, Iterable
from dataclasses import dataclass, field, replace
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
from ..domain.control.memory import RoomMemory, RoomRun, Write, confirm_write
from ..domain.control.run import decide_run
from ..domain.exercise import ExercisePlan, ExerciseSettings, exercise_plan
from ..domain.manual import HeatingOffError, ManualChange, back_to_plan, set_room_setpoint
from ..domain.periods import minute_of_day
from ..domain.plan_check import PlansProblem, plans_problems
from ..domain.plans import RoomPlans, plan_for_day
from ..domain.report import run_report
from ..domain.room import RoomConfig, RoomReadings
from ..domain.schedule import next_change, wanted_setpoint
from ..domain.status import Activity, RoomStatus, StatusInput, room_status
from ..storage.codec import RoomRecord, plans_revision
from ..storage.store import WeekheatStore
from .card_reader import async_take_over
from .days import REFRESH_MINUTES, DayKeeper
from .ids import main_entity_id
from .logbook import LOG_EXERCISE, Subject, async_log_run, async_log_text
from .readings import UNREACHABLE_STATES, number, room_readings
from .writer import async_exercise_valves, async_write

TICK_SECOND = 30  # the second of the 15-minute tick: after the day keeper's decision at second 5
# A manual change from the room's record, readings and the plan's setpoint now (in °C).
type ChangeFor = Callable[[RoomRecord, RoomReadings, float], ManualChange]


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


class RoomPausedError(Exception):
    """A setpoint was set on a room whose *Zeitplan* is off."""


class PlansChangedError(Exception):
    """Plans were saved from an older state: someone saved the room's plans meanwhile."""


class PlansInvalidError(Exception):
    """Plans were saved that `plans_problems` finds fault with."""

    def __init__(self, problems: set[PlansProblem]) -> None:
        """The error for these problems."""
        super().__init__(sorted(problems))
        self.problems = problems  # what is wrong with the plans


@dataclass(frozen=True)
class LastRun:
    """The room's last run, for its diagnostics."""

    at: datetime  # when it ran
    cause: RunCause  # why
    run: RoomRun  # what it decided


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
    card_automation: str | None = None  # the card's automation of an imported room, else None
    _listeners: list[Callable[[], None]] = field(default_factory=list)  # told when it changed
    last_run: LastRun | None = None  # the last run, for the diagnostics

    def record(self) -> RoomRecord | None:
        """The room's stored record; None if the store has none."""
        return self.store.record(self.room_id)

    def add_listener(self, listener: Callable[[], None]) -> CALLBACK_TYPE:
        """Tell `listener` whenever the room may show something else; returns what stops it."""
        self._listeners.append(listener)
        return lambda: self._listeners.remove(listener)

    @callback
    def notify(self) -> None:
        """Tell the listeners that the room may show something else."""
        for listener in list(self._listeners):
            listener()

    def status(self) -> RoomStatus | None:
        """What the room shows now; None without a record."""
        given = self.status_input()
        return room_status(given) if given else None

    def status_input(self) -> StatusInput | None:
        """What the room's status is made from now (its thermostats' too); None without a
        record."""
        record = self.record()
        if record is None:
            return None
        now = dt_util.now()
        readings = room_readings(self.hass, self.config, now, is_heating_on=record.is_heating_on)
        wanted_c = self._wanted(record, now)
        return StatusInput(self.config, record.memory, readings, wanted_c, self._activity(record))

    def _activity(self, record: RoomRecord) -> Activity:
        """What Weekheat is doing with the room besides its runs."""
        if not record.is_scheduled:
            return Activity.PAUSED
        return Activity.EXERCISE if self.is_exercising else Activity.RUNNING

    def _wanted(self, record: RoomRecord, now: datetime) -> float:
        """The setpoint the room's plan wants now, in °C."""
        return wanted_setpoint(record.plans, self.keeper.day(now.date()), minute_of_day(now))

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
        self.notify()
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
            self.last_run = LastRun(now, cause, room_run)
            await self._keep(record, room_run.memory)
            memory, not_reported = await self._write(room_run.writes, room_run.memory)
            self.store.save_later(self.room_id, replace(self.record() or record, memory=memory))
            await self._log(record, room_run, now, not_reported)
            self._plan_next(record, now)
        self.notify()
        return room_run

    async def _write(
        self, writes: Iterable[Write], memory: RoomMemory
    ) -> tuple[RoomMemory, list[str]]:
        """Carry out writes, one after the other; the memory with the writes the thermostats
        reported, and the thermostats that did not report theirs."""
        not_reported = []
        for write in writes:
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
            await async_log_run(self.hass, self._subject(), report, room_run.writes, not_reported)

    def _subject(self) -> Subject:
        """The room in the logbook."""
        return Subject(self.config.name, main_entity_id(self.hass, self.room_id))

    async def async_exercise(self, settings: ExerciseSettings) -> None:
        """Exercise the room's valves (not when it is paused), then run it once."""
        async with self._lock:
            plan = self._exercise_plan(settings)
            if plan is None:
                return
            await async_log_text(self.hass, self._subject(), LOG_EXERCISE)
            self.is_exercising = True
            self.notify()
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

    def check_setpoint(self) -> RoomRecord:
        """The record of a room that takes a setpoint; raises RoomPausedError while *Zeitplan* is
        off and HeatingOffError while its heating is switched off."""
        record = self.record()
        if record is None or not record.is_scheduled:
            raise RoomPausedError(self.config.name)
        if not record.is_heating_on:
            raise HeatingOffError(self.config.name)
        return record

    def set_setpoint(self, setpoint_c: float) -> None:
        """A setpoint set on the room: a manual change for all its thermostats until the next
        period (decisions.md, round 2, point 2), written in the background. Raises like
        `check_setpoint`."""
        self.check_setpoint()

        def change(record: RoomRecord, readings: RoomReadings, _wanted_c: float) -> ManualChange:
            """The setpoint for every thermostat; nothing if the heating went off meanwhile."""
            if not readings.is_heating_on:
                return ManualChange((), record.memory)
            return set_room_setpoint(self.config, record.memory, readings, setpoint_c)

        self._apply_later(change, "setpoint")

    def back_to_plan(self) -> None:
        """*Zurück zum Plan* (decisions.md, round 2, point 4): the plan's setpoint for every
        thermostat, written in the background; a room whose heating is off is switched on first
        (round 13, point 1). Raises RoomPausedError while *Zeitplan* is off."""
        record = self.record()
        if record is None or not record.is_scheduled:
            raise RoomPausedError(self.config.name)
        self.hass.async_create_background_task(
            self._async_back_to_plan(is_off=not record.is_heating_on),
            f"weekheat {self.room_id} back to plan",
        )

    async def _async_back_to_plan(self, *, is_off: bool) -> None:
        """Switch the heating on if it is off, then write the plan's setpoint now."""
        if is_off:
            await self.async_set_heating(is_on=True)

        def change(record: RoomRecord, readings: RoomReadings, wanted_c: float) -> ManualChange:
            """The plan's setpoint now."""
            return back_to_plan(self.config, record.memory, readings, wanted_c)

        await self._async_apply(change)

    def _apply_later(self, change: ChangeFor, what: str) -> None:
        """Write a change asked for on the room, in the background."""
        self.hass.async_create_background_task(
            self._async_apply(change), f"weekheat {self.room_id} {what}"
        )

    async def _async_apply(self, change_for: ChangeFor) -> None:
        """Write a change asked for on the room, after a run that is still going."""
        async with self._lock:
            record = self.record()
            if record is None or not record.is_scheduled:
                return
            now = dt_util.now()
            readings = room_readings(
                self.hass, self.config, now, is_heating_on=record.is_heating_on
            )
            change = change_for(record, readings, self._wanted(record, now))
            await self._keep(record, change.memory)
            memory, _ = await self._write(change.writes, change.memory)
            self.store.save_later(self.room_id, replace(self.record() or record, memory=memory))
        self.notify()

    async def async_set_heating(self, *, is_on: bool) -> None:
        """Switch the room's heating on or off (its climate entity's heat and off), then run."""
        record = self.record()
        if record is not None:
            await self.store.async_save_now(self.room_id, replace(record, is_heating_on=is_on))
            self.notify()
            await self.async_run(RunCause(Cause.SWITCH))

    async def async_set_scheduled(self, *, is_on: bool) -> None:
        """Switch *Zeitplan*: on takes the room over (its card automation goes off, round 5,
        point 5) and runs it; off leaves the room alone."""
        record = self.record()
        if record is None:
            return
        if is_on and self.card_automation is not None:
            await async_take_over(self.hass, self.card_automation)
            record = self.record() or record  # it may have changed while the card was asked
        await self.store.async_save_now(self.room_id, replace(record, is_scheduled=is_on))
        self.notify()
        if is_on:
            await self.async_run(RunCause())

    async def async_save_plans(self, plans: RoomPlans, revision: str) -> str:
        """An administrator's plans and week (decisions.md, round 7, point 3), stored at once;
        then the room runs; their new revision. Raises PlansChangedError if they changed since
        `revision` (a `plans_revision`), PlansInvalidError if `plans_problems` finds anything."""
        record = self.record()
        if record is None or plans_revision(record.plans) != revision:
            raise PlansChangedError(self.config.name)
        if problems := plans_problems(plans):
            raise PlansInvalidError(problems)
        await self.store.async_save_now(self.room_id, replace(record, plans=plans))
        await self.keeper.async_refresh()  # its keywords may make other days keyword days
        self.notify()
        await self.async_run(RunCause())
        return plans_revision(plans)

    def _decide(self, record: RoomRecord, cause: RunCause, now: datetime) -> RoomRun:
        """What the room does now."""
        readings = room_readings(self.hass, self.config, now, is_heating_on=record.is_heating_on)
        return decide_run(self.config, record.memory, readings, self._wanted(record, now), cause)

    async def _keep(self, record: RoomRecord, memory: RoomMemory) -> None:
        """Store a run's memory: at once if a hold started or ended, else a little later."""
        if memory == record.memory:
            return
        kept = replace(record, memory=memory)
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
