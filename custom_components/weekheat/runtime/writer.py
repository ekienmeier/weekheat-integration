"""Writing a setpoint to a thermostat and waiting until it reports it.

The only code that calls climate actions (guideline H6): an off thermostat is switched to heat
first, since HomeKit Controller ignores the HVAC mode sent with a setpoint; then the setpoint is
set, and the write counts only once the thermostat reports it, within SETTLE_SECONDS (weekheat-
card's design, *Writes and failures*). The valve exercise's moves and its giving back are here too
(`async_move_valves`, `async_give_back`). This module decides nothing about what to write.
"""

import asyncio
import logging
from collections.abc import Callable
from typing import Any

from homeassistant.components.climate.const import (
    ATTR_HVAC_MODE,
    SERVICE_SET_HVAC_MODE,
    SERVICE_SET_TEMPERATURE,
    HVACMode,
)
from homeassistant.components.climate.const import (
    DOMAIN as CLIMATE_DOMAIN,
)
from homeassistant.const import ATTR_ENTITY_ID, ATTR_TEMPERATURE
from homeassistant.core import Event, EventStateChangedData, HomeAssistant, State, callback
from homeassistant.exceptions import HomeAssistantError
from homeassistant.helpers.event import async_track_state_change_event

from ..domain.constants import SAME_SETPOINT_C, SETTLE_SECONDS
from ..domain.control.memory import Write
from ..domain.exercise import ExercisePlan
from .readings import number

_LOGGER = logging.getLogger(__name__)  # Weekheat's log


def noting(
    reached: asyncio.Event, is_done: Callable[[State | None], bool]
) -> Callable[[Event[EventStateChangedData]], None]:
    """A state listener that sets `reached` once a new state is done."""

    @callback
    def check(event: Event[EventStateChangedData]) -> None:
        """Note a state that is done."""
        if is_done(event.data["new_state"]):
            reached.set()

    return check


async def async_wait_for(
    hass: HomeAssistant, entity_id: str, is_done: Callable[[State | None], bool]
) -> bool:
    """Wait up to SETTLE_SECONDS until an entity's state is done; whether it got there."""
    if is_done(hass.states.get(entity_id)):
        return True
    reached = asyncio.Event()
    stop = async_track_state_change_event(hass, entity_id, noting(reached, is_done))
    try:
        async with asyncio.timeout(SETTLE_SECONDS):
            await reached.wait()
    except TimeoutError:
        return False
    finally:
        stop()
    return True


def has_setpoint(setpoint_c: float) -> Callable[[State | None], bool]:
    """A test whether a thermostat is on and reports a setpoint."""

    def is_done(state: State | None) -> bool:
        """Whether the state is on with the setpoint."""
        if state is None or state.state == HVACMode.OFF:
            return False
        reported_c = number(state.attributes.get(ATTR_TEMPERATURE))
        return reported_c is not None and abs(reported_c - setpoint_c) < SAME_SETPOINT_C

    return is_done


def is_on(state: State | None) -> bool:
    """Whether a thermostat's mode is no longer off."""
    return state is not None and state.state != HVACMode.OFF


async def async_climate(hass: HomeAssistant, action: str, data: dict[str, Any]) -> None:
    """Call a climate action and wait until it is done."""
    await hass.services.async_call(CLIMATE_DOMAIN, action, data, blocking=True)


async def async_write(hass: HomeAssistant, write: Write) -> bool:
    """Write a setpoint; whether the thermostat reported it in time."""
    entity_id = write.entity_id
    try:
        if write.needs_heat_mode:
            heat = {ATTR_ENTITY_ID: entity_id, ATTR_HVAC_MODE: str(HVACMode.HEAT)}
            await async_climate(hass, SERVICE_SET_HVAC_MODE, heat)
            await async_wait_for(hass, entity_id, is_on)
        setpoint = {ATTR_ENTITY_ID: entity_id, ATTR_TEMPERATURE: write.setpoint_c}
        await async_climate(hass, SERVICE_SET_TEMPERATURE, setpoint)
    except HomeAssistantError as error:
        _LOGGER.warning(
            "Weekheat could not set %s to %s °C: %s", entity_id, write.setpoint_c, error
        )
        return False
    return await async_wait_for(hass, entity_id, has_setpoint(write.setpoint_c))


async def async_try(hass: HomeAssistant, action: str, data: dict[str, Any]) -> None:
    """Call a climate action; a failure is logged, and the exercise goes on."""
    try:
        await async_climate(hass, action, data)
    except HomeAssistantError as error:
        _LOGGER.warning("Weekheat could not %s %s: %s", action, data[ATTR_ENTITY_ID], error)


async def async_move_valves(hass: HomeAssistant, plan: ExercisePlan) -> None:
    """Move the valves through an exercise's steps; thermostats that are off go to heat first."""
    if switched_off := plan.switched_off():
        heat = {ATTR_ENTITY_ID: switched_off, ATTR_HVAC_MODE: str(HVACMode.HEAT)}
        await async_try(hass, SERVICE_SET_HVAC_MODE, heat)
    for step in plan.steps:
        setpoint = {ATTR_ENTITY_ID: list(plan.before), ATTR_TEMPERATURE: step.setpoint_c}
        await async_try(hass, SERVICE_SET_TEMPERATURE, setpoint)
        await asyncio.sleep(step.wait_seconds)


async def async_give_back(hass: HomeAssistant, plan: ExercisePlan) -> None:
    """Give each exercised thermostat back its setpoint and mode; wait until they report them."""
    given: dict[str, float] = {}
    for entity_id, reading in plan.before.items():
        if reading.setpoint_c is not None:
            setpoint = {ATTR_ENTITY_ID: entity_id, ATTR_TEMPERATURE: reading.setpoint_c}
            await async_try(hass, SERVICE_SET_TEMPERATURE, setpoint)
            given[entity_id] = reading.setpoint_c
        if reading.is_off:
            off = {ATTR_ENTITY_ID: entity_id, ATTR_HVAC_MODE: str(HVACMode.OFF)}
            await async_try(hass, SERVICE_SET_HVAC_MODE, off)
    waits = (async_wait_for(hass, key, reported(value_c)) for key, value_c in given.items())
    await asyncio.gather(*waits)


async def async_exercise_valves(hass: HomeAssistant, plan: ExercisePlan) -> None:
    """Exercise one room's valves, and give everything back even if it is stopped."""
    try:
        await async_move_valves(hass, plan)
    finally:
        await async_give_back(hass, plan)


def reported(setpoint_c: float) -> Callable[[State | None], bool]:
    """A test whether a thermostat reports a setpoint, whatever its mode."""

    def is_done(state: State | None) -> bool:
        """Whether the state has the setpoint."""
        reported_c = number(state.attributes.get(ATTR_TEMPERATURE)) if state else None
        return reported_c is not None and abs(reported_c - setpoint_c) < SAME_SETPOINT_C

    return is_done
