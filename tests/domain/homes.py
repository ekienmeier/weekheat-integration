"""The test home's week, shared by the domain's tests: Monday to Friday "Wochentag", Saturday and
Sunday "Wochenende" (decisions.md, round 12, point 1)."""

from collections.abc import Mapping
from datetime import date

from custom_components.weekheat.domain.constants import WEEKDAYS
from custom_components.weekheat.domain.days import Day
from custom_components.weekheat.domain.plans import RoomWeek
from custom_components.weekheat.domain.week import DayType, HomeWeek, week_for

WEEKDAY = DayType("wt", "Wochentag")  # Monday to Friday
WEEKEND = DayType("we", "Wochenende")  # Saturday and Sunday
WEEK = week_for(WEEKDAY, WEEKEND, frozenset(WEEKDAYS[:5]))  # the test home's week


def room_week(
    working: str, free: str, own: Mapping[str, str] | None = None, holiday: str | None = None
) -> RoomWeek:
    """A room's week: plan `working` on Wochentag, `free` on Wochenende and (unless `holiday`
    says otherwise) on holidays, `own` for its own weekdays."""
    return RoomWeek({WEEKDAY.type_id: working, WEEKEND.type_id: free}, holiday or free, own or {})


def plain_day(day: date, week: HomeWeek = WEEK) -> Day:
    """A day decided by its weekday alone."""
    return Day(day, week.type_of(WEEKDAYS[day.weekday()]))
