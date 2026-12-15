"""The working day / free day week and the keyword rules of weekheat-card (and of Weekheat before
round 12) in round 12's terms: day types, a room's week, keywords on plans (decisions.md,
round 12, point 9).

The old week gave a plan per working weekday and one free-day plan; which weekdays were working
days came from the Workday sensor. A keyword rule named a plan, or made the day free. Both are
translated so that every day heats as before: the old weekend (and holidays) becomes the free-day
plan, a rule's keyword moves to each room's plan of that name (the free-day plan for a free day).
This module translates only; the import and the store's migration call it.
"""

from collections import Counter
from collections.abc import Iterable, Mapping, Sequence
from dataclasses import dataclass, replace

from .constants import WEEKDAYS
from .names import name_key
from .plans import Plan, RoomPlans, RoomWeek, match_plan
from .week import HomeWeek


@dataclass(frozen=True)
class KeywordRule:
    """An old keyword rule: a keyword that made the day free or named a plan."""

    keyword: str  # searched for in event titles
    plan_name: str | None = None  # None: a free day; else a working day with this plan


def old_plan_ids(
    plan_id_by_weekday: Mapping[str, str], free_plan_id: str, first_plan_id: str, workdays: set[str]
) -> dict[str, str]:
    """The plan id the old week gave each weekday: its working-day plan (the first plan where the
    week had none) on a workday, the free-day plan on the others."""
    return {
        day: plan_id_by_weekday.get(day, first_plan_id) if day in workdays else free_plan_id
        for day in WEEKDAYS
    }


def card_room_week(
    room: tuple[Mapping[str, str], str, str], workdays: Iterable[str], home: HomeWeek
) -> RoomWeek:
    """A room's old week (working-day plan ids by weekday, free-day plan id, first plan id) as its
    week in the home's week: each day type gets the plan most of its weekdays had (on a tie the
    free-day plan, else the earlier weekday's), the weekdays that had another become its own;
    holidays use the free-day plan."""
    by_weekday = old_plan_ids(*room, set(workdays))
    by_type: dict[str, str] = {}
    for kind in home.day_types:
        days = [day for day in WEEKDAYS if home.type_of(day) == kind.type_id]
        counted = Counter(by_weekday[day] for day in days)
        ranked = sorted(counted, key=lambda plan: (counted[plan], plan == room[1]), reverse=True)
        by_type[kind.type_id] = ranked[0] if ranked else room[2]
    own = {day: plan for day, plan in by_weekday.items() if plan != by_type[home.type_of(day)]}
    return RoomWeek(by_type, room[1], own)


def rule_plan(room: RoomPlans, rule: KeywordRule) -> Plan | None:
    """The room's plan a rule's keyword moves to: the plan it names, or the free-day (holiday)
    plan for a free day; None if the room has no plan of that name."""
    if rule.plan_name:
        return match_plan(rule.plan_name, room.plans)
    return next((plan for plan in room.plans if plan.plan_id == room.week.holiday_plan_id), None)


def with_rules(room: RoomPlans, rules: Sequence[KeywordRule]) -> RoomPlans:
    """A room whose plans carry the rules' keywords, each once, in the rules' order."""
    added: dict[str, list[str]] = {}
    for rule in rules:
        plan = rule_plan(room, rule)
        if plan is not None and name_key(rule.keyword):
            added.setdefault(plan.plan_id, []).append(rule.keyword.strip())
    plans = tuple(
        replace(plan, keywords=merged(plan.keywords, added.get(plan.plan_id, [])))
        for plan in room.plans
    )
    return replace(room, plans=plans)


def merged(keywords: Sequence[str], more: Sequence[str]) -> tuple[str, ...]:
    """The keywords with more, each once (compared like names), in order."""
    kept: dict[str, str] = {}
    for keyword in (*keywords, *more):
        kept.setdefault(name_key(keyword), keyword)
    return tuple(kept.values())
