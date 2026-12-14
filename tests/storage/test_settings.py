"""The config entry's options and the rooms' sub-entry data (storage/settings.py)."""

from custom_components.weekheat.domain.days import KeywordRule
from custom_components.weekheat.domain.exercise import ExerciseSettings
from custom_components.weekheat.domain.room import RoomConfig
from custom_components.weekheat.storage.settings import (
    DayOptions,
    decode_day_options,
    decode_exercise,
    decode_room,
    encode_options,
    encode_room,
)

# The test home's day settings.
DAY = DayOptions(
    workday_sensor="binary_sensor.workday_sensor",
    exceptions_calendar="calendar.weekheat_ausnahmen",
    holiday_calendar="calendar.osterreich",
    keyword_calendars=("calendar.familie",),
    keyword_rules=(KeywordRule("schulfrei"), KeywordRule("Homeoffice", "Homeoffice")),
)
EXERCISE = ExerciseSettings(weekday="wed", minute=780, wait_seconds=90)  # Wednesdays at 13:00
# A room with everything set.
ROOM = RoomConfig(
    "Bad", ("climate.a", "climate.b"), ("binary_sensor.fenster",), 45, "sensor.t", 0.7
)


def test_the_options_read_back_as_they_were() -> None:
    """Day settings and the valve exercise, written and read."""
    options = encode_options(DAY, EXERCISE)
    assert decode_day_options(options) == DAY
    assert decode_exercise(options) == EXERCISE
    assert options["exercise_time"] == "13:00"


def test_minimal_options_get_the_defaults() -> None:
    """Only the two required calendars set: no holidays, keywords or exercise."""
    options = {"workday_sensor": "binary_sensor.w", "exceptions_calendar": "calendar.e"}
    day = decode_day_options(options)
    assert (day.holiday_calendar, day.keyword_calendars, day.keyword_rules) == (None, (), ())
    assert decode_exercise(options) == ExerciseSettings()


def test_the_day_settings_take_the_workdays_from_the_sensor() -> None:
    """The Workday sensor's working weekdays complete the settings."""
    settings = DAY.day_settings(["mon", "tue"])
    assert settings.workdays == frozenset({"mon", "tue"})
    assert settings.keyword_rules == DAY.keyword_rules


def test_a_rooms_data_reads_back_as_it_was() -> None:
    """The name is the sub-entry's title, the rest its data."""
    assert decode_room("Bad", encode_room(ROOM)) == ROOM


def test_a_room_with_thermostats_only_gets_the_defaults() -> None:
    """No windows, no room sensor: the default delay and margin."""
    assert decode_room("Bad", {"thermostats": ["climate.a"]}) == RoomConfig("Bad", ("climate.a",))
