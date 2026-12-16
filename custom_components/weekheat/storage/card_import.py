"""weekheat-card's rooms and settings, turned into Weekheat's (decisions.md, round 4, point 6).

From each room automation: the room's devices, its schedule helpers as plans (Monday's blocks, gaps
filled, the room's name taken off), its week in the home's week (`domain/card_week.py`), the
heating switch's state, and the state helper's setpoints, so a manual change or an open window
carries over. From the day script its inputs, its keyword rules as keywords on the rooms' plans
and the Workday sensor's working weekdays for the home's week (decisions.md, round 12, point 9);
from a room automation the valve exercise. Pure: the runtime reads Home
Assistant's automations, helpers and states and passes what it found; nothing here reads or writes
Home Assistant.
"""

import json
from collections.abc import Callable, Mapping, Sequence
from dataclasses import dataclass, replace
from datetime import UTC, datetime
from typing import Any, Final

from ..domain.card_week import KeywordRule, card_room_week
from ..domain.constants import (
    CARD_MARGIN_DEFAULT_C,
    EXERCISE_MINUTE_DEFAULT,
    EXERCISE_WAIT_DEFAULT_SECONDS,
    MAX_C,
    MIN_C,
    OFF_C,
    WINDOW_DELAY_DEFAULT_SECONDS,
)
from ..domain.control.memory import RoomMemory
from ..domain.exercise import ExerciseSettings
from ..domain.periods import Period
from ..domain.plans import Plan, RoomPlans
from ..domain.room import RoomConfig
from ..domain.week import HomeWeek
from .codec import RoomRecord, clock_minute
from .settings import DayOptions

# The characters of the card's thermostat fingerprint (`th_print` in its room blueprint).
FINGERPRINT_CHARACTERS: Final = "._0123456789abcdefghijklmnopqrstuvwxyz"
FINGERPRINT_FACTOR: Final = 41  # th_print's factor per character
FINGERPRINT_OFFSET: Final = 2  # th_print's offset per character
FINGERPRINT_MODULUS: Final = 999983  # th_print's modulus
SECONDS_PER_MINUTE: Final = 60  # the card stored the room sensor's last switch in minutes
OFF_WEEKDAY: Final = "off"  # the card's value of a valve exercise that is switched off


class CardImportError(Exception):
    """A room automation that cannot be imported (its message names why)."""


@dataclass(frozen=True)
class CardSchedule:
    """A schedule helper of the card: one plan."""

    name: str  # its friendly name, e.g. "Bad Werktag"
    monday: tuple[Mapping[str, Any], ...]  # Monday's blocks: {"from", "to", "data"}


@dataclass(frozen=True)
class CardRoom:
    """What the runtime found for one room automation of the card."""

    alias: str  # the automation's name, the room's name when its input has none
    inputs: Mapping[str, Any]  # the automation's blueprint inputs
    schedules: Mapping[str, CardSchedule]  # its plans' schedule helpers, by entity id
    state_text: str | None = None  # its state helper's value; None: none or unknown
    is_heating_on: bool = True  # its heating switch's state; True without one


@dataclass(frozen=True)
class ImportedRoom:
    """A card room as Weekheat's room."""

    config: RoomConfig  # the sub-entry's title and data
    record: RoomRecord  # the store's record; paused, since imported rooms start paused


def as_list(value: object) -> list[Any]:
    """A blueprint input that may be one value, a list or empty, as a list."""
    if isinstance(value, list):
        return value
    return [value] if value else []


def plan_name(friendly: str, room: str) -> str:
    """A plan's name without the room's name in front ("Bad Werktag" in "Bad": "Werktag")."""
    prefix = f"{room} ".casefold()
    return friendly[len(prefix) :] if room and friendly.casefold().startswith(prefix) else friendly


def block_period(block: Mapping[str, Any]) -> Period | None:
    """A schedule block as a period; None for one without a temperature (a gap)."""
    data = block.get("data") or {}
    start = clock_minute(str(block["from"]))
    if data.get("off"):
        return Period(start, OFF_C, is_off=True)
    temperature = data.get("temperature")
    if not isinstance(temperature, int | float):
        return None
    return Period(start, min(max(float(temperature), MIN_C), MAX_C))


