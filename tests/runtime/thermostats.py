"""Fake heat-only thermostats for the test home: real climate entities on a test platform.

Each takes a setpoint at once and notes it in `taken`, unless it is unavailable, deaf (it ignores
writes) or failing (its action raises).
"""

from collections.abc import Callable
from dataclasses import dataclass, field
from typing import Any

from homeassistant.components.climate import ClimateEntity
from homeassistant.components.climate.const import ClimateEntityFeature, HVACAction, HVACMode
from homeassistant.const import ATTR_TEMPERATURE, UnitOfTemperature
from homeassistant.core import HomeAssistant
from homeassistant.exceptions import HomeAssistantError
from homeassistant.setup import async_setup_component
from pytest_homeassistant_custom_component.common import setup_test_component_platform

from custom_components.weekheat.domain.constants import OFF_C

ROOM_AIR_C = 19.0  # what every fake thermostat measures


@dataclass
class Behaviour:
    """How the fake thermostats behave, shared by all of them."""

    taken: list[tuple[str, float]] = field(default_factory=list)  # the setpoints written
    deaf: set[str] = field(default_factory=set)  # thermostats that ignore writes
    failing: set[str] = field(default_factory=set)  # thermostats whose action fails


class FakeThermostat(ClimateEntity):
    """A heat-only radiator thermostat."""

    _attr_should_poll = False  # it changes only when told
    _attr_temperature_unit = UnitOfTemperature.CELSIUS  # in °C
    _attr_hvac_modes = [HVACMode.HEAT, HVACMode.OFF]  # noqa: RUF012 - Home Assistant's attribute
    _attr_supported_features = ClimateEntityFeature.TARGET_TEMPERATURE  # a setpoint
    _attr_min_temp = OFF_C  # like the real valves, which take Off
    _attr_max_temp = 30.0  # like the real valves

    def __init__(self, entity_id: str, behaviour: Behaviour) -> None:
        """A thermostat with this `entity_id`."""
        self.entity_id = entity_id
        self.behaviour = behaviour  # shared with the other fakes
        self._attr_target_temperature = OFF_C  # its setpoint
        self._attr_hvac_mode = HVACMode.HEAT  # heat or off
        self._attr_current_temperature = ROOM_AIR_C  # what it measures

    def show(self, setpoint_c: float, mode: str, *, available: bool = True) -> None:
        """Set what it reports, as if changed on the device."""
        self._attr_target_temperature = setpoint_c
        self._attr_hvac_mode = HVACMode(mode)
        self._attr_available = available
        self.async_write_ha_state()

    def heat(self, *, is_heating: bool) -> None:
        """Report heating or idle."""
        self._attr_hvac_action = HVACAction.HEATING if is_heating else HVACAction.IDLE
        self.async_write_ha_state()

    async def async_set_temperature(self, **kwargs: Any) -> None:  # noqa: ANN401 - Home Assistant's signature
        """Take a setpoint (unless deaf, failing or unavailable)."""
        if self.entity_id in self.behaviour.failing:
            raise HomeAssistantError(self.entity_id)
        if self.entity_id in self.behaviour.deaf or not self.available:
            return
        setpoint_c = float(kwargs[ATTR_TEMPERATURE])
        self.behaviour.taken.append((self.entity_id, setpoint_c))
        self.show(setpoint_c, self.hvac_mode or HVACMode.HEAT)

    async def async_set_hvac_mode(self, hvac_mode: HVACMode) -> None:
        """Switch heat or off; the setpoint stays."""
        self.show(self.target_temperature or OFF_C, hvac_mode)


async def async_install(
    hass: HomeAssistant, entity_ids: list[str], behaviour: Behaviour
) -> Callable[[str], FakeThermostat]:
    """Add the fake thermostats to Home Assistant; returns how to find one by entity id."""
    fakes = {entity_id: FakeThermostat(entity_id, behaviour) for entity_id in entity_ids}
    setup_test_component_platform(hass, "climate", list(fakes.values()))
    assert await async_setup_component(hass, "climate", {"climate": [{"platform": "test"}]})
    await hass.async_block_till_done()
    return fakes.__getitem__
