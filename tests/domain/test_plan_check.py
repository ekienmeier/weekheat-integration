"""What is wrong with a room's plans (domain/plan_check.py)."""

from dataclasses import replace

from custom_components.weekheat.domain.periods import Period
from custom_components.weekheat.domain.plan_check import PlansProblem, plans_problems
from custom_components.weekheat.domain.plans import Plan, RoomPlans

from .homes import room_week
from .room_sim import STARTER

WERKTAG, FREI = STARTER.plans  # the starter plans


def test_the_starter_plans_are_fine() -> None:
    """Nothing to complain about."""
    assert plans_problems(STARTER) == set()


def test_a_room_needs_a_plan() -> None:
    """No plans at all."""
    assert plans_problems(RoomPlans((), STARTER.week)) == {PlansProblem.NO_PLAN}


def test_names_must_be_there_and_differ() -> None:
    """An empty name, and "Freier-Tag" next to "Freier Tag"."""
    nameless = replace(STARTER, plans=(replace(WERKTAG, name=" "), FREI))
    assert plans_problems(nameless) == {PlansProblem.NO_NAME}
    twins = replace(STARTER, plans=(replace(WERKTAG, name="Freier-Tag"), FREI))
    assert plans_problems(twins) == {PlansProblem.SAME_NAME}


def test_ids_must_differ() -> None:
    """Two plans with one id."""
    copy = Plan(FREI.plan_id, "Kopie", FREI.periods)
    assert plans_problems(replace(STARTER, plans=(*STARTER.plans, copy))) == {PlansProblem.SAME_ID}


def test_the_week_must_point_at_the_rooms_plans() -> None:
    """An unknown plan for a day type, an unknown weekday or plan of its own, an unknown holiday
    plan."""
    week = room_week("gone", FREI.plan_id)
    assert plans_problems(replace(STARTER, week=week)) == {PlansProblem.WEEK}
    week = room_week(WERKTAG.plan_id, FREI.plan_id, {"montag": WERKTAG.plan_id}, "gone")
    assert plans_problems(replace(STARTER, week=week)) == {PlansProblem.WEEK, PlansProblem.HOLIDAY}
    week = room_week(WERKTAG.plan_id, FREI.plan_id, {"mon": "gone"})
    assert plans_problems(replace(STARTER, week=week)) == {PlansProblem.WEEK}


def test_keywords_must_not_be_empty() -> None:
    """A keyword of spaces or punctuation would match nothing."""
    empty = replace(WERKTAG, keywords=("krank", " - "))
    assert plans_problems(replace(STARTER, plans=(empty, FREI))) == {PlansProblem.KEYWORD}


def test_periods_must_make_a_plan() -> None:
    """A plan that does not start at 00:00."""
    late = replace(WERKTAG, periods=(Period(60, 20.0),))
    assert plans_problems(replace(STARTER, plans=(late, FREI))) == {PlansProblem.PERIODS}
