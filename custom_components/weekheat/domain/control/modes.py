"""Which run mode a room's run takes, and whether it runs at all.

The first that applies wins: the heating switch off, a window open, setpoints saved, else the
plan (weekheat-card's design, *Run modes*). This module only chooses; each mode's writes are in
`plan.py`, `windows.py` and `room_sensor.py`.
"""

from ..constants import ABOVE_OFF_C
from ..room import is_window_open
from .context import RunContext
from .memory import RoomMemory, RunMode


def is_worth_running(
    memory: RoomMemory, cause_setpoint_c: float | None, *, is_setpoint: bool
) -> bool:
    """Whether a run is needed. A thermostat's setpoint change matters only while the room sensor
    holds the valves closed, and only above Off (Weekheat's own writes of Off are no change)."""
    if not is_setpoint:
        return True
    return memory.is_room_closed and (cause_setpoint_c or 0) > ABOVE_OFF_C


def run_mode(context: RunContext) -> RunMode:
    """The run mode of a run that is worth running."""
    if not context.readings.is_heating_on:
        return RunMode.OFF
    if is_window_open(context.config, context.readings):
        return RunMode.HOLD if context.memory.is_held else RunMode.OPEN
    if context.memory.is_held:
        return RunMode.RESTORE if context.readings.room_c is None else RunMode.ROOM_SENSOR
    return RunMode.PLAN
