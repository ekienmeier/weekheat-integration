"""The run modes of windows and doors: *open*, *hold* and *restore*.

A window open for the room's delay saves each thermostat's setpoint and turns it down to Off; while
it stays open, a new period replaces the saved setpoint; when every window is closed, the saved
setpoints are written back (weekheat-card's design, *Windows and doors*). A thermostat that was
off stays off; one that was unreachable is turned down when it is back. With a room sensor, the
windows closing hand the room to `room_sensor.py` instead of *restore*.
"""

from dataclasses import replace

from ..constants import ABOVE_OFF_C
from ..room import can_take
from .context import Cause, RunContext, above_off, give_back, turn_down
from .held import renew
from .memory import RoomRun, RunMode


def own_setpoint(context: RunContext, entity_id: str) -> float | None:
    """A thermostat's setpoint to give back later; None if it is off or cannot be reached."""
    reading = context.reading(entity_id)
    return reading.setpoint_c if can_take(reading) else None


def is_above_off(context: RunContext, entity_id: str) -> bool:
    """Whether a thermostat that takes setpoints has one above Off."""
    reading = context.reading(entity_id)
    return can_take(reading) and (reading.setpoint_c or 0) > ABOVE_OFF_C


def run_open(context: RunContext) -> RoomRun:
    """The *open* mode: save the setpoints and turn down.

    When the heating was just switched on with a window open, the thermostats have Off; the plan's
    setpoint is saved for them instead (and counts as applied).
    """
    thermostats = context.config.thermostats
    applied_c = dict(context.memory.applied_c)
    if context.cause.kind is Cause.SWITCH:
        planned = dict.fromkeys(thermostats, context.wanted_c)
        applied_c |= planned
        saved_c: dict[str, float | None] = dict(planned)
    else:
        saved_c = {entity_id: own_setpoint(context, entity_id) for entity_id in thermostats}
    memory = replace(context.memory, applied_c=applied_c, saved_c=saved_c)
    above = above_off(saved_c)
    return RoomRun(RunMode.OPEN, turn_down(context, above), memory)


def run_hold(context: RunContext) -> RoomRun:
    """The *hold* mode: write nothing, but let a new period replace the saved setpoints.

    A thermostat that is back, or was added to the room, is turned down now.
    """
    renewal = renew(context, takes_by_hand=False)
    applied_c = {**context.memory.applied_c, **renewal.applied_c}
    memory = replace(
        context.memory, applied_c=applied_c, saved_c=renewal.saved_c, is_room_closed=False
    )
    cause = context.cause
    back = {cause.entity_id} if cause.kind is Cause.BACK else set()
    late = [
        entity_id for entity_id in context.config.thermostats if entity_id in back | context.added
    ]
    due = [entity_id for entity_id in late if is_above_off(context, entity_id)]
    return RoomRun(RunMode.HOLD, turn_down(context, due), memory)


def run_restore(context: RunContext) -> RoomRun:
    """The *restore* mode: the windows are closed, the saved setpoints are written back."""
    writes = give_back(context, context.memory.saved_c or {}, unless_set=False)
    memory = replace(context.memory, saved_c=None, is_room_closed=False)
    return RoomRun(RunMode.RESTORE, writes, memory)
