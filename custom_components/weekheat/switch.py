"""The room's switch *Zeitplan* (decisions.md, round 2, point 4): off, Weekheat leaves the room
alone; on, Weekheat runs it. Switching it on takes an imported room over from weekheat-card: its
automation is switched off (round 5, point 5). A configuration entity.
"""

from typing import Any

from homeassistant.components.switch import SwitchEntity
from homeassistant.const import EntityCategory, Platform
from homeassistant.core import HomeAssistant
from homeassistant.helpers.entity_platform import AddConfigEntryEntitiesCallback

from .runtime.entities import RoomEntity, async_add_room_entities
from .runtime.entry import WeekheatConfigEntry
from .runtime.ids import SCHEDULE_KEY

# Nothing is polled and actions only start runs: no limit (Quality Scale, parallel-updates).
PARALLEL_UPDATES = 0


async def async_setup_entry(
    hass: HomeAssistant,
    entry: WeekheatConfigEntry,
    async_add_entities: AddConfigEntryEntitiesCallback,
) -> None:
    """A switch *Zeitplan* for each room."""
    await async_add_room_entities(
        hass, entry, async_add_entities, Platform.SWITCH, [ScheduleSwitch]
    )


class ScheduleSwitch(RoomEntity, SwitchEntity):
    """Whether Weekheat runs the room."""

    key = SCHEDULE_KEY  # its unique id's end and translation key
    _attr_translation_key = key  # named *Zeitplan* (in German)
    _attr_entity_category = EntityCategory.CONFIG  # a setting of the room, not a control

    @property
    def is_on(self) -> bool:
        """Whether Weekheat runs the room."""
        record = self.room.record()
        return record is not None and record.is_scheduled

    async def async_turn_on(self, **kwargs: Any) -> None:  # noqa: ANN401, ARG002 - Home Assistant's signature
        """Run the room (and take it over from weekheat-card)."""
        await self.room.async_set_scheduled(is_on=True)

    async def async_turn_off(self, **kwargs: Any) -> None:  # noqa: ANN401, ARG002 - Home Assistant's signature
        """Leave the room alone."""
        await self.room.async_set_scheduled(is_on=False)
