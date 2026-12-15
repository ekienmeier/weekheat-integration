"""The room's sensors (decisions.md, round 2, point 3): *Status*, *Plan heute*, *Nächste
Änderung* and *Nächste Temperatur*.

*Status* is `domain/status.py`'s state (plan, manual, window open, off, paused, …), named in Home
Assistant's language. The next change and its temperature are the plans', within the decided days;
unknown if the plans do not change within them.
"""

from datetime import datetime

from homeassistant.components.sensor import SensorDeviceClass, SensorEntity
from homeassistant.const import Platform, UnitOfTemperature
from homeassistant.core import HomeAssistant
from homeassistant.helpers.entity_platform import AddConfigEntryEntitiesCallback

from .domain.status import RoomState
from .runtime.entities import RoomEntity, async_add_room_entities
from .runtime.entry import WeekheatConfigEntry
from .runtime.room_view import plan_today, upcoming_change


async def async_setup_entry(
    hass: HomeAssistant,
    entry: WeekheatConfigEntry,
    async_add_entities: AddConfigEntryEntitiesCallback,
) -> None:
    """The sensors of each room."""
    sensors = [StatusSensor, PlanTodaySensor, NextChangeSensor, NextTemperatureSensor]
    await async_add_room_entities(hass, entry, async_add_entities, Platform.SENSOR, sensors)


class StatusSensor(RoomEntity, SensorEntity):
    """The room's status."""

    key = "status"  # its unique id's end and translation key
    _attr_translation_key = key  # named *Status*, its states translated
    _attr_device_class = SensorDeviceClass.ENUM  # one of the states
    _attr_options = [state.value for state in RoomState]  # noqa: RUF012 - Home Assistant's attribute

    @property
    def native_value(self) -> str | None:
        """The status now."""
        status = self.room.status()
        return status.state.value if status else None


class PlanTodaySensor(RoomEntity, SensorEntity):
    """The name of the plan the room follows today."""

    key = "plan_today"  # its unique id's end and translation key
    _attr_translation_key = key  # named *Plan heute* (in German)

    @property
    def native_value(self) -> str | None:
        """Today's plan."""
        return plan_today(self.room)


class NextChangeSensor(RoomEntity, SensorEntity):
    """When the room's plans change the setpoint next."""

    key = "next_change"  # its unique id's end and translation key
    _attr_translation_key = key  # named *Nächste Änderung* (in German)
    _attr_device_class = SensorDeviceClass.TIMESTAMP  # a moment

    @property
    def native_value(self) -> datetime | None:
        """The next change's moment."""
        change = upcoming_change(self.room)
        return change.at if change else None


class NextTemperatureSensor(RoomEntity, SensorEntity):
    """The setpoint of the room's next change."""

    key = "next_temperature"  # its unique id's end and translation key
    _attr_translation_key = key  # named *Nächste Temperatur* (in German)
    _attr_device_class = SensorDeviceClass.TEMPERATURE  # a temperature
    _attr_native_unit_of_measurement = UnitOfTemperature.CELSIUS  # in °C

    @property
    def native_value(self) -> float | None:
        """The next change's setpoint."""
        change = upcoming_change(self.room)
        return change.setpoint_c if change else None
