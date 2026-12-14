"""The run modes of the room sensor: *close* after the plan, and *room_sensor* while held closed.

A workaround for thermostats that ignore a linked sensor or overshoot (the Aqara W600, 2026-11-17):
when the room is the margin above the highest setpoint, the setpoints are saved and the valves are
closed (Off); once the room is back down to the highest saved setpoint, they get it back. A new
period or a setpoint set by hand (BY_HAND_FROM_C or more) replaces the saved setpoint and is let
through at once; switches the room temperature causes are spaced by ROOM_HOLD_MINUTES
(weekheat-card's design, *Room sensor*).
"""

from dataclasses import replace
from datetime import timedelta

from ..constants import ABOVE_OFF_C, FLOAT_SLACK_C, ROOM_HOLD_MINUTES
from .context import RunContext, above_off, give_back, highest, turn_down
from .held import Renewal, renew
from .memory import RoomRun, RunMode
from .windows import is_above_off


def is_hold_over(context: RunContext) -> bool:
    """Whether the room sensor may switch again: its last switch is ROOM_HOLD_MINUTES ago."""
    switched_at = context.memory.room_switched_at
    hold = timedelta(minutes=ROOM_HOLD_MINUTES)
    return switched_at is None or context.readings.now - switched_at >= hold


def is_released(context: RunContext, renewal: Renewal) -> bool:
    """Whether the valves get their setpoints back: the room is down to the highest saved one.

    A switch the room temperature causes waits for the hold time; a new period or a setpoint set
    by hand does not. Without a temperature or a saved setpoint, the room runs on the plan alone.
    """
    room_c = context.readings.room_c
    top_c = highest(renewal.saved_c.values())
    if room_c is None or top_c is None:
        return True
    was_closed = context.memory.is_room_closed
    is_pushed = renewal.by_hand or bool(renewal.applied_c)
    return room_c <= top_c and (not was_closed or is_hold_over(context) or is_pushed)


def release(context: RunContext, renewal: Renewal, applied_c: dict[str, float]) -> RoomRun:
    """Give the valves their saved setpoints back where they do not have them already."""
    was_closed = context.memory.is_room_closed
    switched_at = context.readings.now if was_closed else context.memory.room_switched_at
    memory = replace(context.memory, applied_c=applied_c, saved_c=None, is_room_closed=False)
    memory = replace(memory, room_switched_at=switched_at)
    writes = give_back(context, renewal.saved_c, unless_set=True)
    return RoomRun(RunMode.ROOM_SENSOR, writes, memory)


def run_room_sensor(context: RunContext) -> RoomRun:
    """The *room_sensor* mode: setpoints are saved (the valves held closed, or a window was just
    closed in a room with a room sensor); release them, or keep the valves at Off."""
    renewal = renew(context, takes_by_hand=context.memory.is_room_closed)
    applied_c = {**context.memory.applied_c, **renewal.applied_c}
    if is_released(context, renewal):
        return release(context, renewal, applied_c)
    memory = replace(
        context.memory, applied_c=applied_c, saved_c=renewal.saved_c, is_room_closed=True
    )
    above = [
        entity_id for entity_id in context.config.thermostats if is_above_off(context, entity_id)
    ]
    return RoomRun(RunMode.ROOM_SENSOR, turn_down(context, above), memory)


def effective(context: RunContext, entity_id: str, planned: dict[str, float]) -> float | None:
    """A thermostat's setpoint after the plan's writes; None if it is off or cannot be reached."""
    reading = context.reading(entity_id)
    if not reading.is_available or reading.is_off:
        return None
    return planned.get(entity_id, reading.setpoint_c)


def is_warm_enough(context: RunContext, top_c: float | None) -> bool:
    """Whether the room is the margin above the highest setpoint, which is above Off."""
    room_c = context.readings.room_c
    if room_c is None or top_c is None or top_c <= ABOVE_OFF_C:
        return False
    return room_c >= top_c + context.config.margin_c - FLOAT_SLACK_C


def close_if_warm(context: RunContext, planned_run: RoomRun) -> RoomRun:
    """The *close* mode after *plan*: if the room is warm enough, save the setpoints it has after
    the plan's writes (those count as applied) and close the valves instead."""
    if context.readings.room_c is None or not is_hold_over(context):
        return planned_run
    planned = {write.entity_id: write.setpoint_c for write in planned_run.writes}
    saved_c = {
        entity_id: effective(context, entity_id, planned)
        for entity_id in context.config.thermostats
    }
    if not is_warm_enough(context, highest(saved_c.values())):
        return planned_run
    applied_c = {**planned_run.memory.applied_c, **planned}
    memory = replace(planned_run.memory, applied_c=applied_c, saved_c=saved_c, is_room_closed=True)
    memory = replace(memory, room_switched_at=context.readings.now)
    return RoomRun(RunMode.CLOSE, turn_down(context, above_off(saved_c)), memory)
