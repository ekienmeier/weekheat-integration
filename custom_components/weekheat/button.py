"""The room's button *Zurück zum Plan* (decisions.md, round 2, point 4): ends a manual change, so
every thermostat gets the plan's setpoint now. Refused while *Zeitplan* is off; does nothing while
the heating is off (it is at Off anyway).
"""

from homeassistant.components.button import ButtonEntity
from homeassistant.const import Platform
from homeassistant.core import HomeAssistant
from homeassistant.helpers.entity_platform import AddConfigEntryEntitiesCallback

from .runtime.entities import RoomEntity, async_add_room_entities, refusal
from .runtime.entry import WeekheatConfigEntry
from .runtime.ids import BACK_KEY
from .runtime.room import RoomPausedError

# Nothing is polled and actions only start runs: no limit (Quality Scale, parallel-updates).
PARALLEL_UPDATES = 0


async def async_setup_entry(
    hass: HomeAssistant,
    entry: WeekheatConfigEntry,
    async_add_entities: AddConfigEntryEntitiesCallback,
) -> None:
    """A button *Zurück zum Plan* for each room."""
    await async_add_room_entities(hass, entry, async_add_entities, Platform.BUTTON, [BackToPlan])


class BackToPlan(RoomEntity, ButtonEntity):
    """Ends the room's manual change."""

    key = BACK_KEY  # its unique id's end and translation key
    _attr_translation_key = key  # named *Zurück zum Plan* (in German)

    async def async_press(self) -> None:
        """Back to the plan; refused while the room is paused."""
        try:
            self.room.back_to_plan()
        except RoomPausedError as error:
            raise refusal("paused") from error
