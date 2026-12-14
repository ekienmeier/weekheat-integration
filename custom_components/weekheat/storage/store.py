"""Weekheat's store: the rooms' records in `.storage/weekheat`, loaded once and saved on change.

An edit (a plan, the week, a switch, a hold starting or ending) is saved at once; a run's other
changes to a room's memory at most SAVE_DELAY_SECONDS later, so a busy room does not write the
file on every run (decisions.md, round 4, point 2). Records are the codec's dataclasses; this
module does not know what is in them.
"""

from collections.abc import Mapping

from homeassistant.core import HomeAssistant
from homeassistant.helpers.storage import Store

from ..const import DOMAIN
from .codec import RoomRecord, StoreJson, decode_store, encode_store

STORE_VERSION = 1  # the store's major version; a change of its shape needs a migration (H9)
STORE_KEY = DOMAIN  # the file in Home Assistant's `.storage/`
SAVE_DELAY_SECONDS = 10  # the longest a run's change to a memory waits before it is saved


class WeekheatStore:
    """The rooms' records, kept in memory and saved to Home Assistant's storage."""

    def __init__(self, hass: HomeAssistant) -> None:
        """A store for `hass`; nothing is read until `async_load`."""
        # Home Assistant's file of the store, written atomically.
        self._store: Store[StoreJson] = Store(hass, STORE_VERSION, STORE_KEY, atomic_writes=True)
        self._records: dict[str, RoomRecord] = {}  # the records, by the room's sub-entry id
        self._is_pending = False  # a delayed save has not been written yet

    async def async_load(self) -> None:
        """Read the records; an empty store when there is no file yet."""
        stored = await self._store.async_load()
        self._records = decode_store(stored) if stored is not None else {}

    def record(self, room_id: str) -> RoomRecord | None:
        """A room's record; None if the store has none for it."""
        return self._records.get(room_id)

    def room_ids(self) -> list[str]:
        """The rooms the store has records for."""
        return list(self._records)

    async def async_save_now(self, room_id: str, record: RoomRecord) -> None:
        """Keep a room's record and write the store now."""
        self._records[room_id] = record
        await self.async_flush()

    def save_later(self, room_id: str, record: RoomRecord) -> None:
        """Keep a room's record and write the store within SAVE_DELAY_SECONDS."""
        self._records[room_id] = record
        self._is_pending = True
        self._store.async_delay_save(self._encoded, SAVE_DELAY_SECONDS)

    async def async_remove(self, room_id: str) -> None:
        """Forget a removed room's record and write the store now (round 4, point 7)."""
        if self._records.pop(room_id, None) is not None:
            await self.async_flush()

    async def async_flush(self) -> None:
        """Write the store now (this replaces a delayed save that is pending)."""
        self._is_pending = False
        await self._store.async_save(self._encoded())

    async def async_flush_pending(self) -> None:
        """Write a delayed save now, if one is pending: before Weekheat unloads, so a reload
        reads every change and no late write of the old store overwrites the new one."""
        if self._is_pending:
            await self.async_flush()

    async def async_adopt(self, room_ids: Mapping[str, str | None]) -> None:
        """Key each room's record by its sub-entry id, and drop records of removed rooms.

        `room_ids` are the rooms' sub-entry ids with their unique ids: a flow stores a new room's
        record under the unique id, since the sub-entry id is made only afterwards. Writes the
        store if anything changed (round 4, point 7).
        """
        kept = {
            room_id: record
            for room_id, unique_id in room_ids.items()
            if (record := self._records.get(room_id) or self._records.get(unique_id or ""))
            is not None
        }
        if kept != self._records:
            self._records = kept
            await self.async_flush()

    async def async_remove_file(self) -> None:
        """Delete the store's file: Weekheat itself was removed."""
        self._records = {}
        await self._store.async_remove()

    def _encoded(self) -> StoreJson:
        """All records as the store's JSON."""
        return encode_store(self._records)
