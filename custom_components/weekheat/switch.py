"""The room's switch *Zeitplan* (decisions.md, round 2, point 4): off, Weekheat leaves the room
alone; on, Weekheat runs it. Switching it on takes an imported room over from weekheat-card: its
automation is switched off (round 5, point 5). A configuration entity.
"""

from typing import Any

from homeassistant.components.switch import SwitchEntity
from homeassistant.const import EntityCategory, Platform
from homeassistant.core import HomeAssistant
from homeassistant.helpers.entity_platform import AddConfigEntryEntitiesCallback

from .runtime.entities import RoomEntity, async_entity_id
from .runtime.entry import WeekheatConfigEntry
from .runtime.room import RoomRunner

KEY = "schedule"  # the entity's key and translation key


async def async_setup_entry(
    hass: HomeAssistant,
    entry: WeekheatConfigEntry,
    async_add_entities: AddConfigEntryEntitiesCallback,
) -> None:
    """A switch *Zeitplan* for each room."""
    for room_id, room in entry.runtime_data.rooms.items():
        entity_id = await async_entity_id(hass, room, Platform.SWITCH, KEY)
        async_add_entities([ScheduleSwitch(room, entity_id)], config_subentry_id=room_id)


class ScheduleSwitch(RoomEntity, SwitchEntity):
    """Whether Weekheat runs the room."""

    _attr_translation_key = KEY  # named *Zeitplan* (in German)
    _attr_entity_category = EntityCategory.CONFIG  # a setting of the room, not a control

    def __init__(self, room: RoomRunner, entity_id: str) -> None:
        """The switch of a room."""
        super().__init__(room, KEY, entity_id)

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
