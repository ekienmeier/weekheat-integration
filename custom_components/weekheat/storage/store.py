"""Weekheat's store: the rooms' records in `.storage/weekheat`, loaded once and saved on change.

An edit (a plan, the week, a switch, a hold starting or ending) is saved at once; a run's other
changes to a room's memory at most SAVE_DELAY_SECONDS later, so a busy room does not write the
file on every run (decisions.md, round 4, point 2). Records are the codec's dataclasses; this
module does not know what is in them.
"""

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
        await self._store.async_save(self._encoded())

    def save_later(self, room_id: str, record: RoomRecord) -> None:
        """Keep a room's record and write the store within SAVE_DELAY_SECONDS."""
        self._records[room_id] = record
        self._store.async_delay_save(self._encoded, SAVE_DELAY_SECONDS)

    async def async_remove(self, room_id: str) -> None:
        """Forget a removed room's record and write the store now (round 4, point 7)."""
        if self._records.pop(room_id, None) is not None:
            await self._store.async_save(self._encoded())

    def _encoded(self) -> StoreJson:
        """All records as the store's JSON."""
        return encode_store(self._records)
