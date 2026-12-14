"""The plan a room uses on a day (domain/plans.py), with the cases of weekheat-card's plan names."""

import pytest

from custom_components.weekheat.domain.days import Day, DayKind
from custom_components.weekheat.domain.periods import Period
from custom_components.weekheat.domain.plans import (
    STARTER_FREE_DAY,
    STARTER_WORKING_DAY,
    Plan,
    RoomPlans,
    Week,
    match_plan,
    name_key,
    plan_for_day,
)

from .test_days import MONDAY, SATURDAY

WORKING = Plan("werktag", "Werktag", STARTER_WORKING_DAY)  # the week's plan
FREE = Plan("frei", "Freier Tag", STARTER_FREE_DAY)  # the free-day plan
# A plan a day can name (Friday's in the week).
OFFICE = Plan("office", "Home office", (Period(0, 19.5),))
SHORT = Plan("kurz", "Kurzer Werktag", STARTER_WORKING_DAY)  # a plan whose name ends like WORKING's
# A room with all four plans; the week has Monday and Friday only.
ROOM = RoomPlans(
    plans=(WORKING, FREE, OFFICE, SHORT),
    week=Week({"mon": "werktag", "fri": "office"}, free_day_plan_id="frei"),
)
FRIDAY = MONDAY.replace(day=20)  # Friday of the test week
TUESDAY = MONDAY.replace(day=17)  # Tuesday of the test week (not in the week)


def day(on: str | None = None, *, is_free: bool = False, plan_name: str | None = None) -> Day:
    """A decided day: Monday unless `on` is "fri", "tue" or "sat"."""
    dates = {"fri": FRIDAY, "tue": TUESDAY, "sat": SATURDAY}
    kind = DayKind.EXCEPTION if plan_name else DayKind.PLAIN
    return Day(dates.get(on or "", MONDAY), is_free=is_free, kind=kind, plan_name=plan_name)


@pytest.mark.parametrize(
    ("name", "key"),
    [
        ("Home office", "homeoffice"),
        ("home-office", "homeoffice"),
        ("Straße", "strasse"),
        ("Éß_Büro 2", "essburo2"),
        ("  ", ""),
    ],
)
def test_names_compare_without_case_accents_spaces_and_punctuation(name: str, key: str) -> None:
    """Round 3, point 3."""
    assert name_key(name) == key


@pytest.mark.parametrize("name", ["Homeoffice", "home office", "HOME-OFFICE", "Home_Office"])
def test_a_plan_name_finds_the_plan_however_it_is_written(name: str) -> None:
    """ "Plan: Homeoffice" finds the plan "Home office"."""
    assert match_plan(name, ROOM.plans) == OFFICE


@pytest.mark.parametrize("name", ["Kurz", "Office", "", " – "])
def test_a_part_of_a_name_finds_nothing(name: str) -> None:
    """Only whole names match; "Werktag" never picks "Kurzer Werktag"."""
    assert match_plan(name, ROOM.plans) is None
    assert match_plan("Werktag", ROOM.plans) == WORKING


def test_the_first_plan_of_a_name_wins() -> None:
    """Two plans whose names compare equal: the first in the room's order."""
    twin = Plan("twin", "home-office", (Period(0, 22),))
    assert match_plan("Homeoffice", (OFFICE, twin)) == OFFICE


# Decided days and the plan the room uses on each.
CASES = {
    "a working day uses the week": (day(), WORKING),
    "a weekday the week has another plan for": (day("fri"), OFFICE),
    "a weekday missing in the week uses the first plan": (day("tue"), WORKING),
    "a free day uses the free-day plan": (day(is_free=True), FREE),
    "a free Saturday": (day("sat", is_free=True), FREE),
    "a named plan wins over the week": (day(plan_name="Homeoffice"), OFFICE),
    "a named plan wins over a free day": (day(is_free=True, plan_name="Homeoffice"), OFFICE),
    "a name the room lacks leaves the week": (day("fri", plan_name="Sauna"), OFFICE),
}


@pytest.mark.parametrize(("decided", "plan"), CASES.values(), ids=CASES.keys())
def test_the_plan_a_room_uses_on_a_day(decided: Day, plan: Plan) -> None:
    """weekheat-card's design, *Plans and week*."""
    assert plan_for_day(ROOM, decided) == plan


def test_a_plan_the_week_lost_falls_back_to_the_first() -> None:
    """A week or free-day plan id that no longer exists heats by the room's first plan."""
    lost = RoomPlans(ROOM.plans, Week({"mon": "gone"}, free_day_plan_id="gone"))
    assert plan_for_day(lost, day()) == WORKING
    assert plan_for_day(lost, day(is_free=True)) == WORKING
