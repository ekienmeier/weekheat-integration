"""The fields of Weekheat's forms, and what a filled-in form gives back.

The field keys are the stored keys of `storage/settings.py`, so a form's answer is close to what is
stored; the labels and help texts are in the translation files. Optional entity fields show their
current value as a suggestion, so they can be cleared (decisions.md, round 6, point 3).
"""

from collections.abc import Iterable, Mapping, Sequence
from typing import Any, Final

import probatio
from homeassistant.const import UnitOfTemperature, UnitOfTime
from homeassistant.helpers import selector

from ..domain.constants import (
    EXERCISE_WAIT_MAX_SECONDS,
    EXERCISE_WAIT_MIN_SECONDS,
    MARGIN_MAX_C,
    MARGIN_MIN_C,
    MARGIN_STEP_C,
    WEEKDAYS,
    WINDOW_DELAY_MAX_SECONDS,
    WINDOW_DELAY_MIN_SECONDS,
)
from ..domain.exercise import ExerciseSettings
from ..domain.room import RoomConfig
from ..runtime.card_reader import CardAutomation
from ..storage.codec import clock_minute, clock_text
from ..storage.settings import (
    EXCEPTIONS_CALENDAR,
    EXERCISE_TIME,
    EXERCISE_WAIT,
    EXERCISE_WEEKDAY,
    HOLIDAY_CALENDAR,
    KEYWORD_CALENDARS,
    KEYWORD_RULES,
    MARGIN,
    ROOM_SENSOR,
    THERMOSTATS,
    WINDOW_DELAY,
    WINDOWS,
    WORKDAY_SENSOR,
    DayOptions,
    parse_rule_text,
    rule_text,
)

NAME: Final = "name"  # a new room's name
ROOMS: Final = "rooms"  # the card rooms ticked for the import
CARD_SETTINGS: Final = "card_settings"  # take the day settings and valve exercise from the card
NO_EXERCISE: Final = "off"  # the weekday choice of no valve exercise
WEEKDAY_KEY: Final = "weekday"  # the translation key of the weekday choices
# The choice of a room sensor: a temperature sensor.
TEMPERATURE_SENSOR: Final = selector.EntitySelector(
    selector.EntitySelectorConfig(domain="sensor", device_class="temperature")
)


def suggested(key: str, value: object) -> probatio.Optional:
    """An optional field that suggests its current value (and can be cleared)."""
    return probatio.Optional(key, description={"suggested_value": value})


def entities(
    domain: str,
    *,
    multiple: bool = False,
    integration: str | None = None,
    exclude: Sequence[str] = (),
) -> selector.EntitySelector:
    """A choice of entities of one domain."""
    config = selector.EntitySelectorConfig(
        domain=domain, multiple=multiple, exclude_entities=list(exclude)
    )
    if integration is not None:
        config["integration"] = integration
    return selector.EntitySelector(config)


def number(low: float, high: float, step: float, unit: str) -> selector.NumberSelector:
    """A number field as a box."""
    mode = selector.NumberSelectorMode.BOX
    return selector.NumberSelector(
        selector.NumberSelectorConfig(
            min=low, max=high, step=step, unit_of_measurement=unit, mode=mode
        )
    )


def day_schema(day: DayOptions) -> probatio.Schema:
    """*Day settings*: Workday, the calendars and the keyword rules; every field may be empty."""
    workday = entities("binary_sensor", integration="workday")
    rules = selector.TextSelector(selector.TextSelectorConfig(multiple=True))
    rule_texts = [rule_text(rule) for rule in day.keyword_rules]
    return probatio.Schema(
        {
            suggested(WORKDAY_SENSOR, day.workday_sensor): workday,
            suggested(EXCEPTIONS_CALENDAR, day.exceptions_calendar): entities("calendar"),
            suggested(HOLIDAY_CALENDAR, day.holiday_calendar): entities("calendar"),
            suggested(KEYWORD_CALENDARS, list(day.keyword_calendars)): entities(
                "calendar", multiple=True
            ),
            suggested(KEYWORD_RULES, rule_texts): rules,
        }
    )


