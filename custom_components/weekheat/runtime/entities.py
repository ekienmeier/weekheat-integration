"""What every entity of a room shares: its device, its unique id, and being told of changes.

The platforms (`climate.py`, `switch.py`, …) are thin entities on a room's runner; this base lives
in the runtime because surfaces do not import each other (guideline A2). A room is a device named
like the room, in the area of the same name when there is one (decisions.md, round 2, point 1);
its entities' unique ids come from the room's sub-entry, so renaming keeps their history (round
6, point 7). Their entity ids come from the room's name and the entity's name in Home Assistant's
language (`climate.bad`, `switch.bad_zeitplan`): Home Assistant would put the area's name first,
which is the room's name again.
"""

from homeassistant.core import HomeAssistant
from homeassistant.helpers import area_registry as ar
from homeassistant.helpers.device_registry import DeviceInfo
from homeassistant.helpers.entity import Entity
from homeassistant.helpers.translation import async_get_translations
from homeassistant.util import slugify

from ..const import DOMAIN
from .room import RoomRunner


def room_device(hass: HomeAssistant, room: RoomRunner) -> DeviceInfo:
    """A room's device, in the area of the same name if there is one (none is created)."""
    name = room.config.name
    area = ar.async_get(hass).async_get_area_by_name(name)
    return DeviceInfo(
        identifiers={(DOMAIN, room.room_id)},
        name=name,
        manufacturer="Weekheat",
        suggested_area=area.name if area is not None else None,
    )


async def async_entity_id(hass: HomeAssistant, room: RoomRunner, platform: str, key: str) -> str:
    """The entity id a room's entity asks for: the room's name, then the entity's name (the
    translation of `key`), if it has one."""
    names = await async_get_translations(hass, hass.config.language, "entity", {DOMAIN})
    entity_name = names.get(f"component.{DOMAIN}.entity.{platform}.{key}.name")
    parts = [room.config.name] if entity_name is None else [room.config.name, entity_name]
    return f"{platform}.{slugify(' '.join(parts))}"


class RoomEntity(Entity):
    """An entity of a room."""

    _attr_has_entity_name = True  # named "<room> <entity>", or like the room for its main entity
    _attr_should_poll = False  # the runner says when it changed

    def __init__(self, room: RoomRunner, key: str, entity_id: str) -> None:
        """The entity `key` of a room, asking for `entity_id`."""
        self.room = room  # the room's runner
        self.entity_id = entity_id
        self._attr_unique_id = f"{room.room_id}_{key}"  # from the sub-entry: survives renaming
        self._attr_device_info = room_device(room.hass, room)  # the room

    async def async_added_to_hass(self) -> None:
        """Show the room's changes as they happen."""
        self.async_on_remove(self.room.add_listener(self.async_write_ha_state))
