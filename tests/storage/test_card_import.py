"""weekheat-card's rooms and settings imported (storage/card_import.py, round 4, point 6).

The room is the one of the card's blueprint tests: "Bad" with two thermostats and the plans
"Bad Werktag" and "Bad Freier Tag" as schedule helpers.
"""

import itertools
from collections.abc import Callable
from datetime import UTC, datetime
from typing import Any

import pytest

from custom_components.weekheat.domain.card_week import KeywordRule
from custom_components.weekheat.domain.constants import DAY_MINUTES, OFF_C, USUAL_WORKDAYS
from custom_components.weekheat.domain.exercise import ExerciseSettings
from custom_components.weekheat.domain.periods import Period
from custom_components.weekheat.domain.plans import STARTER_FREE_DAY, STARTER_WORKING_DAY
from custom_components.weekheat.domain.room import RoomConfig
from custom_components.weekheat.storage.card_import import (
    CardImportError,
    CardRoom,
    CardSchedule,
    block_periods,
    fingerprint,
    import_day_options,
    import_exercise,
    import_room,
    import_rules,
    imported_memory,
    plan_name,
)
from custom_components.weekheat.storage.codec import clock_text

from ..domain.homes import WEEK, WEEKDAY, WEEKEND

A, B = "climate.bad_a", "climate.bad_b"  # the room's thermostats
WERKTAG = "schedule.weekheat_bad_werktag"  # its working-day plan
FREI = "schedule.weekheat_bad_freier_tag"  # its free-day plan
OFF = Period(0, OFF_C, is_off=True)  # Off from 00:00
HOME = (WEEK, USUAL_WORKDAYS)  # the home's week and the card's workdays


def blocks(periods: tuple[Period, ...]) -> tuple[dict[str, Any], ...]:
    """Schedule blocks as the card writes them for some periods (Off with OFF_C)."""
    ends = [period.start_minute for period in periods[1:]] + [DAY_MINUTES]
    found = []
    for period, end in zip(periods, ends, strict=True):
        data = {"temperature": period.setpoint_c} | ({"off": True} if period.is_off else {})
        start, until = clock_text(period.start_minute), clock_text(end % DAY_MINUTES)
        found.append({"from": f"{start}:00", "to": f"{until}:00", "data": data})
    return tuple(found)


def ids() -> Callable[[], str]:
    """Plan ids "p1", "p2", … in the order they are made."""
    counter = itertools.count(1)
    return lambda: f"p{next(counter)}"


# The schedule helpers, by entity id.
SCHEDULES = {
    WERKTAG: CardSchedule("Bad Werktag", blocks(STARTER_WORKING_DAY)),
    FREI: CardSchedule("bad Freier Tag", blocks(STARTER_FREE_DAY)),
}
# The room automation's inputs.
INPUTS = {
    "room_name": "Bad",
    "thermostats": [A, B],
    "plans": [WERKTAG, FREI],
    "week": {"mon": WERKTAG, "fri": FREI, "sat": "schedule.gone"},
    "free_day": FREI,
    "windows": "binary_sensor.fenster",
    "window_delay": 45,
    "room_sensor": ["sensor.bad_t"],
    "room_margin": 0.7,
    "state": "input_text.weekheat_bad_state",
}


def test_a_room_is_imported_paused_with_its_plans_and_week() -> None:
    """Name, devices, plans (without the room's name) and the week carry over: Werktag the plan
    most workdays had, Friday its own, the free-day plan on Wochenende and holidays."""
    imported = import_room(CardRoom("bad", INPUTS, SCHEDULES), ids(), HOME)
    windows = ("binary_sensor.fenster",)
    config = RoomConfig("Bad", (A, B), windows, 45, room_sensor="sensor.bad_t", margin_c=0.7)
    assert imported.config == config
    plans = imported.record.plans
    names = [(plan.plan_id, plan.name) for plan in plans.plans]
    assert names == [("p1", "Werktag"), ("p2", "Freier Tag")]
    assert plans.plans[0].periods == STARTER_WORKING_DAY
    by_type = {WEEKDAY.type_id: "p1", WEEKEND.type_id: "p2"}
    assert dict(plans.week.plan_id_by_day_type) == by_type
    assert (plans.week.holiday_plan_id, dict(plans.week.own_weekdays)) == ("p2", {"fri": "p2"})
    assert (imported.record.is_scheduled, imported.record.is_heating_on) == (False, True)


def test_a_room_without_settings_gets_the_defaults() -> None:
    """Only thermostats and a plan: the alias as name, no free-day plan (the first plan), the
    card's margin of 0.5 °C."""
    inputs = {"thermostats": A, "plans": WERKTAG}
    room = CardRoom("Gästezimmer", inputs, SCHEDULES, is_heating_on=False)
    imported = import_room(room, ids(), HOME)
    assert imported.config == RoomConfig("Gästezimmer", (A,), margin_c=0.5)
    assert imported.record.plans.week.holiday_plan_id == "p1"
    assert imported.record.is_heating_on is False


