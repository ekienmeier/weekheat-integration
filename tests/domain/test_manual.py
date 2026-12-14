"""A setpoint set on the room and *Zurück zum Plan* (domain/manual.py, round 3, point 6)."""

from dataclasses import replace

import pytest

from custom_components.weekheat.domain.control.memory import RoomMemory, Write, confirm_write
from custom_components.weekheat.domain.manual import (
    HeatingOffError,
    back_to_plan,
    set_room_setpoint,
)

from .room_sim import A, B, SimRoom
from .test_control_hold import (
    WITH_SENSOR,
    close_window,
    closed_by_the_room_sensor,
    open_window,
    room_at_eight,
)


def set_on_room(room: SimRoom, setpoint_c: float) -> list[Write]:
    """Set the room's setpoint; the writes are taken and the memory kept, as the runtime does."""
    change = set_room_setpoint(room.config, room.memory, room.readings(), setpoint_c)
    room.memory = change.memory
    for write in change.writes:
        room.set_thermostat(write.entity_id, write.setpoint_c)
    return list(change.writes)


def test_a_setpoint_on_the_room_holds_until_the_next_period() -> None:
    """22 °C at 08:00 goes to both thermostats; the plan's 21 °C at 17:00 replaces it."""
    room = room_at_eight()
    assert set_on_room(room, 22) == [Write(A, 22), Write(B, 22)]
    room.at("16:45")
    assert room.take() == []
    room.at("17:00")
    assert room.take() == [(A, 21.0), (B, 21.0)]


def test_a_thermostat_that_has_the_setpoint_is_not_written() -> None:
    """Only thermostats without the setpoint are written."""
    room = room_at_eight()
    room.set_thermostat(A, 22)
    assert set_on_room(room, 22) == [Write(B, 22)]


def test_while_a_window_is_open_the_setpoint_comes_back_later() -> None:
    """Set while the window is open: nothing written now, the new setpoint on closing."""
    room = room_at_eight()
    open_window(room)
    room.take()
    assert set_on_room(room, 22) == []
    close_window(room)
    assert room.take() == [(A, 22.0), (B, 22.0)]


def test_while_the_room_is_warm_enough_a_higher_setpoint_opens_the_valves() -> None:
    """Room 19 °C, closed at 17 °C: 18 °C is saved and the valves stay shut; 20 °C opens them."""
    room = closed_by_the_room_sensor()
    assert set_on_room(room, 18) == []
    assert room.memory.saved_c == {A: 18.0, B: 18.0}
    assert set_on_room(room, 20) == [Write(A, 20), Write(B, 20)]
    assert not room.memory.is_room_closed
    assert room.memory.room_switched_at == room.now


def test_with_the_heating_off_a_setpoint_is_refused() -> None:
    """The room's heating switch is off: setting a setpoint raises HeatingOffError."""
    room = room_at_eight()
    room.is_heating_on = False
    with pytest.raises(HeatingOffError):
        set_on_room(room, 22)


def test_back_to_plan_writes_the_plans_setpoint_and_records_it() -> None:
    """After 23 °C by hand, *Zurück zum Plan* writes 17 °C to that thermostat, as planned."""
    room = room_at_eight()
    room.set_thermostat(A, 23)
    change = back_to_plan(room.config, RoomMemory(applied_c={B: 17.0}), room.readings(), 17.0)
    assert change.writes == (Write(A, 17.0, is_planned=True),)
    assert confirm_write(change.memory, change.writes[0]).applied_c == {A: 17.0, B: 17.0}


def test_back_to_plan_while_held_saves_the_plans_setpoint() -> None:
    """With the window open, the plan's setpoint becomes the one that comes back."""
    room = room_at_eight()
    room.set_thermostat(A, 23)
    open_window(room)
    change = back_to_plan(room.config, room.memory, room.readings(), 17.0)
    assert (change.writes, change.memory.saved_c) == ((), {A: 17.0, B: 17.0})


def test_back_to_plan_does_nothing_while_the_heating_is_off() -> None:
    """Switched off, the room stays at Off."""
    room = room_at_eight(WITH_SENSOR)
    readings = replace(room.readings(), is_heating_on=False)
    change = back_to_plan(room.config, room.memory, readings, 17.0)
    assert (change.writes, change.memory) == ((), room.memory)
