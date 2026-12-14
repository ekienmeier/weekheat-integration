"""The run modes that follow the plan: *plan* writes the plan's setpoint where it changed, *off*
holds the room at Off while its heating switch is off.

Both write a thermostat only when the wanted setpoint differs from the one last applied to it, so
a manual change holds until the next period with another setpoint (weekheat-card's *Core rule*).
The room sensor's *close*, which can follow *plan*, is in `room_sensor.py`.
"""

from dataclasses import replace

from ..constants import OFF_C
from .context import Cause, RunContext
from .memory import RoomRun, RunMode, Write


def planned_writes(context: RunContext, wanted_c: float, *, may_be_late: bool) -> tuple[Write, ...]:
    """Writes of a wanted setpoint to the thermostats it is new for and that can be reached.

    With `may_be_late`, a write after Home Assistant started is late if the thermostat had a
    setpoint applied before: the period began while Home Assistant was not running.
    """
    is_start = may_be_late and context.cause.kind is Cause.START
    writes: list[Write] = []
    for entity_id in context.config.thermostats:
        reading = context.reading(entity_id)
        if reading.is_available and context.is_new(entity_id, wanted_c):
            is_late = is_start and entity_id in context.memory.applied_c
            writes.append(
                Write(entity_id, wanted_c, reading.is_off, is_planned=True, is_late=is_late)
            )
    return tuple(writes)


def run_plan(context: RunContext) -> RoomRun:
    """The *plan* mode: the plan's setpoint where it changed."""
    writes = planned_writes(context, context.wanted_c, may_be_late=True)
    return RoomRun(RunMode.PLAN, writes, context.memory)


def run_off(context: RunContext) -> RoomRun:
    """The *off* mode: an open window or closed valves are forgotten, Off is written like a plan's
    setpoint (once, so the thermostats can still be set by hand)."""
    memory = replace(context.memory, saved_c=None, is_room_closed=False)
    writes = planned_writes(replace(context, memory=memory), OFF_C, may_be_late=False)
    return RoomRun(RunMode.OFF, writes, memory)