def test_a_room_without_a_plan_found_is_refused() -> None:
    """Its schedule helpers are gone: nothing to heat by."""
    with pytest.raises(CardImportError, match="Bad: no plan found"):
        import_room(CardRoom("bad", {**INPUTS, "plans": ["schedule.gone"]}, SCHEDULES), ids(), HOME)


def test_gaps_keep_the_period_before_and_a_late_start_begins_with_off() -> None:
    """Round 3, point 1: 06:00–07:00 21 °C and 17:00–22:00 19 °C, nothing else."""
    found = [
        {"from": "17:00:00", "to": "22:00:00", "data": {"temperature": 19}},
        {"from": "06:00:00", "to": "07:00:00", "data": {"temperature": 21}},
        {"from": "07:00:00", "to": "08:00:00", "data": {}},
    ]
    assert block_periods(found) == (OFF, Period(360, 21.0), Period(1020, 19.0))


def test_temperatures_outside_the_range_are_limited() -> None:
    """A block edited by hand to 35 °C or 2 °C heats at 30 °C or 5 °C."""
    found = [
        {"from": "00:00:00", "data": {"temperature": 2}},
        {"from": "06:00:00", "data": {"temperature": 35}},
    ]
    assert block_periods(found) == (Period(0, 5.0), Period(360, 30.0))


# Plan names as the card's helpers have them, and the name each plan gets in the room "Bad".
NAMES = {"Bad Werktag": "Werktag", "BAD Homeoffice": "Homeoffice", "Badewanne": "Badewanne"}


@pytest.mark.parametrize(("friendly", "name"), NAMES.items(), ids=NAMES.keys())
def test_the_rooms_name_is_taken_off_a_plans_name(friendly: str, name: str) -> None:
    """Only a whole word in front, ignoring case."""
    assert plan_name(friendly, "Bad") == name


def test_the_fingerprint_is_the_cards() -> None:
    """th_print: the list's length, then each character's place + 2, times 41 per step."""
    assert fingerprint(["a"]) == 1 * 41 + 12 + 2  # "a" is character 12 of th_print's alphabet
    assert fingerprint([A, B]) != fingerprint([B, A])


# The card's state helper texts, with the setpoints applied they become.
MEMORIES = {
    "applied": ('{"climate.bad_a": [21.0], "climate.bad_b": [21, "06:00"]}', {A: 21.0, B: 21.0}),
    "a window open": ('{"climate.bad_a": [17.0], "_open": [20.0, null]}', {A: 17.0}),
    "saved for others": ('{"climate.bad_a": [17.0], "_open": [20.0, 23.0], "_th": 1}', {}),
    "saved for fewer": ('{"_open": [20.0]}', {}),
    "empty": ("", {}),
    "unknown": ("unknown", {}),
    "no object": ("[1]", {}),
}
SAVED = {"a window open": {A: 20.0, B: None}}  # the setpoints saved, for the cases that have some


@pytest.mark.parametrize("case", MEMORIES.keys())
def test_the_state_helper_becomes_the_memory(case: str) -> None:
    """Setpoints applied and saved carry over; saved for others, the room returns to its plan."""
    text, applied = MEMORIES[case]
    memory = imported_memory(text, [A, B])
    assert (dict(memory.applied_c), memory.saved_c) == (applied, SAVED.get(case))


def test_valves_held_closed_carry_over_with_the_last_switch() -> None:
    """_rc and _rt: still closed, switched at the minute stored."""
    switched = datetime(2026, 11, 16, 7, 0, tzinfo=UTC)
    held = f'"_open": [17.0, 17.0], "_th": {fingerprint([A, B])}, "_rc": 1'
    text = f'{{"climate.bad_a": [17.0], {held}, "_rt": {int(switched.timestamp()) // 60}}}'
    memory = imported_memory(text, [A, B])
    assert memory.is_room_closed
    assert memory.room_switched_at == switched


# The day script's inputs, with a keyword rule of each kind.
DAY_INPUTS = {
    "workday": "binary_sensor.workday_sensor",
    "exceptions": "calendar.weekheat_ausnahmen",
    "holidays": "",
    "calendars": "calendar.familie",
    "rules": [
        "schulfrei",
        {"keyword": "Homeoffice", "plan": "Homeoffice"},
        {"keyword": "Ferien", "plan": ""},
    ],
}


def test_the_day_scripts_inputs_become_the_day_settings() -> None:
    """One calendar as text; the rules as text or with a plan."""
    day = import_day_options(DAY_INPUTS)
    assert (day.holiday_calendar, day.keyword_calendars) == (None, ("calendar.familie",))
    office = KeywordRule("Homeoffice", "Homeoffice")
    assert import_rules(DAY_INPUTS) == (KeywordRule("schulfrei"), office, KeywordRule("Ferien"))


def test_the_valve_exercise_carries_over() -> None:
    """Wednesdays at 13:30, 90 s; switched off or missing: none, at the defaults."""
    inputs = {"exercise_day": "wed", "exercise_time": "13:30:00", "exercise_wait": 90}
    assert import_exercise(inputs) == ExerciseSettings("wed", 810, 90)
    assert import_exercise({"exercise_day": "off"}) == ExerciseSettings()
    assert import_exercise({}) == ExerciseSettings()
