"""A room's devices as the domain sees them: Home Assistant's states turned into readings.

The one place where the states of thermostats, windows and the room sensor are read (guideline
A5). Unavailable and unknown states count as unreachable; a room sensor that is no number counts
as none (weekheat-card's design, *Room sensor*). This module decides and writes nothing.
"""

from datetime import datetime
from typing import Final

from homeassistant.components.climate.const import (
    ATTR_CURRENT_TEMPERATURE,
    ATTR_HVAC_ACTION,
    HVACAction,
    HVACMode,
)
from homeassistant.const import ATTR_TEMPERATURE, STATE_ON, STATE_UNAVAILABLE, STATE_UNKNOWN
from homeassistant.core import HomeAssistant, State

from ..domain.room import RoomConfig, RoomReadings, ThermostatReading

UNREACHABLE_STATES: Final = (STATE_UNAVAILABLE, STATE_UNKNOWN)  # states of a device out of reach


def number(value: object) -> float | None:
    """A state or attribute as a number; None if it is none."""
    if isinstance(value, bool) or not isinstance(value, int | float | str):
        return None
    try:
        return float(value)
    except ValueError:
        return None


def thermostat_reading(state: State | None) -> ThermostatReading:
    """What a thermostat's state says."""
    if state is None or state.state in UNREACHABLE_STATES:
        return ThermostatReading(is_available=False)
    return ThermostatReading(
        is_available=True,
        is_off=state.state == HVACMode.OFF,
        setpoint_c=number(state.attributes.get(ATTR_TEMPERATURE)),
        current_c=number(state.attributes.get(ATTR_CURRENT_TEMPERATURE)),
        is_heating=state.attributes.get(ATTR_HVAC_ACTION) == HVACAction.HEATING,
    )


def open_since(hass: HomeAssistant, windows: tuple[str, ...]) -> dict[str, datetime]:
    """Since when each open window has been open."""
    states = (hass.states.get(entity_id) for entity_id in windows)
    return {
        state.entity_id: state.last_changed for state in states if state and state.state == STATE_ON
    }


def room_temperature(hass: HomeAssistant, config: RoomConfig) -> float | None:
    """The room sensor's temperature; None without one or when it is no number."""
    state = hass.states.get(config.room_sensor) if config.room_sensor else None
    return number(state.state) if state is not None else None


def room_readings(
    hass: HomeAssistant, config: RoomConfig, now: datetime, *, is_heating_on: bool
) -> RoomReadings:
    """What a room's devices report now."""
    thermostats = {
        entity_id: thermostat_reading(hass.states.get(entity_id))
        for entity_id in config.thermostats
    }
    return RoomReadings(
        now=now,
        thermostats=thermostats,
        open_since=open_since(hass, config.windows),
        room_c=room_temperature(hass, config),
        is_heating_on=is_heating_on,
    )
