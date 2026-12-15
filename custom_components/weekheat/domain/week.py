"""The home's day types and its week: which day type each weekday is (decisions.md, round 12,
point 1).

Every home starts with two day types, a weekday type for Monday to Friday and a weekend type for
Saturday and Sunday; administrators rename them, add more (e.g. "Kurzer Schultag") and assign
them to weekdays. Each room then picks a plan per day type (see `plans.py`). This module does not
decide days (see `days.py`) and does not store the week (see `storage/`).
"""

from collections import Counter
from collections.abc import Callable, Mapping
from dataclasses import dataclass
from enum import StrEnum

from .constants import USUAL_WORKDAYS, WEEKDAYS
from .names import name_key


@dataclass(frozen=True)
class DayType:
    """A kind of day the week can give a weekday."""

    type_id: str  # stable, unique in the home; the week and the rooms refer to it
    name: str  # as the user named it, e.g. "Wochentag"; what an exception names


@dataclass(frozen=True)
class HomeWeek:
    """The home's day types and which one each weekday is."""

    day_types: tuple[DayType, ...]  # in the home's order; never empty
    type_id_by_weekday: Mapping[str, str]  # the day type id by weekday key ("mon" … "sun")

    def type_of(self, weekday: str) -> str:
        """The day type id of a weekday; the first day type if the week does not say."""
        return self.type_id_by_weekday.get(weekday) or self.day_types[0].type_id

    def named(self, name: str) -> DayType | None:
        """The day type with a name, compared by `name_key`; None if there is none."""
        wanted = name_key(name)
        return next((kind for kind in self.day_types if name_key(kind.name) == wanted), None)


def default_week(new_id: Callable[[], str], weekday_name: str, weekend_name: str) -> HomeWeek:
    """A new home's week: `weekday_name` for Monday to Friday, `weekend_name` for Saturday and
    Sunday; `new_id` makes the ids, the names are translated."""
    weekday = DayType(new_id(), weekday_name)
    weekend = DayType(new_id(), weekend_name)
    return week_for(weekday, weekend, frozenset(USUAL_WORKDAYS))


def week_for(weekday: DayType, weekend: DayType, workdays: frozenset[str]) -> HomeWeek:
    """A week of two day types: `weekday` on the `workdays`, `weekend` on the others."""
    types = {day: (weekday if day in workdays else weekend).type_id for day in WEEKDAYS}
    return HomeWeek((weekday, weekend), types)


class WeekProblem(StrEnum):
    """A reason the home's week cannot be saved."""

    NO_TYPE = "no_type"  # there is no day type
    NO_NAME = "no_name"  # a day type has no name
    SAME_NAME = "same_name"  # two day types have the same name
    SAME_ID = "same_id"  # two day types have the same id
    WEEKDAYS = "weekdays"  # a weekday is missing, unknown, or names no day type


def week_problems(week: HomeWeek) -> set[WeekProblem]:
    """Everything wrong with the home's week; empty when it can be saved."""
    if not week.day_types:
        return {WeekProblem.NO_TYPE}
    keys = [name_key(kind.name) for kind in week.day_types]
    ids = {kind.type_id for kind in week.day_types}
    found = set()
    if not all(keys):
        found.add(WeekProblem.NO_NAME)
    if any(count > 1 for key, count in Counter(keys).items() if key):
        found.add(WeekProblem.SAME_NAME)
    if len(ids) < len(week.day_types):
        found.add(WeekProblem.SAME_ID)
    if not same_weekdays(week.type_id_by_weekday, ids):
        found.add(WeekProblem.WEEKDAYS)
    return found


def same_weekdays(type_id_by_weekday: Mapping[str, str], ids: set[str]) -> bool:
    """Whether every weekday, and nothing else, has one of the day types."""
    days = set(type_id_by_weekday)
    return days == set(WEEKDAYS) and all(type_id in ids for type_id in type_id_by_weekday.values())
