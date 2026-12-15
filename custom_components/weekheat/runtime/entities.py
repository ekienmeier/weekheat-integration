"""What every entity of a room shares: its device, its unique id, and being told of changes; and
the same for the home device "Weekheat" (decisions.md, round 2, point 6).

The platforms (`climate.py`, `switch.py`, …) are thin entities on a room's runner; this base lives
in the runtime because surfaces do not import each other (guideline A2). A room is a device named
like the room, in the area of the same name when there is one (decisions.md, round 2, point 1);
its entities' unique ids come from the room's sub-entry, so renaming keeps their history (round
6, point 7). Their entity ids come from the room's name and the entity's name in Home Assistant's
language (`climate.bad`, `switch.bad_zeitplan`): Home Assistant would put the area's name first,
which is the room's name again.
"""

from collections.abc import Sequence
from typing import ClassVar

from homeassistant.const import Platform
from homeassistant.core import HomeAssistant
from homeassistant.exceptions import ServiceValidationError
from homeassistant.helpers import area_registry as ar
from homeassistant.helpers.device_registry import DeviceEntryType, DeviceInfo
from homeassistant.helpers.entity import Entity
from homeassistant.helpers.entity_platform import AddConfigEntryEntitiesCallback
from homeassistant.helpers.translation import async_get_translations
from homeassistant.util import slugify

from ..const import DOMAIN
from .days import DayKeeper
from .entry import WeekheatConfigEntry
from .ids import unique_id
from .room import RoomRunner
from .texts import Texts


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
    """An entity of a room; `key` names it (its unique id's end and its translation key)."""

    key: ClassVar[str]  # the entity's key
    _attr_has_entity_name = True  # named "<room> <entity>", or like the room for its main entity
    _attr_should_poll = False  # the runner says when it changed

    def __init__(self, room: RoomRunner, entity_id: str) -> None:
        """The entity of a room, asking for `entity_id`."""
        self.room = room  # the room's runner
        self.entity_id = entity_id
        self._attr_unique_id = unique_id(room.room_id, self.key)  # survives renaming
        self._attr_device_info = room_device(room.hass, room)  # the room

    @classmethod
    def is_for(cls, room: RoomRunner) -> bool:  # noqa: ARG003 - for the subclasses
        """Whether the room has this entity (every room, unless a subclass says otherwise)."""
        return True

    async def async_added_to_hass(self) -> None:
        """Show the room's changes as they happen."""
        self.async_on_remove(self.room.add_listener(self.async_write_ha_state))


async def async_add_room_entities(
    hass: HomeAssistant,
    entry: WeekheatConfigEntry,
    async_add_entities: AddConfigEntryEntitiesCallback,
    platform: Platform,
    classes: Sequence[type[RoomEntity]],
) -> None:
    """Add each room's entities of a platform, with the room's sub-entry."""
    for room_id, room in entry.runtime_data.rooms.items():
        wanted = [cls for cls in classes if cls.is_for(room)]
        entities = [
            cls(room, await async_entity_id(hass, room, platform, cls.key)) for cls in wanted
        ]
        async_add_entities(entities, config_subentry_id=room_id)


def refusal(key: str) -> ServiceValidationError:
    """An action refused, with its message in Home Assistant's language (`exceptions`)."""
    return ServiceValidationError(translation_domain=DOMAIN, translation_key=key)


def home_device(entry_id: str) -> DeviceInfo:
    """The home device "Weekheat": the days, for every room."""
    return DeviceInfo(
        identifiers={(DOMAIN, entry_id)},
        name="Weekheat",
        manufacturer="Weekheat",
        entry_type=DeviceEntryType.SERVICE,
    )


class HomeEntity(Entity):
    """An entity of the home device; `key` names it (its unique id's end, its translation key)."""

    key: ClassVar[str]  # the entity's key
    _attr_has_entity_name = True  # named "Weekheat <entity>", or "Weekheat" for the calendar
    _attr_should_poll = False  # the day keeper says when the days changed

    def __init__(self, keeper: DayKeeper, texts: Texts, entry_id: str) -> None:
        """The entity of the home, showing the keeper's days with `texts`."""
        self.keeper = keeper  # the decided days
        self.texts = texts  # Weekheat's texts in Home Assistant's language
        self._attr_unique_id = unique_id(entry_id, self.key)  # one home per entry
        self._attr_device_info = home_device(entry_id)  # the home

    async def async_added_to_hass(self) -> None:
        """Show the days' changes as they happen."""
        self.async_on_remove(self.keeper.add_listener(self.async_write_ha_state))
