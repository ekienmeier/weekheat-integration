"""A room's plans and its week, and which plan the room uses on a day.

A plan is a named list of periods that is the same on every weekday (decisions.md, round 3,
point 2). The week says which plan a working day uses on each weekday; every free day uses the
free-day plan. A plan named by the day (an exception or a keyword rule) wins if the room has one of
that name. From weekheat-card's `src/domain/plans.js` and its room blueprint. This module does not
decide the day (see `days.py`) and does not store plans (see `storage/`).
"""

import unicodedata
from collections.abc import Callable, Mapping, Sequence
from dataclasses import dataclass
from typing import Final

from .constants import OFF_C
from .days import Day
from .periods import Period


@dataclass(frozen=True)
class Plan:
    """One plan of a room."""

    plan_id: str  # stable, unique in the room; the week refers to plans by it
    name: str  # as the user named it, e.g. "Werktag"; what a day's plan name is matched against
    periods: tuple[Period, ...]  # sorted, the first at 00:00 (see `periods.period_problems`)


@dataclass(frozen=True)
class Week:
    """Which plan a room uses on a working day, by weekday, and on every free day."""

    # The plan id for a working day, by weekday key ("mon" … "sun"); a weekday not in it uses the
    # room's first plan. Saturday and Sunday matter only when they are made working days.
    plan_id_by_weekday: Mapping[str, str]
    free_day_plan_id: str  # the plan id of every free day


@dataclass(frozen=True)
class RoomPlans:
    """A room's plans with its week."""

    plans: tuple[Plan, ...]  # in the room's order; never empty
    week: Week  # which plan a day uses


def name_key(name: str) -> str:
    """A plan name as it is compared: without case, accents, spaces and punctuation.

    So "Home office", "home-office" and "Homeoffice" are the same name (decisions.md, round 3,
    point 3); "ß" counts as "ss".
    """
    decomposed = unicodedata.normalize("NFKD", name.casefold())
    return "".join(character for character in decomposed if character.isalnum())


def match_plan(name: str, plans: Sequence[Plan]) -> Plan | None:
    """The first plan with a name, compared by `name_key`; None if the room has none of that name.

    "Werktag" never picks "Kurzer Werktag".
    """
    wanted = name_key(name)
    if not wanted:
        return None
    return next((plan for plan in plans if name_key(plan.name) == wanted), None)


def plan_by_id(plan_id: str | None, plans: Sequence[Plan]) -> Plan | None:
    """The plan with an id, or None if there is none."""
    return next((plan for plan in plans if plan.plan_id == plan_id), None)


def plan_for_day(room: RoomPlans, day: Day) -> Plan:
    """The plan a room uses on a day.

    A plan the day names, if the room has one of that name; else on a free day the free-day plan;
    else the week's plan for the weekday. When the week refers to a plan that is gone, the room's
    first plan.
    """
    named = match_plan(day.plan_name, room.plans) if day.plan_name else None
    if named is not None:
        return named
    week = room.week
    plan_id = week.free_day_plan_id if day.is_free else week.plan_id_by_weekday.get(day.weekday)
    return plan_by_id(plan_id, room.plans) or room.plans[0]


# A new room's plan for working days (weekheat-card's design, *Starter plans*): Off, an hour of
# heating in the morning, lower during the day, heating in the evening, a cooldown.
STARTER_WORKING_DAY: Final = (
    Period(0, OFF_C, is_off=True),
    Period(360, 21.0),
    Period(420, 17.0),
    Period(1020, 21.0),
    Period(1260, 18.0),
    Period(1320, OFF_C, is_off=True),
)
# A new room's free-day plan: like STARTER_WORKING_DAY, later in the morning and at night.
STARTER_FREE_DAY: Final = (
    Period(0, OFF_C, is_off=True),
    Period(450, 21.0),
    Period(510, 19.0),
    Period(1020, 21.0),
    Period(1290, 18.0),
    Period(1350, OFF_C, is_off=True),
)


def starter_plans(new_id: Callable[[], str], working_name: str, free_name: str) -> RoomPlans:
    """A new room's plans: the starter working-day plan for every working day, the starter
    free-day plan for every free day; `new_id` makes the plan ids, the names are translated."""
    working = Plan(new_id(), working_name, STARTER_WORKING_DAY)
    free = Plan(new_id(), free_name, STARTER_FREE_DAY)
    return RoomPlans((working, free), Week({}, free_day_plan_id=free.plan_id))
