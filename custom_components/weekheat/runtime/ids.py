"""The keys and unique ids of a room's entities, and how to find their entity ids.

A unique id is the room's sub-entry id and the entity's key (`<sub-entry>_room`), so renaming a
room keeps its entities' history (decisions.md, round 6, point 7). The logbook attaches a room's
entries to its climate entity (round 2, point 9) and the frontend calls actions on the climate
entity, *Zeitplan* and *Zurück zum Plan*; both find them by their unique ids. The keys live here
because the platforms and the API both need them and must not import each other (A2).
"""

from typing import Final

from homeassistant.const import Platform
from homeassistant.core import HomeAssistant
from homeassistant.helpers import entity_registry as er

from ..const import DOMAIN

MAIN_KEY: Final = "room"  # the key of a room's climate entity: the room itself
SCHEDULE_KEY: Final = "schedule"  # the key of a room's switch *Zeitplan*
BACK_KEY: Final = "back_to_plan"  # the key of a room's button *Zurück zum Plan*


def unique_id(room_id: str, key: str) -> str:
    """The unique id of a room's entity `key`."""
    return f"{room_id}_{key}"


def entity_id_of(hass: HomeAssistant, platform: Platform, room_id: str, key: str) -> str | None:
    """The entity id of a room's entity `key` on a platform; None before it is registered."""
    return er.async_get(hass).async_get_entity_id(platform, DOMAIN, unique_id(room_id, key))


def main_entity_id(hass: HomeAssistant, room_id: str) -> str | None:
    """The entity id of a room's climate entity; None before it is registered."""
    return entity_id_of(hass, Platform.CLIMATE, room_id, MAIN_KEY)
