"""The snapshot: everything the frontend shows (decisions.md, round 7, point 2).

The rooms in their order (each with its entities, switches, status, today's plan, next change,
plans and their revision), the decided days with their labels, exceptions and each room's plan,
the home's week with its revision, what is set in *Configure*, the heating's limits and the
integration's version (guideline F10); the shapes are in `messages.py`. This module computes
nothing the runtime does not already know.
"""

from typing import Final

from homeassistant.const import Platform
from homeassistant.core import HomeAssistant
from homeassistant.util import dt as dt_util

from ..domain.constants import MAX_C, MIN_C, OFF_C, PLAN_STEP_C
from ..domain.day_label import day_label
from ..domain.days import Day
from ..domain.exercise import ExerciseSettings
from ..domain.plans import plan_choice
from ..domain.status import (
    RoomStatus,
    StatusInput,
    room_status,
    thermostat_statuses,
)
from ..runtime.entry import WeekheatRuntime
from ..runtime.ids import BACK_KEY, MAIN_KEY, SCHEDULE_KEY, entity_id_of
from ..runtime.room import RoomRunner
from ..runtime.room_view import plan_today, upcoming_change
from ..storage.codec import clock_text, encode_plans, encode_week, plans_revision, week_revision
from ..storage.settings import DayOptions
from .messages import (
    DayMessage,
    Limits,
    NextChange,
    RoomDayMessage,
    RoomEntities,
    RoomMessage,
    RoomNow,
    SettingsMessage,
    Snapshot,
    ThermostatMessage,
)

LIMITS: Final = Limits(min_c=MIN_C, max_c=MAX_C, step_c=PLAN_STEP_C, off_c=OFF_C)  # sent as is


def room_entities(hass: HomeAssistant, room: RoomRunner) -> RoomEntities:
    """The entity ids of the room's entities the frontend acts on."""
    return RoomEntities(
        climate=entity_id_of(hass, Platform.CLIMATE, room.room_id, MAIN_KEY),
        schedule=entity_id_of(hass, Platform.SWITCH, room.room_id, SCHEDULE_KEY),
        back_to_plan=entity_id_of(hass, Platform.BUTTON, room.room_id, BACK_KEY),
    )


def room_now(hass: HomeAssistant, room: RoomRunner) -> RoomNow:
    """What the room shows now: its status and its thermostats', the plan's setpoint, today's
    plan and its next change."""
    given = room.status_input()
    status = room_status(given) if given else None
    change = upcoming_change(room)
    return RoomNow(
        status=status,
        plan_c=given.wanted_c if given else None,
        thermostats=thermostat_messages(hass, given, status),
        plan_today=plan_today(room),
        next_change=NextChange(change.at.isoformat(), change.setpoint_c) if change else None,
    )


def thermostat_messages(
    hass: HomeAssistant, given: StatusInput | None, status: RoomStatus | None
) -> list[ThermostatMessage]:
    """The room's thermostats with their names; none before anything is known."""
    if given is None or status is None:
        return []
    return [
        ThermostatMessage(name=entity_name(hass, each.entity_id), status=each)
        for each in thermostat_statuses(given, status)
    ]


def entity_name(hass: HomeAssistant, entity_id: str) -> str:
    """An entity's name as Home Assistant shows it; its id while it has no state."""
    state = hass.states.get(entity_id)
    return state.name if state else entity_id


def room_message(hass: HomeAssistant, room: RoomRunner) -> RoomMessage | None:
    """A room as the frontend shows it; None without a record."""
    if (record := room.record()) is None:
        return None
    return RoomMessage(
        id=room.room_id,
        name=room.config.name,
        thermostats=list(room.config.thermostats),
        entities=room_entities(hass, room),
        imported=room.card_automation is not None,
        heating_on=record.is_heating_on,
        scheduled=record.is_scheduled,
        now=room_now(hass, room),
        plans=encode_plans(record.plans),
        revision=plans_revision(record.plans),
    )


def room_days(runtime: WeekheatRuntime, day: Day) -> list[RoomDayMessage]:
    """Each room's plan on a day, and why, in the rooms' order."""
    found = []
    for room in ordered(runtime):
        if (record := room.record()) is not None:
            choice = plan_choice(record.plans, day)
            reason, keyword = choice.reason, choice.keyword
            found.append(RoomDayMessage(room.room_id, choice.plan.plan_id, reason, keyword))
    return found


def day_messages(runtime: WeekheatRuntime) -> list[DayMessage]:
    """The decided days from today on, as shown (`domain/day_label.py`), with each room's plan."""
    days = runtime.keeper.days_from(dt_util.now().date())
    week = runtime.keeper.week
    return [
        DayMessage(
            day.day.isoformat(), day_label(day, week), day.exception, room_days(runtime, day)
        )
        for day in days
    ]


def optional_name(hass: HomeAssistant, entity_id: str | None) -> str | None:
    """An entity's name as Home Assistant shows it; None without an entity."""
    return entity_name(hass, entity_id) if entity_id else None


def settings_message(hass: HomeAssistant, runtime: WeekheatRuntime) -> SettingsMessage:
    """What is set in *Configure*: the calendars, the Workday sensor and the valve exercise."""
    options = runtime.keeper.options or DayOptions()
    exercise = runtime.exercise.settings if runtime.exercise else ExerciseSettings()
    return SettingsMessage(
        exceptions_calendar=optional_name(hass, options.exceptions_calendar),
        holiday_calendar=optional_name(hass, options.holiday_calendar),
        keyword_calendars=[entity_name(hass, each) for each in options.keyword_calendars],
        workday_sensor=optional_name(hass, options.workday_sensor),
        exercise_weekday=exercise.weekday,
        exercise_time=clock_text(exercise.minute),
    )


def snapshot(
    hass: HomeAssistant, runtime: WeekheatRuntime | None, *, is_admin: bool, version: str
) -> Snapshot:
    """Everything the frontend shows; without a runtime (Weekheat not running) no rooms and
    no days."""
    rooms = [room_message(hass, room) for room in ordered(runtime)]
    return Snapshot(
        version=version,
        running=runtime is not None,
        is_admin=is_admin,
        limits=LIMITS,
        rooms=[room for room in rooms if room is not None],
        days=day_messages(runtime) if runtime else [],
        week=encode_week(runtime.keeper.week) if runtime else None,
        week_revision=week_revision(runtime.keeper.week) if runtime else None,
        settings=settings_message(hass, runtime) if runtime else None,
    )


def ordered(runtime: WeekheatRuntime | None) -> list[RoomRunner]:
    """The rooms in their order (decisions.md, round 8, point 1); none without a runtime."""
    if runtime is None:
        return []
    return [runtime.rooms[key] for key in runtime.store.room_ids() if key in runtime.rooms]
