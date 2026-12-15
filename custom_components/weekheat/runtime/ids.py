"""The unique ids of a room's entities, and the entity id of its main one (its climate entity).

A unique id is the room's sub-entry id and the entity's key (`<sub-entry>_room`), so renaming a
room keeps its entities' history (decisions.md, round 6, point 7). The logbook attaches a room's
entries to its climate entity (round 2, point 9), which it finds by that unique id.
"""

from typing import Final

from homeassistant.const import Platform
from homeassistant.core import HomeAssistant
from homeassistant.helpers import entity_registry as er

from ..const import DOMAIN

MAIN_KEY: Final = "room"  # the key of a room's climate entity: the room itself


def unique_id(room_id: str, key: str) -> str:
    """The unique id of a room's entity `key`."""
    return f"{room_id}_{key}"


def main_entity_id(hass: HomeAssistant, room_id: str) -> str | None:
    """The entity id of a room's climate entity; None before it is registered."""
    registry = er.async_get(hass)
    return registry.async_get_entity_id(Platform.CLIMATE, DOMAIN, unique_id(room_id, MAIN_KEY))
