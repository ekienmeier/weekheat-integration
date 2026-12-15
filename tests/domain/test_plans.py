"""The plan a room uses on a day (domain/plans.py): exception, keyword, holiday, own weekday, day
type (decisions.md, round 12, point 4)."""

from dataclasses import replace
from itertools import count

import pytest

from custom_components.weekheat.domain.days import Day
from custom_components.weekheat.domain.exceptions import ExceptionDay, ExceptionKind
from custom_components.weekheat.domain.periods import Period
from custom_components.weekheat.domain.plans import (
    STARTER_FREE_DAY,
    STARTER_WORKING_DAY,
    Plan,
    PlanChoice,
    PlanReason,
    RoomPlans,
    match_plan,
    plan_choice,
    plan_for_day,
    room_keywords,
    starter_plans,
)
from custom_components.weekheat.domain.week import DayType, HomeWeek

from .homes import WEEK, WEEKDAY, WEEKEND, plain_day, room_week
from .test_days import MONDAY, SATURDAY

WORKING = Plan("werktag", "Werktag", STARTER_WORKING_DAY)  # the Wochentag plan
FREE = Plan("wochenende", "Wochenende", STARTER_FREE_DAY, ("ferien",))  # Wochenende, holidays
# A plan for sick days and home office, in this order before SICK.
OFFICE = Plan("office", "Home office", (Period(0, 19.5),), ("Home Office", "krank"))
SICK = Plan("krank", "Krank", (Period(0, 22),), ("krank",))  # a plan only for sick days
SHORT = Plan("kurz", "Kurzer Werktag", STARTER_WORKING_DAY)  # Wednesday's own plan
# The test room: Wednesday its own; holidays use FREE.
ROOM = RoomPlans((WORKING, FREE, OFFICE, SICK, SHORT), room_week("werktag", "wochenende"))
# The test room with Wednesday's own plan.
OWN = replace(ROOM, week=room_week("werktag", "wochenende", {"wed": "kurz"}))
WEDNESDAY = MONDAY.replace(day=18)  # Wednesday of the test week


def day(on: Day | None = None, **changes: object) -> Day:
    """A normal Monday (or `on`), with changes."""
    return replace(on or plain_day(MONDAY), **changes)  # type: ignore[arg-type]


def exception(kind: ExceptionKind, name: str | None = None) -> ExceptionDay:
    """An exception of a kind."""
    return ExceptionDay(kind, name)


@pytest.mark.parametrize("name", ["Homeoffice", "home office", "HOME-OFFICE", "Home_Office"])
def test_a_plan_name_finds_the_plan_however_it_is_written(name: str) -> None:
    """ "Plan: Homeoffice" finds the plan "Home office"."""
    assert match_plan(name, ROOM.plans) == OFFICE


@pytest.mark.parametrize("name", ["Kurz", "Office", "", " – "])
def test_a_part_of_a_name_finds_nothing(name: str) -> None:
    """Only whole names match; "Werktag" never picks "Kurzer Werktag"."""
    assert match_plan(name, ROOM.plans) is None
    assert match_plan("Werktag", ROOM.plans) == WORKING


