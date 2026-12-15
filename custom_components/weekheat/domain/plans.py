"""A room's plans and its week, and which plan the room uses on a day (decisions.md, round 12).

A plan is a named list of periods that is the same on every weekday (round 3, point 2), and may
carry keywords. A room's week says which plan it uses for each of the home's day types, on
holidays, and on weekdays it sets for itself. On a day the room uses, the first that applies: the
exception's plan, its first plan with a keyword in the calendar, its holiday plan, its own plan
for the weekday, its plan for the day type. This module does not decide the day (see `days.py`)
and does not store plans (see `storage/`).
"""

from collections.abc import Callable, Mapping, Sequence
from dataclasses import dataclass
from enum import StrEnum
from typing import Final

from .constants import OFF_C
from .days import Day
from .exceptions import ExceptionKind
from .names import has_keyword, name_key
from .periods import Period
from .week import HomeWeek


@dataclass(frozen=True)
class Plan:
    """One plan of a room."""

    plan_id: str  # stable, unique in the room; the week refers to plans by it
    name: str  # as the user named it, e.g. "Werktag"; what an exception's plan name is matched to
    periods: tuple[Period, ...]  # sorted, the first at 00:00 (see `periods.period_problems`)
    keywords: tuple[str, ...] = ()  # the plan is used on a day with one of these in the calendar


@dataclass(frozen=True)
class RoomWeek:
    """Which plan a room uses for each day type, on holidays, and on its own weekdays."""

    # The plan id by the home's day type id; a day type not in it uses the room's first plan.
    plan_id_by_day_type: Mapping[str, str]
    holiday_plan_id: str  # the plan id on holidays
    # The plan id by weekday key ("mon" … "sun") where the room does not follow the home's week.
    own_weekdays: Mapping[str, str]


@dataclass(frozen=True)
class RoomPlans:
    """A room's plans with its week."""

    plans: tuple[Plan, ...]  # in the room's order; never empty
    week: RoomWeek  # which plan a day uses


class PlanReason(StrEnum):
    """Why a room uses a plan on a day."""

    EXCEPTION = "exception"  # the day's exception names the plan or what decides it
    KEYWORD = "keyword"  # one of the plan's keywords is in the calendar
    HOLIDAY = "holiday"  # the room's holiday plan
    OWN_WEEKDAY = "own_weekday"  # the room's own plan for the weekday
    DAY_TYPE = "day_type"  # the room's plan for the day type


@dataclass(frozen=True)
class PlanChoice:
    """The plan a room uses on a day, and why."""

    plan: Plan  # the plan
    reason: PlanReason  # why
    keyword: str | None = None  # the keyword found, for PlanReason.KEYWORD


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


def by_id(room: RoomPlans, plan_id: str | None) -> Plan:
    """The room's plan with an id; its first plan if that is gone."""
    return plan_by_id(plan_id, room.plans) or room.plans[0]


def keyword_choice(room: RoomPlans, titles: Sequence[str]) -> PlanChoice | None:
    """The room's first plan with a keyword in one of the titles; None if none has."""
    for plan in room.plans:
        for keyword in plan.keywords:
            if any(has_keyword(title, keyword) for title in titles):
                return PlanChoice(plan, PlanReason.KEYWORD, keyword)
    return None


def week_choice(room: RoomPlans, day: Day, reason: PlanReason | None = None) -> PlanChoice:
    """The plan the room's week gives the day: its own weekday, else the day type's plan."""
    own = room.week.own_weekdays.get(day.weekday)
    if own is not None:
        return PlanChoice(by_id(room, own), reason or PlanReason.OWN_WEEKDAY)
    plan_id = room.week.plan_id_by_day_type.get(day.day_type_id)
    return PlanChoice(by_id(room, plan_id), reason or PlanReason.DAY_TYPE)


def exception_choice(room: RoomPlans, day: Day) -> PlanChoice | None:
    """The plan the day's exception gives the room; None without one, or for a plan the room
    does not have (it then goes on as if there was none)."""
    exception = day.exception
    if exception is None:
        return None
    reason = PlanReason.EXCEPTION
    if exception.kind is ExceptionKind.PLAN:
        named = match_plan(exception.name or "", room.plans)
        return PlanChoice(named, reason) if named else None
    if exception.kind is ExceptionKind.HOLIDAY:
        return PlanChoice(by_id(room, room.week.holiday_plan_id), reason)
    if exception.kind is ExceptionKind.DAY_TYPE and day.exception_type_id:
        plan_id = room.week.plan_id_by_day_type.get(day.exception_type_id)
        return PlanChoice(by_id(room, plan_id), reason)
    return week_choice(room, day, reason)


def plan_choice(room: RoomPlans, day: Day) -> PlanChoice:
    """The plan a room uses on a day, and why: the first that applies of its exception, a
    keyword of its plans, its holiday plan, its own weekday, the day type."""
    if (chosen := exception_choice(room, day)) is not None:
        return chosen
    if (chosen := keyword_choice(room, day.titles)) is not None:
        return chosen
    if day.is_holiday:
        return PlanChoice(by_id(room, room.week.holiday_plan_id), PlanReason.HOLIDAY)
    return week_choice(room, day)


def plan_for_day(room: RoomPlans, day: Day) -> Plan:
    """The plan a room uses on a day (`plan_choice`)."""
    return plan_choice(room, day).plan


def room_keywords(rooms: Sequence[RoomPlans]) -> tuple[str, ...]:
    """Every keyword of the rooms' plans, each once, in order."""
    return tuple(dict.fromkeys(k for room in rooms for plan in room.plans for k in plan.keywords))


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


def starter_plans(
    new_id: Callable[[], str], working_name: str, free_name: str, week: HomeWeek
) -> RoomPlans:
    """A new room's plans: the starter working-day plan for the home's first day type, the
    starter free-day plan for the others and on holidays; `new_id` makes the plan ids, the names
    are translated."""
    working = Plan(new_id(), working_name, STARTER_WORKING_DAY)
    free = Plan(new_id(), free_name, STARTER_FREE_DAY)
    first = week.day_types[0].type_id
    by_type: Mapping[str, str] = {
        kind.type_id: (working if kind.type_id == first else free).plan_id
        for kind in week.day_types
    }
    return RoomPlans((working, free), RoomWeek(by_type, free.plan_id, {}))
