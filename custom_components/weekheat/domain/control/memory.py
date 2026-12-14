"""What a room's run remembers, what it writes, and what one run gives the runtime.

`RoomMemory` is what weekheat-card kept in a room's state helper: per thermostat the wanted
setpoint last applied, and while a window is open or the room sensor holds the valves closed the
setpoints to give back. Those are kept by thermostat, so the helper's fingerprint `_th` is gone
(decisions.md, round 3, point 4). This module only holds data and records a confirmed write; the
decisions are in the other modules of `control/`.
"""

from collections.abc import Mapping
from dataclasses import dataclass, field, replace
from datetime import datetime
from enum import StrEnum


@dataclass(frozen=True)
class RoomMemory:
    """What a room remembers between runs (stored with the room)."""

    # The wanted setpoint last applied, by thermostat, in °C: a thermostat is written only when the
    # wanted setpoint differs from it (weekheat-card's *Core rule*).
    applied_c: Mapping[str, float] = field(default_factory=dict)
    # While the room is held (a window open, or the valves closed by the room sensor): the
    # setpoint to give back, by thermostat, in °C; None for one that was off or unreachable. None
    # when the room is not held.
    saved_c: Mapping[str, float | None] | None = None
    is_room_closed: bool = False  # the room sensor holds the valves closed (with saved_c)
    room_switched_at: datetime | None = None  # the room sensor's last switch; None: never

    @property
    def is_held(self) -> bool:
        """Whether the room is held: a window or the room sensor keeps its valves at Off."""
        return self.saved_c is not None


class RunMode(StrEnum):
    """What a run did (weekheat-card's design, *Run modes*)."""

    SKIP = "skip"  # nothing: a setpoint changed while the room sensor did not hold the room
    OFF = "off"  # the heating switch is off: Off, written like a plan's setpoint
    OPEN = "open"  # a window opened: the setpoints are saved, Off is written
    HOLD = "hold"  # a window is still open: a new period replaces the saved setpoint
    ROOM_SENSOR = "room_sensor"  # held closed by the room sensor: kept, or released
    RESTORE = "restore"  # the windows closed: the saved setpoints are written back
    PLAN = "plan"  # the plan's setpoint is written where it changed
    CLOSE = "close"  # after the plan: the room is warm enough, the valves are closed


@dataclass(frozen=True)
class Write:
    """One setpoint to write to one thermostat."""

    entity_id: str  # the thermostat
    setpoint_c: float  # the setpoint, in °C
    # The thermostat is off: switch it to heat first, since HomeKit Controller ignores the HVAC
    # mode sent with a setpoint (weekheat-card's room blueprint, 2026-11).
    needs_heat_mode: bool = False
    # A setpoint of the plan (or of the heating switch's Off): once the thermostat reports it,
    # `confirm_write` records it as applied, so a failed write is tried again on the next run.
    is_planned: bool = False
    # Home Assistant was not running when the period began (round 3, point 8).
    is_late: bool = False


@dataclass(frozen=True)
class RoomRun:
    """What one run decided."""

    mode: RunMode  # what it did
    writes: tuple[Write, ...]  # what the runtime writes, in this order
    # What the room remembers from now on; store it before writing. Planned writes are added by
    # `confirm_write` once their thermostat reports them.
    memory: RoomMemory


def confirm_write(memory: RoomMemory, write: Write) -> RoomMemory:
    """The memory after a thermostat reported a written setpoint."""
    if not write.is_planned:
        return memory
    return replace(memory, applied_c={**memory.applied_c, write.entity_id: write.setpoint_c})
