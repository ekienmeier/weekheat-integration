"""The home's day types and week (domain/week.py)."""

from dataclasses import replace
from itertools import count

from custom_components.weekheat.domain.week import (
    DayType,
    HomeWeek,
    WeekProblem,
    default_week,
    week_problems,
)

from .homes import WEEK, WEEKDAY, WEEKEND


def test_a_new_home_has_weekdays_and_weekends() -> None:
    """Monday to Friday the first type, Saturday and Sunday the second; ids from `new_id`."""
    ids = count()
    week = default_week(lambda: f"t{next(ids)}", "Wochentag", "Wochenende")
    assert week.day_types == (DayType("t0", "Wochentag"), DayType("t1", "Wochenende"))
    assert [week.type_of(day) for day in ("fri", "sat")] == ["t0", "t1"]
    assert week_problems(week) == set()


def test_a_weekday_the_week_lacks_is_the_first_type() -> None:
    """A gap in the stored week does not leave a day without a type."""
    assert HomeWeek(WEEK.day_types, {}).type_of("sun") == WEEKDAY.type_id


def test_a_day_type_is_found_by_its_name() -> None:
    """Compared like plan names; an unknown name finds nothing."""
    assert WEEK.named("wochen-ende") == WEEKEND
    assert WEEK.named("Ferien") is None


def test_the_weeks_problems() -> None:
    """No type; a missing or repeated name or id; weekdays missing or naming nothing."""
    assert week_problems(HomeWeek((), {})) == {WeekProblem.NO_TYPE}
    nameless = replace(WEEK, day_types=(replace(WEEKDAY, name=" "), WEEKEND))
    assert week_problems(nameless) == {WeekProblem.NO_NAME}
    twins = replace(WEEK, day_types=(WEEKDAY, replace(WEEKEND, name="wochentag")))
    assert week_problems(twins) == {WeekProblem.SAME_NAME}
    same_id = replace(WEEK, day_types=(WEEKDAY, replace(WEEKEND, type_id=WEEKDAY.type_id)))
    assert week_problems(same_id) == {WeekProblem.SAME_ID, WeekProblem.WEEKDAYS}
    gap = replace(WEEK, type_id_by_weekday={"mon": WEEKDAY.type_id})
    assert week_problems(gap) == {WeekProblem.WEEKDAYS}
    unknown = replace(WEEK, type_id_by_weekday={**WEEK.type_id_by_weekday, "sun": "gone"})
    assert week_problems(unknown) == {WeekProblem.WEEKDAYS}