def block_periods(blocks: Sequence[Mapping[str, Any]]) -> tuple[Period, ...]:
    """A day's blocks as a plan without gaps: a gap keeps the period before it, and a plan that
    does not start at 00:00 starts with Off (round 3, point 1)."""
    periods = (block_period(block) for block in blocks)
    by_start = {period.start_minute: period for period in periods if period is not None}
    if 0 not in by_start:
        by_start[0] = Period(0, OFF_C, is_off=True)
    return tuple(by_start[start] for start in sorted(by_start))


def fingerprint(thermostats: Sequence[str]) -> int:
    """The card's fingerprint of a thermostat list (`th_print`)."""
    value = len(thermostats)
    for character in ",".join(thermostats):
        code = FINGERPRINT_CHARACTERS.find(character) + FINGERPRINT_OFFSET
        value = (value * FINGERPRINT_FACTOR + code) % FINGERPRINT_MODULUS
    return value


def number(value: object) -> float | None:
    """A JSON number as a float; None for anything else."""
    if isinstance(value, bool) or not isinstance(value, int | float):
        return None
    return float(value)


def applied_setpoints(stored: Mapping[str, Any], thermostats: Sequence[str]) -> dict[str, float]:
    """The setpoints the card last applied, by thermostat (`{"climate.x": [21.0]}`)."""
    applied: dict[str, float] = {}
    for entity_id in thermostats:
        value = stored.get(entity_id)
        first = number(value[0]) if isinstance(value, list) and value else None
        if first is not None:
            applied[entity_id] = first
    return applied


def saved_setpoints(
    stored: Mapping[str, Any], thermostats: Sequence[str]
) -> dict[str, float | None] | None:
    """The setpoints the card saved while held, by thermostat; None if it saved none, or saved
    them for another list of thermostats."""
    saved = stored.get("_open")
    is_same_list = stored.get("_th", fingerprint(thermostats)) == fingerprint(thermostats)
    if not isinstance(saved, list) or not is_same_list or len(saved) != len(thermostats):
        return None
    return {entity_id: number(value) for entity_id, value in zip(thermostats, saved, strict=True)}


def switched_at(stored: Mapping[str, Any]) -> datetime | None:
    """The room sensor's last switch (`_rt`, minutes since 1970) as a moment."""
    minutes = number(stored.get("_rt"))
    return None if minutes is None else datetime.fromtimestamp(minutes * SECONDS_PER_MINUTE, UTC)


def imported_memory(state_text: str | None, thermostats: Sequence[str]) -> RoomMemory:
    """The memory in the card's state helper; empty if it holds none."""
    try:
        stored = json.loads(state_text or "{}")
    except json.JSONDecodeError:
        return RoomMemory()
    if not isinstance(stored, dict):
        return RoomMemory()
    saved_c = saved_setpoints(stored, thermostats)
    if saved_c is None and "_open" in stored:  # saved for other thermostats: back to the plan
        return RoomMemory(room_switched_at=switched_at(stored))
    applied_c = applied_setpoints(stored, thermostats)
    is_closed = saved_c is not None and "_rc" in stored
    memory = RoomMemory(applied_c, saved_c, is_room_closed=is_closed)
    return replace(memory, room_switched_at=switched_at(stored))


def imported_plans(
    room: CardRoom, name: str, new_id: Callable[[], str], week: tuple[HomeWeek, Sequence[str]]
) -> RoomPlans:
    """The room's schedule helpers as plans, with its week in the home's week (`week`: the home's
    week and the working weekdays the card's week was made for).

    Raises CardImportError if none of its plans' helpers was found.
    """
    entity_ids = [key for key in as_list(room.inputs.get("plans")) if key in room.schedules]
    if not entity_ids:
        raise CardImportError(f"{name}: no plan found")
    id_by_entity = {entity_id: new_id() for entity_id in entity_ids}
    plans = tuple(
        imported_plan(id_by_entity[entity_id], room.schedules[entity_id], name)
        for entity_id in entity_ids
    )
    return RoomPlans(plans, card_room_week(old_week(room, id_by_entity), week[1], week[0]))


