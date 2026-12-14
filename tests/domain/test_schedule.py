"""What a room's plans want now and when that changes (domain/schedule.py)."""

from datetime import date, datetime, timedelta
from zoneinfo import ZoneInfo

from custom_components.weekheat.domain.constants import OFF_C
from custom_components.weekheat.domain.days import Day
from custom_components.weekheat.domain.periods import Period
from custom_components.weekheat.domain.plans import Plan, RoomPlans, Week
from custom_components.weekheat.domain.schedule import Change, next_change, wanted_setpoint

from .room_sim import STARTER, plain_day

VIENNA = ZoneInfo("Europe/Vienna")  # the home's time zone
MONDAY = date(2026, 11, 16)  # a plain working day


def days_from(first: date, count: int) -> list[Day]:
    """`count` days decided by their weekday, from `first` on."""
    return [plain_day(first + timedelta(days=offset)) for offset in range(count)]


def at(day: date, hour: int, minute: int = 0) -> datetime:
    """A moment in Vienna."""
    return datetime(day.year, day.month, day.day, hour, minute, tzinfo=VIENNA)


def test_the_wanted_setpoint_is_the_periods() -> None:
    """Monday 08:00: Werktag's 17 °C; 23:00: Off."""
    assert wanted_setpoint(STARTER, plain_day(MONDAY), 480) == 17.0
    assert wanted_setpoint(STARTER, plain_day(MONDAY), 1380) == OFF_C


def test_the_next_change_today() -> None:
    """Monday 08:00: 21 °C at 17:00."""
    assert next_change(STARTER, days_from(MONDAY, 2), at(MONDAY, 8)) == Change(at(MONDAY, 17), 21.0)


def test_off_across_midnight_is_no_change() -> None:
    """Monday 22:30: Off until Tuesday 06:00 (00:00 Off is the same setpoint)."""
    tuesday = MONDAY + timedelta(days=1)
    change = next_change(STARTER, days_from(MONDAY, 2), at(MONDAY, 22, 30))
    assert change == Change(at(tuesday, 6), 21.0)


def test_a_change_at_midnight_counts() -> None:
    """Friday 23:00 Off, Saturday's free-day plan starts with 16 °C at 00:00."""
    friday = MONDAY + timedelta(days=4)
    free = Plan("frei", "Freier Tag", (Period(0, 16),))
    room = RoomPlans((STARTER.plans[0], free), Week({}, free_day_plan_id="frei"))
    change = next_change(room, days_from(friday, 2), at(friday, 23))
    assert change == Change(at(friday + timedelta(days=1), 0), 16.0)


def test_no_change_within_the_days_given() -> None:
    """A plan that is 20 °C all day has no next change."""
    steady = RoomPlans((Plan("p", "Immer", (Period(0, 20),)),), Week({}, free_day_plan_id="p"))
    assert next_change(steady, days_from(MONDAY, 3), at(MONDAY, 8)) is None


def test_a_period_in_the_skipped_hour_comes_an_hour_later() -> None:
    """On 2027-03-28 02:00–03:00 does not exist in Vienna: a 02:30 period's timer is at 03:30."""
    sunday = date(2027, 3, 28)
    night = Plan("p", "Nacht", (Period(0, 18), Period(150, 21)))
    room = RoomPlans((night,), Week({}, free_day_plan_id="p"))
    change = next_change(room, days_from(sunday, 1), at(sunday, 1))
    assert change is not None
    assert change.at.utcoffset() == timedelta(hours=2)
    assert (change.at.hour, change.at.minute) == (3, 30)


def test_a_period_in_the_doubled_hour_is_at_its_first() -> None:
    """On 2026-10-25 02:00–03:00 comes twice in Vienna: a 02:30 period starts at the first."""
    sunday = date(2026, 10, 25)
    night = Plan("p", "Nacht", (Period(0, 18), Period(150, 21)))
    room = RoomPlans((night,), Week({}, free_day_plan_id="p"))
    change = next_change(room, days_from(sunday, 1), at(sunday, 1))
    assert change is not None
    assert change.at.utcoffset() == timedelta(hours=2)
