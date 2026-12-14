"""The room's climate entity (decisions.md, round 2, point 2): the whole room as one thermostat.

Current temperature: the room sensor, else the thermostats' average. Setpoint: what the room wants
now (the plan, a manual change, what comes back while it is held). Heat and off: the heating
switch. Heating or idle: the room's valves (`domain/status.py`). Setting a temperature is a
manual change for all the room's thermostats until the next period; it is refused while the
heating is off or *Zeitplan* is off.
"""

from typing import Any

from homeassistant.components.climate import ClimateEntity
from homeassistant.components.climate.const import ClimateEntityFeature, HVACAction, HVACMode
from homeassistant.const import ATTR_TEMPERATURE, Platform, UnitOfTemperature
from homeassistant.core import HomeAssistant
from homeassistant.exceptions import ServiceValidationError
from homeassistant.helpers.entity_platform import AddConfigEntryEntitiesCallback

from .const import DOMAIN
from .domain.constants import MAX_C, MIN_C, PLAN_STEP_C
from .domain.manual import HeatingOffError
from .runtime.entities import RoomEntity, async_entity_id
from .runtime.entry import WeekheatConfigEntry
from .runtime.room import RoomPausedError, RoomRunner

KEY = "room"  # the entity's key: the room itself


async def async_setup_entry(
    hass: HomeAssistant,
    entry: WeekheatConfigEntry,
    async_add_entities: AddConfigEntryEntitiesCallback,
) -> None:
    """A climate entity for each room."""
    for room_id, room in entry.runtime_data.rooms.items():
        entity_id = await async_entity_id(hass, room, Platform.CLIMATE, KEY)
        async_add_entities([RoomClimate(room, entity_id)], config_subentry_id=room_id)


class RoomClimate(RoomEntity, ClimateEntity):
    """A room as one thermostat."""

    _attr_name = None  # named like the room
    _attr_temperature_unit = UnitOfTemperature.CELSIUS  # setpoints and readings in °C
    _attr_min_temp = MIN_C  # the lowest setpoint a manual change sets
    _attr_max_temp = MAX_C  # the highest setpoint a manual change sets
    _attr_target_temperature_step = PLAN_STEP_C  # the step of the plans
    _attr_hvac_modes = [HVACMode.HEAT, HVACMode.OFF]  # noqa: RUF012 - Home Assistant's attribute
    # A setpoint, and heat and off.
    _attr_supported_features = (
        ClimateEntityFeature.TARGET_TEMPERATURE
        | ClimateEntityFeature.TURN_ON
        | ClimateEntityFeature.TURN_OFF
    )

    def __init__(self, room: RoomRunner, entity_id: str) -> None:
        """The climate entity of a room."""
        super().__init__(room, KEY, entity_id)

    @property
    def hvac_mode(self) -> HVACMode:
        """Heat while the room's heating is on, else off."""
        record = self.room.record()
        return HVACMode.HEAT if record is None or record.is_heating_on else HVACMode.OFF

    @property
    def hvac_action(self) -> HVACAction:
        """Heating while a valve heats, idle otherwise, off with the heating off."""
        status = self.room.status()
        if self.hvac_mode is HVACMode.OFF:
            return HVACAction.OFF
        return HVACAction.HEATING if status and status.is_heating else HVACAction.IDLE

    @property
    def current_temperature(self) -> float | None:
        """The room's temperature."""
        status = self.room.status()
        return status.current_c if status else None

    @property
    def target_temperature(self) -> float | None:
        """The setpoint the room shows."""
        status = self.room.status()
        return status.setpoint_c if status else None

    async def async_set_temperature(self, **kwargs: Any) -> None:  # noqa: ANN401 - Home Assistant's signature
        """A manual change for the whole room; refused while it is off or paused."""
        if (mode := kwargs.get("hvac_mode")) is not None:
            await self.async_set_hvac_mode(mode)
        try:
            self.room.set_setpoint(float(kwargs[ATTR_TEMPERATURE]))
        except HeatingOffError as error:
            raise ServiceValidationError(
                translation_domain=DOMAIN, translation_key="heating_off"
            ) from error
        except RoomPausedError as error:
            raise ServiceValidationError(
                translation_domain=DOMAIN, translation_key="paused"
            ) from error

    async def async_set_hvac_mode(self, hvac_mode: HVACMode) -> None:
        """Heat or off: the room's heating switch."""
        await self.room.async_set_heating(is_on=hvac_mode == HVACMode.HEAT)
