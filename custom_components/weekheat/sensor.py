"""The room's sensors (decisions.md, round 2, point 3): *Status*, *Plan heute*, *Nächste
Änderung* and *Nächste Temperatur*; and the home's (point 6): *Heute* and *Morgen* (a working day
or a free day), *Grund heute* and *Grund morgen* (why).

*Status* is `domain/status.py`'s state (plan, manual, window open, off, paused, …), named in Home
Assistant's language. The next change and its temperature are the plans', within the decided days;
unknown if the plans do not change within them.
"""

from datetime import datetime, timedelta
from typing import ClassVar

from homeassistant.components.sensor import SensorDeviceClass, SensorEntity
from homeassistant.const import Platform, UnitOfTemperature
from homeassistant.core import HomeAssistant
from homeassistant.helpers.entity_platform import AddConfigEntryEntitiesCallback
from homeassistant.util import dt as dt_util

from .domain.day_label import DayLabel, DayReason, day_label
from .domain.status import RoomState
from .runtime.entities import HomeEntity, RoomEntity, async_add_room_entities
from .runtime.entry import WeekheatConfigEntry
from .runtime.room_view import plan_today, upcoming_change
from .runtime.texts import async_texts, reason_text

# Nothing is polled and actions only start runs: no limit (Quality Scale, parallel-updates).
PARALLEL_UPDATES = 0


async def async_setup_entry(
    hass: HomeAssistant,
    entry: WeekheatConfigEntry,
    async_add_entities: AddConfigEntryEntitiesCallback,
) -> None:
    """The sensors of each room, and the home's."""
    sensors = [StatusSensor, PlanTodaySensor, NextChangeSensor, NextTemperatureSensor]
    await async_add_room_entities(hass, entry, async_add_entities, Platform.SENSOR, sensors)
    keeper, texts = entry.runtime_data.keeper, await async_texts(hass)
    home = [TodaySensor, TomorrowSensor, ReasonTodaySensor, ReasonTomorrowSensor]
    async_add_entities([sensor(keeper, texts, entry.entry_id) for sensor in home])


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


class DaySensor(HomeEntity, SensorEntity):
    """A sensor of one of the decided days: today, or `offset` days later."""

    offset: ClassVar[int] = 0  # days after today

    def label(self) -> DayLabel:
        """How the day is shown."""
        day = self.keeper.day(dt_util.now().date() + timedelta(days=self.offset))
        return day_label(day, self.keeper.week)


class TodaySensor(DaySensor):
    """What makes today what it is: normal, a holiday, a keyword or an exception."""

    key = "today"  # its unique id's end and translation key
    _attr_translation_key = key  # named *Heute* (in German), its states translated
    _attr_device_class = SensorDeviceClass.ENUM  # one of the reasons
    _attr_options = [reason.value for reason in DayReason]  # noqa: RUF012 - Home Assistant's attribute

    @property
    def native_value(self) -> str:
        """The reason."""
        return self.label().reason.value


class TomorrowSensor(TodaySensor):
    """What makes tomorrow what it is."""

    key = "tomorrow"  # its unique id's end and translation key
    _attr_translation_key = key  # named *Morgen* (in German), its states translated
    offset = 1  # tomorrow


class ReasonTodaySensor(DaySensor):
    """Why today is what it is."""

    key = "reason_today"  # its unique id's end and translation key
    _attr_translation_key = key  # named *Grund heute* (in German)

    @property
    def native_value(self) -> str:
        """The reason, in Home Assistant's language."""
        return reason_text(self.texts, self.label())


class ReasonTomorrowSensor(ReasonTodaySensor):
    """Why tomorrow is what it is."""

    key = "reason_tomorrow"  # its unique id's end and translation key
    _attr_translation_key = key  # named *Grund morgen* (in German)
    offset = 1  # tomorrow
