"""The settings in Weekheat's config entry: the home's options and each room's sub-entry data.

*Configure* keeps the day settings and the valve exercise in the config entry's options; *+ Add
room* and *Reconfigure* keep a room's devices in its sub-entry's data, its name in the sub-entry's
title (decisions.md, round 1, point 5). This module is the one place where those dicts are read and
written (guideline A5); the forms that fill them are the flows'.
"""

from collections.abc import Iterable, Mapping
from dataclasses import dataclass
from typing import Any, Final

from ..domain.constants import (
    EXERCISE_MINUTE_DEFAULT,
    EXERCISE_WAIT_DEFAULT_SECONDS,
    MARGIN_DEFAULT_C,
    WINDOW_DELAY_DEFAULT_SECONDS,
)
from ..domain.days import DaySettings, KeywordRule
from ..domain.exercise import ExerciseSettings
from ..domain.room import RoomConfig
from .codec import clock_minute, clock_text

# The keys of the config entry's options.
WORKDAY_SENSOR: Final = "workday_sensor"  # the Workday binary sensor's entity id
EXCEPTIONS_CALENDAR: Final = "exceptions_calendar"  # the exceptions calendar's entity id
HOLIDAY_CALENDAR: Final = "holiday_calendar"  # the holiday calendar's entity id, or None
KEYWORD_CALENDARS: Final = "keyword_calendars"  # the keyword calendars' entity ids
KEYWORD_RULES: Final = "keyword_rules"  # the keyword rules: [{"keyword": …, "plan": … or None}]
EXERCISE_WEEKDAY: Final = "exercise_weekday"  # the valve exercise's weekday key, or None: off
EXERCISE_TIME: Final = "exercise_time"  # its time of day, "HH:MM"
EXERCISE_WAIT: Final = "exercise_wait_seconds"  # how long each step holds the valves, seconds
KEYWORD: Final = "keyword"  # a keyword rule's keyword
PLAN: Final = "plan"  # a keyword rule's plan name, or None for a free day
RULE_SEPARATOR: Final = ":"  # between a keyword and its plan, as typed in *Day settings*

# The keys of a room's sub-entry data.
THERMOSTATS: Final = "thermostats"  # the climate entity ids
WINDOWS: Final = "windows"  # the window and door sensors' entity ids
WINDOW_DELAY: Final = "window_delay_seconds"  # how long a window must be open, seconds
ROOM_SENSOR: Final = "room_sensor"  # the room sensor's entity id, or None
MARGIN: Final = "margin_c"  # the room sensor's margin, °C


@dataclass(frozen=True)
class DayOptions:
    """The day settings as the user set them; the workdays come from the Workday sensor."""

    # The Workday binary sensor's entity id; None: Monday to Friday, no holidays (round 6, point 3).
    workday_sensor: str | None = None
    exceptions_calendar: str | None = None  # the exceptions calendar's entity id; None: none
    holiday_calendar: str | None = None  # the holiday calendar's entity id; None: none
    keyword_calendars: tuple[str, ...] = ()  # the keyword calendars, in order
    keyword_rules: tuple[KeywordRule, ...] = ()  # the keyword rules, in order

    def day_settings(self, workdays: Iterable[str]) -> DaySettings:
        """The settings of the day decision, with the Workday sensor's working weekdays."""
        return DaySettings(
            workdays=frozenset(workdays),
            exceptions_calendar=self.exceptions_calendar,
            holiday_calendar=self.holiday_calendar,
            keyword_calendars=self.keyword_calendars,
            keyword_rules=self.keyword_rules,
        )


def decode_rule(stored: Mapping[str, Any]) -> KeywordRule:
    """A keyword rule as stored in the options."""
    return KeywordRule(str(stored[KEYWORD]), stored.get(PLAN) or None)


def decode_day_options(options: Mapping[str, Any]) -> DayOptions:
    """The day settings in the config entry's options."""
    return DayOptions(
        workday_sensor=options.get(WORKDAY_SENSOR) or None,
        exceptions_calendar=options.get(EXCEPTIONS_CALENDAR) or None,
        holiday_calendar=options.get(HOLIDAY_CALENDAR) or None,
        keyword_calendars=tuple(options.get(KEYWORD_CALENDARS, ())),
        keyword_rules=tuple(decode_rule(rule) for rule in options.get(KEYWORD_RULES, ())),
    )


def decode_exercise(options: Mapping[str, Any]) -> ExerciseSettings:
    """The valve exercise settings in the config entry's options."""
    time_text = options.get(EXERCISE_TIME)
    return ExerciseSettings(
        weekday=options.get(EXERCISE_WEEKDAY) or None,
        minute=clock_minute(time_text) if time_text else EXERCISE_MINUTE_DEFAULT,
        wait_seconds=int(options.get(EXERCISE_WAIT, EXERCISE_WAIT_DEFAULT_SECONDS)),
    )


def encode_day_options(day: DayOptions) -> dict[str, Any]:
    """The config entry's options for the day settings."""
    rules = [{KEYWORD: rule.keyword, PLAN: rule.plan_name} for rule in day.keyword_rules]
    return {
        WORKDAY_SENSOR: day.workday_sensor,
        EXCEPTIONS_CALENDAR: day.exceptions_calendar,
        HOLIDAY_CALENDAR: day.holiday_calendar,
        KEYWORD_CALENDARS: list(day.keyword_calendars),
        KEYWORD_RULES: rules,
    }


def encode_exercise(exercise: ExerciseSettings) -> dict[str, Any]:
    """The config entry's options for the valve exercise."""
    return {
        EXERCISE_WEEKDAY: exercise.weekday,
        EXERCISE_TIME: clock_text(exercise.minute),
        EXERCISE_WAIT: exercise.wait_seconds,
    }


def encode_options(day: DayOptions, exercise: ExerciseSettings) -> dict[str, Any]:
    """The config entry's options for day settings and a valve exercise."""
    return {**encode_day_options(day), **encode_exercise(exercise)}


def rule_text(rule: KeywordRule) -> str:
    """A keyword rule as typed in *Day settings*: "keyword", or "keyword: plan"."""
    return f"{rule.keyword}{RULE_SEPARATOR} {rule.plan_name}" if rule.plan_name else rule.keyword


def parse_rule_text(text: str) -> KeywordRule | None:
    """A keyword rule as typed in *Day settings*; None for one without a keyword."""
    keyword, _, plan = text.partition(RULE_SEPARATOR)
    return KeywordRule(keyword.strip(), plan.strip() or None) if keyword.strip() else None


def decode_room(title: str, data: Mapping[str, Any]) -> RoomConfig:
    """A room's configuration from its sub-entry's title and data."""
    return RoomConfig(
        name=title,
        thermostats=tuple(data[THERMOSTATS]),
        windows=tuple(data.get(WINDOWS, ())),
        window_delay_seconds=int(data.get(WINDOW_DELAY, WINDOW_DELAY_DEFAULT_SECONDS)),
        room_sensor=data.get(ROOM_SENSOR) or None,
        margin_c=float(data.get(MARGIN, MARGIN_DEFAULT_C)),
    )


def encode_room(config: RoomConfig) -> dict[str, Any]:
    """A room's sub-entry data (its name is the sub-entry's title)."""
    return {
        THERMOSTATS: list(config.thermostats),
        WINDOWS: list(config.windows),
        WINDOW_DELAY: config.window_delay_seconds,
        ROOM_SENSOR: config.room_sensor,
        MARGIN: config.margin_c,
    }
