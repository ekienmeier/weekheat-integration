"""A setpoint set on the room (its climate entity), and *Zurück zum Plan*.

A setpoint set on the room is a manual change for all of its thermostats: it is written, but not
recorded as applied, so it holds until the next period with another setpoint. While a window is
open or the room sensor holds the valves closed, it replaces the setpoint that comes back instead;
with the heating switched off it is refused (decisions.md, round 3, point 6). *Zurück zum Plan*
does the same with the plan's setpoint and records it as applied. Thermostats set on their own
(the knob, the vendor's app) are `control/`'s, not this module's.
"""

from dataclasses import dataclass, replace

from .control.context import RunContext, has_setpoint, make_write
from .control.memory import RoomMemory, Write
from .room import RoomConfig, RoomReadings


class HeatingOffError(Exception):
    """A setpoint was set on a room whose heating is switched off."""


@dataclass(frozen=True)
class ManualChange:
    """What a manual change writes and what the room remembers afterwards."""

    writes: tuple[Write, ...]  # what the runtime writes, in this order
    memory: RoomMemory  # what the room remembers from now on; store it before writing


def held_change(context: RunContext, setpoint_c: float) -> ManualChange:
    """A setpoint set while the room is held: it becomes the setpoint that comes back.

    Valves closed by the room sensor open at once if the room is not above the new setpoint.
    """
    memory = context.memory
    saved_c: dict[str, float | None] = dict.fromkeys(context.config.thermostats, setpoint_c)
    room_c = context.readings.room_c
    if memory.is_room_closed and (room_c is None or room_c <= setpoint_c):
        memory = replace(memory, saved_c=None, is_room_closed=False)
        return ManualChange(
            writes_of(context, setpoint_c), replace(memory, room_switched_at=context.readings.now)
        )
    return ManualChange((), replace(memory, saved_c=saved_c))


def writes_of(context: RunContext, setpoint_c: float) -> tuple[Write, ...]:
    """Writes of a setpoint to the thermostats that can be reached and do not have it yet."""
    entity_ids = (
        key for key in context.config.thermostats if not has_setpoint(context, key, setpoint_c)
    )
    writes = (make_write(context, entity_id, setpoint_c) for entity_id in entity_ids)
    return tuple(write for write in writes if write is not None)


def set_room_setpoint(
    config: RoomConfig, memory: RoomMemory, readings: RoomReadings, setpoint_c: float
) -> ManualChange:
    """A setpoint set on the room, in °C.

    Raises HeatingOffError while the room's heating is switched off.
    """
    if not readings.is_heating_on:
        raise HeatingOffError(config.name)
    context = RunContext(config, memory, readings, setpoint_c)
    if memory.is_held:
        return held_change(context, setpoint_c)
    return ManualChange(writes_of(context, setpoint_c), memory)


def back_to_plan(
    config: RoomConfig, memory: RoomMemory, readings: RoomReadings, wanted_c: float
) -> ManualChange:
    """*Zurück zum Plan*: the plan's setpoint `wanted_c` (in °C) for every thermostat, recorded as
    applied once a thermostat reports it. Nothing while the heating is switched off."""
    if not readings.is_heating_on:
        return ManualChange((), memory)
    context = RunContext(config, memory, readings, wanted_c)
    if memory.is_held:
        return held_change(context, wanted_c)
    writes = tuple(replace(write, is_planned=True) for write in writes_of(context, wanted_c))
    return ManualChange(writes, memory)
