"""The room's binary sensor *Fenster* (decisions.md, round 2, point 5), for a room with windows:
on once a window has been open for the room's delay, so it shows what Weekheat reacts to.
"""

from homeassistant.components.binary_sensor import BinarySensorEntity
from homeassistant.components.binary_sensor.const import BinarySensorDeviceClass
from homeassistant.const import Platform
from homeassistant.core import HomeAssistant
from homeassistant.helpers.entity_platform import AddConfigEntryEntitiesCallback

from .runtime.entities import RoomEntity, async_add_room_entities
from .runtime.entry import WeekheatConfigEntry
from .runtime.room import RoomRunner
from .runtime.room_view import is_window_open_now

# Nothing is polled and actions only start runs: no limit (Quality Scale, parallel-updates).
PARALLEL_UPDATES = 0


async def async_setup_entry(
    hass: HomeAssistant,
    entry: WeekheatConfigEntry,
    async_add_entities: AddConfigEntryEntitiesCallback,
) -> None:
    """A *Fenster* for each room with windows."""
    platform = Platform.BINARY_SENSOR
    await async_add_room_entities(hass, entry, async_add_entities, platform, [WindowSensor])


class WindowSensor(RoomEntity, BinarySensorEntity):
    """Whether the room counts a window as open."""

    key = "window"  # its unique id's end and translation key
    _attr_translation_key = key  # named *Fenster* (in German)
    _attr_device_class = BinarySensorDeviceClass.WINDOW  # shown as a window

    @classmethod
    def is_for(cls, room: RoomRunner) -> bool:
        """Only a room with windows has one."""
        return bool(room.config.windows)

    @property
    def is_on(self) -> bool:
        """Open once a window has been open for the delay."""
        return is_window_open_now(self.room)
