"""The import of weekheat-card's rooms and settings, shared by the setup and *Configure*.

Each ticked room automation becomes a room sub-entry whose unique id is the automation's entity id,
so a room is never imported twice and its automation is known when *Zeitplan* takes it over (round
5, point 5). Its record (plans, memory, paused) is stored under that unique id; the runtime moves
it to the sub-entry's id when it starts (`WeekheatStore.async_adopt`).
"""

import logging
from collections.abc import Iterable, Sequence
from dataclasses import dataclass
from types import MappingProxyType
from typing import Any

from homeassistant.config_entries import ConfigEntry, ConfigSubentry, ConfigSubentryData
from homeassistant.core import HomeAssistant
from homeassistant.util.ulid import ulid_now

from ..const import SUBENTRY_ROOM
from ..runtime.card_reader import (
    CardAutomation,
    async_card_room,
    card_automations,
    day_script_inputs,
)
from ..storage.card_import import (
    CardImportError,
    as_list,
    import_day_options,
    import_exercise,
    import_room,
)
from ..storage.codec import RoomRecord
from ..storage.settings import THERMOSTATS, encode_day_options, encode_exercise, encode_room
from ..storage.store import WeekheatStore

_LOGGER = logging.getLogger(__name__)  # Weekheat's log


@dataclass(frozen=True)
class PreparedRoom:
    """A card room, ready to become a sub-entry with its record."""

    subentry: ConfigSubentryData  # the sub-entry to create
    record: RoomRecord  # its record, stored under the sub-entry's unique id

    def as_subentry(self) -> ConfigSubentry:
        """The sub-entry, for adding it to an entry that exists."""
        subentry = self.subentry
        return ConfigSubentry(
            data=MappingProxyType(dict(subentry["data"])),
            subentry_type=subentry["subentry_type"],
            title=subentry["title"],
            unique_id=subentry["unique_id"],
        )

    @property
    def key(self) -> str:
        """The key of its record until the runtime adopts it: the automation's entity id."""
        return str(self.subentry["unique_id"])


def left_to_import(hass: HomeAssistant, entry: ConfigEntry | None) -> list[CardAutomation]:
    """The card's room automations that are not a Weekheat room yet."""
    imported = {room.unique_id for room in entry.subentries.values()} if entry else set()
    return [
        automation for automation in card_automations(hass) if automation.entity_id not in imported
    ]


def chosen(
    automations: Iterable[CardAutomation], entity_ids: Sequence[str]
) -> list[CardAutomation]:
    """The automations ticked in the import form."""
    return [automation for automation in automations if automation.entity_id in entity_ids]


async def async_prepare_one(hass: HomeAssistant, automation: CardAutomation) -> PreparedRoom | None:
    """One card room as a sub-entry with its record; None (and a warning) if it cannot be
    imported (it has no plan)."""
    try:
        imported = import_room(await async_card_room(hass, automation), ulid_now)
    except CardImportError as error:
        _LOGGER.warning("Weekheat cannot import %s: %s", automation.entity_id, error)
        return None
    subentry = ConfigSubentryData(
        data=encode_room(imported.config),
        subentry_type=SUBENTRY_ROOM,
        title=imported.config.name,
        unique_id=automation.entity_id,
    )
    return PreparedRoom(subentry, imported.record)


async def async_prepare(
    hass: HomeAssistant, automations: Iterable[CardAutomation]
) -> list[PreparedRoom]:
    """The ticked card rooms that can be imported, as sub-entries with records."""
    prepared = [await async_prepare_one(hass, automation) for automation in automations]
    return [room for room in prepared if room is not None]


def card_options(hass: HomeAssistant, automations: Sequence[CardAutomation]) -> dict[str, Any]:
    """The card's day settings (from its day script) and valve exercise (from a room automation)
    as Weekheat's options; what the card does not have is left out."""
    options: dict[str, Any] = {}
    day_inputs = day_script_inputs(hass)
    if day_inputs is not None:
        options |= encode_day_options(import_day_options(day_inputs))
    if automations:
        options |= encode_exercise(import_exercise(automations[0].inputs))
    return options


async def async_store(store: WeekheatStore, prepared: Iterable[PreparedRoom]) -> None:
    """Store the prepared rooms' records under their keys."""
    for room in prepared:
        await store.async_save_now(room.key, room.record)


def card_runs(hass: HomeAssistant, thermostats: Iterable[str]) -> CardAutomation | None:
    """The card automation that is on and runs one of these thermostats; None if none does."""
    wanted = set(thermostats)
    return next(
        (
            automation
            for automation in card_automations(hass)
            if automation.is_on and wanted & set(as_list(automation.inputs.get(THERMOSTATS)))
        ),
        None,
    )


def thermostats_in_rooms(entry: ConfigEntry, but: str | None = None) -> list[str]:
    """The thermostats of every Weekheat room, except the room with sub-entry id `but`."""
    rooms = (room for key, room in entry.subentries.items() if key != but)
    return [entity_id for room in rooms for entity_id in room.data.get(THERMOSTATS, ())]
