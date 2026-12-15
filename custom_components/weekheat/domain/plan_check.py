"""What is wrong with a room's plans and week as an administrator saved them.

A room needs at least one plan; every plan a name (unique in the room, compared by `name_key`, so
an exception's plan name finds one plan), valid periods (`period_problems`) and keywords that are
not empty; the week may name only the room's own plans, and only weekdays for its own weekdays.
The frontend shows the same problems while editing, but the integration checks again before it
stores anything (guideline D3). This module does not store plans (see `storage/`).
"""

from collections import Counter
from enum import StrEnum

from .constants import WEEKDAYS
from .names import name_key
from .periods import period_problems
from .plans import RoomPlans


class PlansProblem(StrEnum):
    """A reason a room's plans cannot be saved."""

    NO_PLAN = "no_plan"  # the room has no plan
    NO_NAME = "no_name"  # a plan has no name
    SAME_NAME = "same_name"  # two plans have the same name
    SAME_ID = "same_id"  # two plans have the same id
    PERIODS = "periods"  # a plan's periods are not a valid plan (`period_problems`)
    KEYWORD = "keyword"  # a plan has an empty keyword
    WEEK = "week"  # the week names a weekday or plan that does not exist
    HOLIDAY = "holiday"  # the holiday plan is not one of the room's plans


def name_problems(room: RoomPlans) -> set[PlansProblem]:
    """Missing and repeated names and ids."""
    keys = [name_key(plan.name) for plan in room.plans]
    found = set()
    if not all(keys):
        found.add(PlansProblem.NO_NAME)
    if any(count > 1 for key, count in Counter(keys).items() if key):
        found.add(PlansProblem.SAME_NAME)
    if len({plan.plan_id for plan in room.plans}) < len(room.plans):
        found.add(PlansProblem.SAME_ID)
    return found


def week_problems(room: RoomPlans) -> set[PlansProblem]:
    """A week or holiday plan that points at nothing."""
    plan_ids = {plan.plan_id for plan in room.plans}
    week = room.week
    found = set()
    by_type = set(week.plan_id_by_day_type.values())
    own = week.own_weekdays
    if not by_type <= plan_ids or any(
        day not in WEEKDAYS or own[day] not in plan_ids for day in own
    ):
        found.add(PlansProblem.WEEK)
    if week.holiday_plan_id not in plan_ids:
        found.add(PlansProblem.HOLIDAY)
    return found


def plans_problems(room: RoomPlans) -> set[PlansProblem]:
    """Everything wrong with a room's plans and week; empty when they can be saved."""
    if not room.plans:
        return {PlansProblem.NO_PLAN}
    found = name_problems(room) | week_problems(room)
    if any(period_problems(plan.periods) for plan in room.plans):
        found.add(PlansProblem.PERIODS)
    if any(not name_key(keyword) for plan in room.plans for keyword in plan.keywords):
        found.add(PlansProblem.KEYWORD)
    return found
