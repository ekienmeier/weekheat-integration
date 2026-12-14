"""One run of a room: the entry point of `control/`.

`decide_run` takes what the room remembers and what its devices report, completes the saved
setpoints for thermostats added or removed while the room was held (decisions.md, round 3,
point 4), picks the run mode and returns its writes and the memory to store. The runtime calls it
on every cause (a period, a timer, a window, the room sensor, the heating switch, a thermostat back
or set, Home Assistant's start), writes, and calls `memory.confirm_write` for each setpoint a
thermostat reports back.
"""

from collections.abc import Callable
from dataclasses import replace

from ..room import RoomConfig, RoomReadings
from .context import Cause, RunCause, RunContext
from .memory import RoomMemory, RoomRun, RunMode
from .modes import is_worth_running, run_mode
from .plan import run_off, run_plan
from .room_sensor import close_if_warm, run_room_sensor
from .windows import run_hold, run_open, run_restore

# What each run mode does, except PLAN, which the room sensor may follow with CLOSE.
RUNS: dict[RunMode, Callable[[RunContext], RoomRun]] = {
    RunMode.OFF: run_off,
    RunMode.OPEN: run_open,
    RunMode.HOLD: run_hold,
    RunMode.ROOM_SENSOR: run_room_sensor,
    RunMode.RESTORE: run_restore,
}


def fitted_memory(config: RoomConfig, memory: RoomMemory, wanted_c: float) -> RoomMemory:
    """The memory for the room's thermostats as they are now: removed ones are forgotten, added
    ones of a held room get the plan's setpoint to be given back."""
    thermostats = config.thermostats
    applied_c = {key: value for key, value in memory.applied_c.items() if key in thermostats}
    if memory.saved_c is None:
        return replace(memory, applied_c=applied_c)
    saved_c = {key: memory.saved_c.get(key, wanted_c) for key in thermostats}
    return replace(memory, applied_c=applied_c, saved_c=saved_c)


def decide_run(
    config: RoomConfig, memory: RoomMemory, readings: RoomReadings, wanted_c: float, cause: RunCause
) -> RoomRun:
    """What a room writes now, and what it remembers afterwards.

    `wanted_c` is the setpoint its plan wants now (see `schedule.wanted_setpoint`), in °C.
    """
    is_setpoint = cause.kind is Cause.SETPOINT
    if not is_worth_running(memory, cause.setpoint_c, is_setpoint=is_setpoint):
        return RoomRun(RunMode.SKIP, (), memory)
    added = frozenset(config.thermostats) - set(memory.saved_c or config.thermostats)
    fitted = fitted_memory(config, memory, wanted_c)
    context = RunContext(config, fitted, readings, wanted_c, cause, added)
    mode = run_mode(context)
    if mode is RunMode.PLAN:
        return close_if_warm(context, run_plan(context))
    return RUNS[mode](context)