def old_week(room: CardRoom, id_by_entity: Mapping[str, str]) -> tuple[dict[str, str], str, str]:
    """The room's card week as plan ids: the working-day plan by weekday, the free-day plan and
    the first plan (`card_room_week`); a plan whose helper was not found is left out."""
    first = next(iter(id_by_entity.values()))
    week_input: Mapping[str, str] = room.inputs.get("week") or {}
    by_weekday = {day: id_by_entity[key] for day, key in week_input.items() if key in id_by_entity}
    return by_weekday, id_by_entity.get(room.inputs.get("free_day") or "", first), first


def imported_plan(plan_id: str, schedule: CardSchedule, room_name: str) -> Plan:
    """One schedule helper as a plan."""
    return Plan(plan_id, plan_name(schedule.name, room_name), block_periods(schedule.monday))


def imported_config(room: CardRoom) -> RoomConfig:
    """The room's configuration from its automation's inputs."""
    inputs = room.inputs
    sensors = as_list(inputs.get("room_sensor"))
    return RoomConfig(
        name=inputs.get("room_name") or room.alias,
        thermostats=tuple(as_list(inputs.get("thermostats"))),
        windows=tuple(as_list(inputs.get("windows"))),
        window_delay_seconds=int(inputs.get("window_delay", WINDOW_DELAY_DEFAULT_SECONDS)),
        room_sensor=sensors[0] if sensors else None,
        margin_c=float(inputs.get("room_margin", CARD_MARGIN_DEFAULT_C)),
    )


def import_room(
    room: CardRoom, new_id: Callable[[], str], week: tuple[HomeWeek, Sequence[str]]
) -> ImportedRoom:
    """A card room as Weekheat's, paused until it is taken over (round 1, point 8).

    `new_id` makes a new plan id; `week` is the home's week and the card's working weekdays.
    Raises CardImportError if the room has no plan.
    """
    config = imported_config(room)
    plans = imported_plans(room, config.name, new_id, week)
    memory = imported_memory(room.state_text, config.thermostats)
    record = RoomRecord(plans, memory, is_heating_on=room.is_heating_on, is_scheduled=False)
    return ImportedRoom(config, record)


def imported_rule(rule: object) -> KeywordRule:
    """A keyword rule of the day script: a keyword alone, or {"keyword", "plan"}."""
    if not isinstance(rule, Mapping):
        return KeywordRule(str(rule))
    return KeywordRule(str(rule.get("keyword", "")), str(rule.get("plan") or "") or None)


def import_day_options(inputs: Mapping[str, Any]) -> DayOptions:
    """The day script's inputs as Weekheat's day settings."""
    return DayOptions(
        workday_sensor=inputs.get("workday") or None,
        exceptions_calendar=inputs.get("exceptions") or None,
        holiday_calendar=inputs.get("holidays") or None,
        keyword_calendars=tuple(as_list(inputs.get("calendars"))),
    )


def import_rules(inputs: Mapping[str, Any]) -> tuple[KeywordRule, ...]:
    """The day script's keyword rules, in order."""
    return tuple(imported_rule(rule) for rule in as_list(inputs.get("rules")))


def import_exercise(inputs: Mapping[str, Any]) -> ExerciseSettings:
    """A room automation's valve exercise inputs (alike in every room) as Weekheat's settings."""
    weekday = inputs.get("exercise_day", OFF_WEEKDAY)
    time_text = inputs.get("exercise_time")
    return ExerciseSettings(
        weekday=None if weekday == OFF_WEEKDAY else weekday,
        minute=clock_minute(str(time_text)) if time_text else EXERCISE_MINUTE_DEFAULT,
        wait_seconds=int(inputs.get("exercise_wait", EXERCISE_WAIT_DEFAULT_SECONDS)),
    )