def day_options(answer: Mapping[str, Any]) -> DayOptions:
    """The day settings of a filled-in *Day settings* form."""
    rules = (parse_rule_text(str(text)) for text in answer.get(KEYWORD_RULES) or ())
    return DayOptions(
        workday_sensor=answer.get(WORKDAY_SENSOR) or None,
        exceptions_calendar=answer.get(EXCEPTIONS_CALENDAR) or None,
        holiday_calendar=answer.get(HOLIDAY_CALENDAR) or None,
        keyword_calendars=tuple(answer.get(KEYWORD_CALENDARS) or ()),
        keyword_rules=tuple(rule for rule in rules if rule is not None),
    )


def exercise_schema(exercise: ExerciseSettings) -> probatio.Schema:
    """*Valve exercise*: the weekday (or none), the time and the wait."""
    weekdays = selector.SelectSelector(
        selector.SelectSelectorConfig(options=[NO_EXERCISE, *WEEKDAYS], translation_key=WEEKDAY_KEY)
    )
    wait = number(EXERCISE_WAIT_MIN_SECONDS, EXERCISE_WAIT_MAX_SECONDS, 1, UnitOfTime.SECONDS)
    return probatio.Schema(
        {
            probatio.Required(EXERCISE_WEEKDAY, default=exercise.weekday or NO_EXERCISE): weekdays,
            probatio.Required(
                EXERCISE_TIME, default=clock_text(exercise.minute)
            ): selector.TimeSelector(),
            probatio.Required(EXERCISE_WAIT, default=exercise.wait_seconds): wait,
        }
    )


def exercise_settings(answer: Mapping[str, Any]) -> ExerciseSettings:
    """The valve exercise of a filled-in *Valve exercise* form."""
    weekday = answer[EXERCISE_WEEKDAY]
    return ExerciseSettings(
        weekday=None if weekday == NO_EXERCISE else weekday,
        minute=clock_minute(str(answer[EXERCISE_TIME])),
        wait_seconds=int(answer[EXERCISE_WAIT]),
    )


def add_room_schema(taken: Sequence[str]) -> probatio.Schema:
    """*+ Add room*: a name and the thermostats not in another room (round 6, point 5)."""
    return probatio.Schema(
        {
            probatio.Required(NAME): selector.TextSelector(),
            probatio.Required(THERMOSTATS): entities("climate", multiple=True, exclude=taken),
        }
    )


def room_schema(config: RoomConfig, taken: Sequence[str]) -> probatio.Schema:
    """A room's *Reconfigure*: its devices, the window delay and the margin (round 6, point 6)."""
    thermostats = entities("climate", multiple=True, exclude=taken)
    delay = number(WINDOW_DELAY_MIN_SECONDS, WINDOW_DELAY_MAX_SECONDS, 1, UnitOfTime.SECONDS)
    margin = number(MARGIN_MIN_C, MARGIN_MAX_C, MARGIN_STEP_C, UnitOfTemperature.CELSIUS)
    return probatio.Schema(
        {
            probatio.Required(THERMOSTATS, default=list(config.thermostats)): thermostats,
            suggested(WINDOWS, list(config.windows)): entities("binary_sensor", multiple=True),
            probatio.Required(WINDOW_DELAY, default=config.window_delay_seconds): delay,
            suggested(ROOM_SENSOR, config.room_sensor): TEMPERATURE_SENSOR,
            probatio.Required(MARGIN, default=config.margin_c): margin,
        }
    )


def import_schema(automations: Iterable[CardAutomation], *, with_settings: bool) -> probatio.Schema:
    """*Import from weekheat-card*: the rooms to import, all ticked, and (while setting up) the
    box for the card's day settings and valve exercise (round 6, point 2)."""
    found = list(automations)
    options = [selector.SelectOptionDict(value=a.entity_id, label=a.alias) for a in found]
    rooms = selector.SelectSelector(selector.SelectSelectorConfig(options=options, multiple=True))
    fields: dict[Any, Any] = {probatio.Required(ROOMS, default=[a.entity_id for a in found]): rooms}
    if with_settings:
        fields[probatio.Required(CARD_SETTINGS, default=True)] = selector.BooleanSelector()
    return probatio.Schema(fields)
