"""The forms can be shown: Home Assistant turns each into the field list the browser gets."""

import probatio
import pytest
from homeassistant.helpers import config_validation as cv

from custom_components.weekheat.domain.days import KeywordRule
from custom_components.weekheat.domain.exercise import ExerciseSettings
from custom_components.weekheat.domain.room import RoomConfig
from custom_components.weekheat.flows.forms import (
    add_room_schema,
    day_schema,
    exercise_schema,
    import_schema,
    room_schema,
)
from custom_components.weekheat.runtime.card_reader import CardAutomation
from custom_components.weekheat.storage.settings import DayOptions

from ..runtime.home import ROOM
from .card import AUTOMATION, ROOM_INPUTS

RULES = (KeywordRule("Homeoffice", "Home-Office"),)  # a keyword rule with a plan
DAY = DayOptions("binary_sensor.w", keyword_rules=RULES)  # day settings, filled in
CARD = CardAutomation(AUTOMATION, "Weekheat Bad", ROOM_INPUTS, is_on=True)  # a found card room


@pytest.mark.parametrize(
    "schema",
    [
        day_schema(DAY),
        exercise_schema(ExerciseSettings("mon")),
        add_room_schema(["climate.x"]),
        room_schema(ROOM, []),
        room_schema(RoomConfig("Leer", ("climate.a",)), []),
        import_schema([CARD], with_settings=True),
    ],
)
def test_every_form_can_be_shown(schema: probatio.Schema) -> None:
    """Each field has a selector the frontend knows."""
    fields = probatio.to_field_list(schema, custom_serializer=cv.custom_serializer)
    assert all("selector" in field for field in fields)
