"""The periods of a plan: which runs when, and which lists are plans (domain/periods.py)."""

from datetime import datetime
from zoneinfo import ZoneInfo

import pytest

from custom_components.weekheat.domain.constants import OFF_C
from custom_components.weekheat.domain.periods import (
    Period,
    PeriodProblem,
    current_period,
    minute_of_day,
    period_problems,
)
from custom_components.weekheat.domain.plans import STARTER_FREE_DAY, STARTER_WORKING_DAY

OFF = Period(0, OFF_C, is_off=True)  # Off from 00:00


def test_the_starter_plans_are_valid_plans() -> None:
    """Both starter plans start at 00:00, increase and stay in the range."""
    assert period_problems(STARTER_WORKING_DAY) == set()
    assert period_problems(STARTER_FREE_DAY) == set()


# Lists that are no plan, with what is wrong with them.
PROBLEMS = {
    "empty": ([], {PeriodProblem.FIRST}),
    "not at 00:00": ([Period(60, 20)], {PeriodProblem.FIRST}),
    "the same start twice": ([OFF, Period(60, 20), Period(60, 21)], {PeriodProblem.ORDER}),
    "starts going back": ([OFF, Period(120, 20), Period(60, 21)], {PeriodProblem.ORDER}),
    "at 24:00": ([OFF, Period(1440, 20)], {PeriodProblem.TIME}),
    "too cold": ([Period(0, 4.5)], {PeriodProblem.TEMPERATURE}),
    "too warm": ([Period(0, 30.5)], {PeriodProblem.TEMPERATURE}),
}


@pytest.mark.parametrize(("periods", "problems"), PROBLEMS.values(), ids=PROBLEMS.keys())
def test_a_list_that_is_no_plan_says_why(
    periods: list[Period], problems: set[PeriodProblem]
) -> None:
    """Each kind of mistake is named."""
    assert period_problems(periods) == problems


def test_an_off_period_ignores_its_temperature() -> None:
    """Off schedules OFF_C, whatever temperature it still carries, and is a valid period."""
    period = Period(0, 99.0, is_off=True)
    assert period.setpoint_c == OFF_C
    assert period_problems([period]) == set()


# Minutes in the starter working-day plan: (minute, period index, next change's start).
AT = {
    "00:00": (0, 0, 360),
    "05:59": (359, 0, 360),
    "06:00": (360, 1, 420),
    "23:59": (1439, 5, None),
}


@pytest.mark.parametrize(("minute", "index", "next_start"), AT.values(), ids=AT.keys())
def test_the_period_now_and_the_next_change(
    minute: int, index: int, next_start: int | None
) -> None:
    """At each minute the period that started last runs; the next is the next change that day."""
    now = current_period(STARTER_WORKING_DAY, minute)
    assert now.index == index
    assert now.period == STARTER_WORKING_DAY[index]
    assert (now.next_period.start_minute if now.next_period else None) == next_start


def test_equal_adjacent_periods_count_as_one() -> None:
    """06:00 21 °C and 07:00 21 °C: at 06:00 the next change is 08:00 (blueprint test)."""
    plan = [OFF, Period(360, 21), Period(420, 21), Period(480, 17)]
    now = current_period(plan, 360)
    assert now.next_period == Period(480, 17)


def test_off_after_off_is_no_change() -> None:
    """22:00 Off after 21:00 Off with another temperature is no change: both are OFF_C."""
    plan = [OFF, Period(1260, 7.0, is_off=True), Period(1320, OFF_C, is_off=True)]
    assert current_period(plan, 1270).next_period is None


def test_the_minute_of_day_is_on_the_homes_clock() -> None:
    """06:30 in Vienna is minute 390, whatever UTC says."""
    moment = datetime(2026, 7, 1, 6, 30, tzinfo=ZoneInfo("Europe/Vienna"))
    assert minute_of_day(moment) == 390
