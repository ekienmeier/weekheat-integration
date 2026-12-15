"""weekheat-card's setup as Home Assistant has it loaded, for the import (round 6, point 1).

Finds the automations made from the room blueprint `weekheat_room.yaml` and the script made from
the day script blueprint `weekheat_day.yaml` (in whatever folder they were imported to), reads
their blueprint inputs, the rooms' plans (`schedule.get_schedule`), state helpers and heating
switches, and gives `storage/card_import.py` what it needs. The inputs are read from the
configuration Home Assistant made from the blueprint (see `blueprint_inputs`); never from a file.
The only write is `async_take_over`: switching a room's automation off when Weekheat takes the
room over (round 5, point 5).
"""

from collections.abc import Iterable, Mapping, Sequence
from dataclasses import dataclass
from typing import Any, Final, Protocol

from homeassistant.const import ATTR_ENTITY_ID, SERVICE_TURN_OFF, STATE_OFF, STATE_ON
from homeassistant.core import HomeAssistant

from ..storage.card_import import CardRoom, CardSchedule, as_list
from .day_sources import async_answer

AUTOMATION_DOMAIN: Final = "automation"  # Home Assistant's automations
SCRIPT_DOMAIN: Final = "script"  # Home Assistant's scripts
ROOM_BLUEPRINT: Final = "weekheat_room.yaml"  # the file name of the card's room blueprint
DAY_BLUEPRINT: Final = "weekheat_day.yaml"  # the file name of the card's day script blueprint
EXERCISE_BLUEPRINT: Final = "weekheat_exercise.yaml"  # the card's valve exercise script blueprint
# The room blueprint's inputs that name the card's own helpers: plans, state, heating switch.
HELPER_INPUTS: Final = ("plans", "free_day", "state", "heating_switch")
FRIENDLY_NAME: Final = "friendly_name"  # the state attribute with an entity's name
STATE_VARIABLE: Final = "state_entity"  # the room blueprint's variable of the state helper
STATE_INPUT: Final = "state"  # the room blueprint's input of the state helper
EXERCISE_TRIGGER: Final = "exercise"  # the id of the room blueprint's exercise time trigger
EXERCISE_TIME_INPUT: Final = "exercise_time"  # the room blueprint's input of the exercise time
STOP_ACTIONS: Final = "stop_actions"  # automation.turn_off's field: stop a run that is going


class BlueprintEntity(Protocol):
    """An automation or script entity as Home Assistant has it loaded."""

    entity_id: str  # its entity id
    raw_config: Mapping[str, Any] | None  # its configuration as written

    @property
    def referenced_blueprint(self) -> str | None:
        """The path of the blueprint it was made from; None if none."""


@dataclass(frozen=True)
class CardAutomation:
    """A room automation of the card."""

    entity_id: str  # the automation, e.g. "automation.weekheat_schlafzimmer"
    alias: str  # its name, e.g. "Weekheat Schlafzimmer"
    inputs: Mapping[str, Any]  # its blueprint inputs
    is_on: bool  # it is switched on: it still runs its room


def is_blueprint(path: str | None, file_name: str) -> bool:
    """Whether a blueprint path names a blueprint file, in any folder."""
    return path is not None and path.rsplit("/", 1)[-1] == file_name


def made_from(hass: HomeAssistant, domain: str, file_name: str) -> list[BlueprintEntity]:
    """The loaded automations or scripts (by `domain`) made from a blueprint file."""
    component = hass.data.get(domain)
    entities: list[BlueprintEntity] = list(getattr(component, "entities", []))
    return [entity for entity in entities if is_blueprint(entity.referenced_blueprint, file_name)]


def blueprint_inputs(entity: BlueprintEntity) -> dict[str, Any]:
    """The inputs an automation or script got from the card's blueprint.

    Home Assistant keeps the configuration with the inputs filled in; the card's blueprints hand
    every input on as a variable of the same name (defaults included), except that the room
    blueprint names the state helper `state_entity` and uses the exercise time only in its trigger
    with the id "exercise". weekheat-card is frozen, so this stays as it is.
    """
    config = entity.raw_config or {}
    inputs = dict(config.get("variables") or {})
    if STATE_VARIABLE in inputs:
        inputs[STATE_INPUT] = inputs.pop(STATE_VARIABLE)
    triggers = [item for item in as_list(config.get("triggers")) if isinstance(item, Mapping)]
    times = [item.get("at") for item in triggers if item.get("id") == EXERCISE_TRIGGER]
    if times:
        inputs[EXERCISE_TIME_INPUT] = times[0]
    return inputs


