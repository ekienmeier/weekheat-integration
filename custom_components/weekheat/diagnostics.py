"""*Download diagnostics* (decisions.md, round 2, point 10): on the integration, its options, the
decided days and every room; on a room's device, that room; on the home device, the days.

A room shows its configuration, its stored record (plans, week, memory, switches), what it shows
now and its last run, for finding faults. Nothing in them is secret: entity ids, plans and
temperatures.
"""

from dataclasses import asdict
from typing import Any

from homeassistant.core import HomeAssistant
from homeassistant.helpers.device_registry import DeviceEntry
from homeassistant.util import dt as dt_util

from .const import DOMAIN
from .runtime.entry import WeekheatConfigEntry, WeekheatRuntime
from .runtime.room import RoomRunner
from .storage.codec import encode_room as encode_record
from .storage.settings import encode_room


def room_diagnostics(room: RoomRunner) -> dict[str, Any]:
    """What a room is set up as, remembers, shows and did last."""
    record = room.record()
    status = room.status()
    return {
        "config": encode_room(room.config),
        "record": encode_record(record) if record else None,
        "status": asdict(status) if status else None,
        "last_run": asdict(room.last_run) if room.last_run else None,
        "card_automation": room.card_automation,
    }


def days_diagnostics(runtime: WeekheatRuntime) -> list[dict[str, Any]]:
    """The decided days from today on."""
    return [asdict(day) for day in runtime.keeper.days_from(dt_util.now().date())]


async def async_get_config_entry_diagnostics(
    hass: HomeAssistant,  # noqa: ARG001 - Home Assistant's signature
    entry: WeekheatConfigEntry,
) -> dict[str, Any]:
    """Weekheat's options, days and rooms."""
    runtime = entry.runtime_data
    return {
        "options": dict(entry.options),
        "days": days_diagnostics(runtime),
        "rooms": {room_id: room_diagnostics(room) for room_id, room in runtime.rooms.items()},
    }


async def async_get_device_diagnostics(
    hass: HomeAssistant,  # noqa: ARG001 - Home Assistant's signature
    entry: WeekheatConfigEntry,
    device: DeviceEntry,
) -> dict[str, Any]:
    """A room's device: the room; the home device: the days."""
    runtime = entry.runtime_data
    for domain, key in device.identifiers:
        if domain == DOMAIN and key in runtime.rooms:
            return room_diagnostics(runtime.rooms[key])
    return {"days": days_diagnostics(runtime)}
