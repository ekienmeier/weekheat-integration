"""Stores as Weekheat wrote them before 1.3, for the migration's tests."""

from typing import Any

from custom_components.weekheat.storage.codec import RoomRecord, encode_room
from custom_components.weekheat.storage.store import STORE_KEY, STORE_VERSION


def old_room(record: RoomRecord) -> dict[str, Any]:
    """A record as a store before 1.3 kept it: its first plan on Monday (other weekdays without
    a plan), its second plan for free days, no day types."""
    room: dict[str, Any] = dict(encode_room(record))
    for key in ("day_types", "holiday", "own_weekdays"):
        del room[key]
    plan_ids = [plan["id"] for plan in room["plans"]]
    return room | {"week": {"mon": plan_ids[0]}, "free_day": plan_ids[1]}


def old_storage(minor_version: int, data: dict[str, Any]) -> dict[str, Any]:
    """Home Assistant's file of an older store with this data."""
    return {
        "version": STORE_VERSION,
        "minor_version": minor_version,
        "key": STORE_KEY,
        "data": data,
    }