def name_of(hass: HomeAssistant, entity_id: str) -> str:
    """An entity's name as shown; its id without a state."""
    state = hass.states.get(entity_id)
    return str(state.attributes.get(FRIENDLY_NAME) or entity_id) if state else entity_id


def card_automations(hass: HomeAssistant) -> list[CardAutomation]:
    """The card's room automations, in Home Assistant's order."""
    return [
        CardAutomation(
            entity.entity_id,
            name_of(hass, entity.entity_id),
            blueprint_inputs(entity),
            hass.states.is_state(entity.entity_id, STATE_ON),
        )
        for entity in made_from(hass, AUTOMATION_DOMAIN, ROOM_BLUEPRINT)
    ]


def card_entities(hass: HomeAssistant, automations: Iterable[CardAutomation]) -> list[str]:
    """What the card made for its rooms and days: the automations, their helpers (schedule
    helpers, state helpers, heating switches) and the scripts; each once, only those that exist."""
    found: list[object] = []
    for automation in automations:
        found.append(automation.entity_id)
        for key in HELPER_INPUTS:
            value = automation.inputs.get(key)
            found += value if isinstance(value, list) else [value]
    for file_name in (DAY_BLUEPRINT, EXERCISE_BLUEPRINT):
        found += [script.entity_id for script in made_from(hass, SCRIPT_DOMAIN, file_name)]
    unique = dict.fromkeys(item for item in found if isinstance(item, str))
    return [entity_id for entity_id in unique if hass.states.get(entity_id) is not None]


def day_script_inputs(hass: HomeAssistant) -> Mapping[str, Any] | None:
    """The inputs of the card's day script; None if there is none."""
    scripts = made_from(hass, SCRIPT_DOMAIN, DAY_BLUEPRINT)
    return blueprint_inputs(scripts[0]) if scripts else None


async def async_schedules(
    hass: HomeAssistant, entity_ids: Sequence[str]
) -> dict[str, CardSchedule]:
    """The schedule helpers that exist among `entity_ids`, with Monday's blocks."""
    loaded = [entity_id for entity_id in entity_ids if hass.states.get(entity_id) is not None]
    if not loaded:
        return {}
    answer = await async_answer(hass, ("schedule", "get_schedule"), {}, loaded)
    return {
        entity_id: CardSchedule(name_of(hass, entity_id), tuple(days.get("monday") or ()))
        for entity_id, days in answer.items()
        if isinstance(days, dict)
    }


def state_of(hass: HomeAssistant, entity_id: object) -> str | None:
    """The state of an entity named by an input; None without one."""
    state = hass.states.get(entity_id) if isinstance(entity_id, str) and entity_id else None
    return state.state if state is not None else None


async def async_card_room(hass: HomeAssistant, automation: CardAutomation) -> CardRoom:
    """Everything `card_import` needs of one room automation."""
    inputs = automation.inputs
    schedules = await async_schedules(hass, as_list(inputs.get("plans")))
    switch = state_of(hass, inputs.get("heating_switch"))
    return CardRoom(
        automation.alias,
        inputs,
        schedules,
        state_text=state_of(hass, inputs.get("state")),
        is_heating_on=switch != STATE_OFF,
    )


def card_automation_of(unique_id: str | None) -> str | None:
    """The card automation a room was imported from, by the room's unique id; None if it was
    not imported (its unique id is then a ULID)."""
    is_card = unique_id is not None and unique_id.startswith(f"{AUTOMATION_DOMAIN}.")
    return unique_id if is_card else None


async def async_take_over(hass: HomeAssistant, automation_id: str) -> None:
    """Switch a room's automation off: Weekheat runs the room from now on."""
    if hass.states.is_state(automation_id, STATE_ON):
        data = {ATTR_ENTITY_ID: automation_id, STOP_ACTIONS: True}
        await hass.services.async_call(AUTOMATION_DOMAIN, SERVICE_TURN_OFF, data, blocking=True)
