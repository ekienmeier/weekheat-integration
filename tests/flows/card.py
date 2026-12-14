"""A fake weekheat-card in the test home: one room automation ("Weekheat Bad") and the day script.

Home Assistant's automation and script components are not loaded in these tests, so their loaded
entities are stood in for where the card reader looks for them (`hass.data`); the schedule helpers
answer `schedule.get_schedule`, and `automation.turn_off` switches the automation's state off.
"""

from collections.abc import Sequence
from dataclasses import dataclass, field
from datetime import time
from typing import Any

from homeassistant.core import ServiceCall, ServiceResponse, SupportsResponse

from ..runtime.home import EXCEPTIONS, FAMILY, WINDOW, WORKDAY, A, B, Home, targets

AUTOMATION = "automation.weekheat_bad"  # the room automation
WERKTAG, FREI = "schedule.bad_werktag", "schedule.bad_freier_tag"  # its plans' helpers
STATE = "input_text.weekheat_bad_state"  # its state helper
SWITCH = "input_boolean.bad_heizung"  # its heating switch
ROOM_PATH = "ekienmeier/weekheat_room.yaml"  # where the room blueprint was imported to
# The room automation's inputs, as written by the card.
ROOM_INPUTS = {
    "room_name": "Bad",
    "thermostats": [A, B],
    "plans": [WERKTAG, FREI],
    "free_day": FREI,
    "windows": [WINDOW],
    "window_delay": 45,
    "heating_switch": SWITCH,
    "state": STATE,
    "exercise_day": "wed",
    "exercise_time": "13:00:00",
    "exercise_wait": 60,
}
# The day script's inputs.
DAY_INPUTS = {
    "workday": WORKDAY,
    "exceptions": EXCEPTIONS,
    "calendars": [FAMILY],
    "rules": ["schulfrei"],
}
# The helpers' Monday blocks, as `schedule.get_schedule` answers them.
BLOCKS = {
    WERKTAG: [
        {"from": time(6), "to": time(7), "data": {"temperature": 21}},
        {"from": time(7), "to": time(22), "data": {"temperature": 18}},
    ],
    FREI: [{"from": time(8), "to": time(22), "data": {"temperature": 20}}],
}


@dataclass
class BlueprintEntity:
    """A loaded automation or script made from a blueprint."""

    entity_id: str  # its entity id
    referenced_blueprint: str  # the blueprint's path
    inputs: dict[str, Any]  # its blueprint inputs
    raw_config: dict[str, Any] = field(init=False)  # its configuration, inputs filled in

    def __post_init__(self) -> None:
        """The configuration as the card's blueprints make it: every input a variable (the state
        helper as `state_entity`), the exercise time in a trigger."""
        variables = {**self.inputs, "th_list": "{{ thermostats }}"}
        if "state" in variables:
            variables["state_entity"] = variables.pop("state")
        triggers = [
            {"trigger": "time", "at": variables.pop("exercise_time", "13:00:00"), "id": "exercise"}
        ]
        self.raw_config = {"variables": variables, "triggers": [{"trigger": "event"}, *triggers]}


@dataclass
class Component:
    """A loaded component's entities."""

    entities: list[BlueprintEntity]  # its entities


def install_card(home: Home, thermostats: Sequence[str] = (A, B)) -> list[str]:
    """Give the home the card's room (with these thermostats) and day script; the list collects
    the automations turned off."""
    hass = home.hass
    inputs = {**ROOM_INPUTS, "thermostats": list(thermostats)}
    hass.data["automation"] = Component([BlueprintEntity(AUTOMATION, ROOM_PATH, inputs)])
    day = BlueprintEntity("script.weekheat_day", "ekienmeier/weekheat_day.yaml", DAY_INPUTS)
    hass.data["script"] = Component([day])
    hass.states.async_set(AUTOMATION, "on", {"friendly_name": "Weekheat Bad"})
    hass.states.async_set(WERKTAG, "off", {"friendly_name": "Bad Werktag"})
    hass.states.async_set(FREI, "off", {"friendly_name": "Bad Freier Tag"})
    hass.states.async_set(STATE, '{"climate.bad_a": [23.0]}')
    hass.states.async_set(SWITCH, "on")
    return register_card_actions(home)


def register_card_actions(home: Home) -> list[str]:
    """Fake schedule.get_schedule and automation.turn_off."""
    hass, turned_off = home.hass, []

    async def get_schedule(call: ServiceCall) -> ServiceResponse:
        """The Monday blocks of each helper asked for."""
        return {key: {"monday": BLOCKS[key]} for key in targets(call)}

    async def turn_off(call: ServiceCall) -> None:
        """Switch automations off."""
        for entity_id in targets(call):
            turned_off.append(entity_id)
            hass.states.async_set(entity_id, "off", {"friendly_name": "Weekheat Bad"})

    only = SupportsResponse.ONLY
    hass.services.async_register("schedule", "get_schedule", get_schedule, supports_response=only)
    hass.services.async_register("automation", "turn_off", turn_off)
    return turned_off
