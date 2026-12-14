"""Weekheat's store in Home Assistant's storage (storage/store.py)."""

from datetime import timedelta
from typing import Any

from homeassistant.core import HomeAssistant
from homeassistant.util import dt as dt_util
from pytest_homeassistant_custom_component.common import async_fire_time_changed

from custom_components.weekheat.storage.codec import RoomRecord, encode_store
from custom_components.weekheat.storage.store import SAVE_DELAY_SECONDS, STORE_KEY, WeekheatStore

from .test_codec import HELD


async def test_a_new_store_is_empty(hass: HomeAssistant) -> None:
    """Without a file there are no records."""
    store = WeekheatStore(hass)
    await store.async_load()
    assert (store.room_ids(), store.record("x")) == ([], None)


async def test_records_survive_a_restart(hass: HomeAssistant, hass_storage: dict[str, Any]) -> None:
    """A record saved now is in the file, and a new store reads it back."""
    store = WeekheatStore(hass)
    await store.async_load()
    await store.async_save_now("room", HELD)
    assert hass_storage[STORE_KEY]["data"] == encode_store({"room": HELD})
    again = WeekheatStore(hass)
    await again.async_load()
    assert again.record("room") == HELD


async def test_a_runs_change_is_saved_a_little_later(
    hass: HomeAssistant, hass_storage: dict[str, Any]
) -> None:
    """save_later keeps the record at once and writes it within SAVE_DELAY_SECONDS."""
    store = WeekheatStore(hass)
    await store.async_load()
    store.save_later("room", HELD)
    assert store.record("room") == HELD
    assert STORE_KEY not in hass_storage
    async_fire_time_changed(hass, dt_util.utcnow() + timedelta(seconds=SAVE_DELAY_SECONDS + 1))
    await hass.async_block_till_done()
    assert hass_storage[STORE_KEY]["data"] == encode_store({"room": HELD})


async def test_a_removed_room_is_gone_from_the_file(
    hass: HomeAssistant, hass_storage: dict[str, Any]
) -> None:
    """Round 4, point 7: removing a room removes its record; an unknown room changes nothing."""
    store = WeekheatStore(hass)
    await store.async_load()
    await store.async_save_now("room", HELD)
    await store.async_save_now("other", RoomRecord(HELD.plans))
    await store.async_remove("room")
    await store.async_remove("never")
    assert list(hass_storage[STORE_KEY]["data"]["rooms"]) == ["other"]
