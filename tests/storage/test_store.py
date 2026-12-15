"""Weekheat's store in Home Assistant's storage (storage/store.py)."""

from datetime import timedelta
from typing import Any

import pytest
from homeassistant.core import HomeAssistant
from homeassistant.util import dt as dt_util
from pytest_homeassistant_custom_component.common import async_fire_time_changed

from custom_components.weekheat.storage.codec import RoomRecord, encode_store
from custom_components.weekheat.storage.store import SAVE_DELAY_SECONDS, STORE_KEY, WeekheatStore

from ..domain.homes import WEEK
from .old_store import old_room, old_storage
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
    assert hass_storage[STORE_KEY]["data"] == encode_store({"room": HELD}, ["room"], None)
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
    assert hass_storage[STORE_KEY]["data"] == encode_store({"room": HELD}, ["room"], None)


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


async def test_rooms_keep_the_order_they_are_given(
    hass: HomeAssistant, hass_storage: dict[str, Any]
) -> None:
    """Round 8, point 1: an order naming every room once is kept, a new room comes last; an
    order that misses a room is refused."""
    store = WeekheatStore(hass)
    await store.async_load()
    for room_id in ("a", "b"):
        await store.async_save_now(room_id, HELD)
    await store.async_set_order(["b", "a"])
    await store.async_save_now("c", HELD)
    assert store.room_ids() == ["b", "a", "c"]
    assert hass_storage[STORE_KEY]["data"]["order"] == ["b", "a", "c"]
    with pytest.raises(ValueError, match="b"):
        await store.async_set_order(["b"])


async def test_adopting_renames_the_order(hass: HomeAssistant) -> None:
    """A record stored under a unique id keeps its place under its sub-entry id; a removed room
    leaves the order."""
    store = WeekheatStore(hass)
    await store.async_load()
    for room_id in ("ulid-new", "gone", "old"):
        await store.async_save_now(room_id, HELD)
    await store.async_set_order(["ulid-new", "gone", "old"])
    await store.async_adopt({"sub-new": "ulid-new", "old": None})
    assert store.room_ids() == ["sub-new", "old"]


async def test_a_store_of_version_1_1_is_read(
    hass: HomeAssistant, hass_storage: dict[str, Any]
) -> None:
    """The file before the order existed: its rooms in their stored order."""
    hass_storage[STORE_KEY] = old_storage(1, {"rooms": {"b": old_room(HELD), "a": old_room(HELD)}})
    store = WeekheatStore(hass)
    await store.async_load()
    assert (store.room_ids(), store.week() is not None) == (["b", "a"], True)


async def test_the_week_is_made_once_and_survives_a_restart(hass: HomeAssistant) -> None:
    """The first start makes the home's week; later starts read it back; removing the file
    forgets it."""
    store = WeekheatStore(hass)
    await store.async_load()
    assert store.week() is None
    assert await store.async_ensure_week(lambda: WEEK) == WEEK
    again = WeekheatStore(hass)
    await again.async_load()
    assert await again.async_ensure_week(lambda: pytest.fail("made twice")) == WEEK
    await again.async_remove_file()
    assert again.week() is None