# Days and the room's choice on each.
CASES = {
    "a Wochentag uses its day type's plan": (
        ROOM,
        day(),
        PlanChoice(WORKING, PlanReason.DAY_TYPE),
    ),
    "a Wochenende": (ROOM, plain_day(SATURDAY), PlanChoice(FREE, PlanReason.DAY_TYPE)),
    "an own weekday": (OWN, plain_day(WEDNESDAY), PlanChoice(SHORT, PlanReason.OWN_WEEKDAY)),
    "a holiday": (ROOM, day(is_holiday=True), PlanChoice(FREE, PlanReason.HOLIDAY)),
    "a holiday beats an own weekday": (
        OWN,
        day(plain_day(WEDNESDAY), is_holiday=True),
        PlanChoice(FREE, PlanReason.HOLIDAY),
    ),
    "the first plan with a keyword": (
        ROOM,
        day(titles=("Zahnarzt", "Mama krank")),
        PlanChoice(OFFICE, PlanReason.KEYWORD, "krank"),
    ),
    "a keyword beats a holiday and the weekend": (
        ROOM,
        day(plain_day(SATURDAY), is_holiday=True, titles=("Home-Office",)),
        PlanChoice(OFFICE, PlanReason.KEYWORD, "Home Office"),
    ),
    "a keyword on the Wochenende plan": (
        ROOM,
        day(titles=("Herbstferien",)),
        PlanChoice(WORKING, PlanReason.DAY_TYPE),
    ),
    "an exception naming a plan": (
        ROOM,
        day(exception=exception(ExceptionKind.PLAN, "krank"), titles=("Home Office",)),
        PlanChoice(SICK, PlanReason.EXCEPTION),
    ),
    "an exception naming a plan the room lacks": (
        ROOM,
        day(exception=exception(ExceptionKind.PLAN, "Sauna"), titles=("krank",)),
        PlanChoice(OFFICE, PlanReason.KEYWORD, "krank"),
    ),
    "an exception as a holiday": (
        ROOM,
        day(exception=exception(ExceptionKind.HOLIDAY)),
        PlanChoice(FREE, PlanReason.EXCEPTION),
    ),
    "an exception as the week, on a holiday with a keyword": (
        OWN,
        day(
            plain_day(WEDNESDAY),
            exception=exception(ExceptionKind.WEEK),
            is_holiday=True,
            titles=("krank",),
        ),
        PlanChoice(SHORT, PlanReason.EXCEPTION),
    ),
    "an exception naming a day type": (
        ROOM,
        day(exception=exception(ExceptionKind.DAY_TYPE, "x"), exception_type_id=WEEKEND.type_id),
        PlanChoice(FREE, PlanReason.EXCEPTION),
    ),
    "an exception naming an unknown day type goes by the week": (
        ROOM,
        day(exception=exception(ExceptionKind.DAY_TYPE, "Ferien")),
        PlanChoice(WORKING, PlanReason.EXCEPTION),
    ),
}


@pytest.mark.parametrize(("room", "decided", "choice"), CASES.values(), ids=CASES.keys())
def test_the_plan_a_room_uses_on_a_day(room: RoomPlans, decided: Day, choice: PlanChoice) -> None:
    """Round 12, point 4."""
    assert plan_choice(room, decided) == choice
    assert plan_for_day(room, decided) == choice.plan


def test_a_plan_the_week_lost_falls_back_to_the_first() -> None:
    """A day type, own weekday or holiday plan id that no longer exists: the first plan."""
    lost = replace(ROOM, week=room_week("gone", "gone", {"wed": "gone"}))
    assert plan_for_day(lost, day()) == WORKING
    assert plan_for_day(lost, plain_day(WEDNESDAY)) == WORKING
    assert plan_for_day(lost, day(is_holiday=True)) == WORKING


def test_the_keywords_of_all_rooms_each_once() -> None:
    """In the rooms' and plans' order."""
    other = RoomPlans((replace(SICK, keywords=("krank", "Reha")),), ROOM.week)
    assert room_keywords([ROOM, other]) == ("ferien", "Home Office", "krank", "Reha")


def test_a_new_room_heats_its_working_plan_on_the_first_day_type() -> None:
    """The free-day plan on every other day type and on holidays."""
    ids = count()
    short = DayType("ks", "Kurzer Schultag")
    week = HomeWeek((WEEKDAY, WEEKEND, short), WEEK.type_id_by_weekday)
    room = starter_plans(lambda: f"p{next(ids)}", "Werktag", "Freier Tag", week)
    assert [plan.name for plan in room.plans] == ["Werktag", "Freier Tag"]
    assert dict(room.week.plan_id_by_day_type) == {"wt": "p0", "we": "p1", "ks": "p1"}
    assert (room.week.holiday_plan_id, dict(room.week.own_weekdays)) == ("p1", {})
