"""The card's week and keyword rules in round 12's terms (domain/card_week.py, round 12, point 9).

The live home's shape: Monday to Friday "Werktag", Saturday and Sunday "Wochenende" (also on
holidays), the Schlafzimmer also "Home-Office"; the rules "schulfrei" and "ferien" name
"Wochenende", "Home-Office" and "krank" name "Home-Office".
"""

from custom_components.weekheat.domain.card_week import (
    KeywordRule,
    card_room_week,
    merged,
    with_rules,
)
from custom_components.weekheat.domain.constants import USUAL_WORKDAYS
from custom_components.weekheat.domain.periods import Period
from custom_components.weekheat.domain.plans import Plan, RoomPlans
from custom_components.weekheat.domain.week import HomeWeek

from .homes import WEEK, WEEKDAY, WEEKEND, room_week

PERIODS = (Period(0, 20),)  # every plan's periods: not what this is about
# The live rules.
RULES = (
    KeywordRule("schulfrei", "Wochenende"),
    KeywordRule("Home-Office", "Home-Office"),
    KeywordRule("ferien", "Wochenende"),
    KeywordRule("krank", "Home-Office"),
)
WERKTAG = Plan("w", "Werktag", PERIODS)  # the working-day plan every room has
WOCHENENDE = Plan("e", "Wochenende", PERIODS)  # the free-day plan every room has
OFFICE = Plan("h", "Home-Office", PERIODS)  # only the Schlafzimmer has it
# The bedroom, with the plan Home-Office.
SCHLAFZIMMER = RoomPlans((WERKTAG, WOCHENENDE, OFFICE), room_week("w", "e"))
BAD = RoomPlans((WERKTAG, WOCHENENDE), room_week("w", "e"))  # the bathroom, without it


def test_the_live_rules_move_to_the_plans_they_name() -> None:
    """The Schlafzimmer's "Wochenende" and "Home-Office" get them; Bad has no Home-Office."""
    moved = with_rules(SCHLAFZIMMER, RULES)
    assert [plan.keywords for plan in moved.plans] == [
        (),
        ("schulfrei", "ferien"),
        ("Home-Office", "krank"),
    ]
    assert [plan.keywords for plan in with_rules(BAD, RULES).plans] == [(), ("schulfrei", "ferien")]


def test_a_rule_without_a_plan_moves_to_the_holiday_plan() -> None:
    """A free-day rule: the plan of holidays; an empty keyword is dropped, a repeated one kept
    once."""
    rules = (KeywordRule("Urlaub"), KeywordRule(" "), KeywordRule("urlaub"))
    assert with_rules(BAD, rules).plans[1].keywords == ("Urlaub",)
    assert merged(("Home Office",), ("homeoffice", "krank")) == ("Home Office", "krank")


def test_the_live_week_needs_no_own_weekdays() -> None:
    """Werktag Monday to Friday, Wochenende on the weekend and on holidays."""
    old = dict.fromkeys(USUAL_WORKDAYS, "w")
    week = card_room_week((old, "e", "w"), USUAL_WORKDAYS, WEEK)
    assert dict(week.plan_id_by_day_type) == {WEEKDAY.type_id: "w", WEEKEND.type_id: "e"}
    assert (week.holiday_plan_id, dict(week.own_weekdays)) == ("e", {})


def test_a_weekday_that_differs_becomes_the_rooms_own() -> None:
    """Workdays Monday to Saturday in the card: Saturday is the room's own working day; a day type
    no weekday has gets the first plan."""
    empty = HomeWeek((*WEEK.day_types, WEEKDAY.__class__("x", "Leer")), WEEK.type_id_by_weekday)
    workdays = (*USUAL_WORKDAYS, "sat")
    week = card_room_week(({"sat": "h"}, "e", "w"), workdays, empty)
    assert dict(week.plan_id_by_day_type) == {WEEKDAY.type_id: "w", WEEKEND.type_id: "e", "x": "w"}
    assert dict(week.own_weekdays) == {"sat": "h"}
