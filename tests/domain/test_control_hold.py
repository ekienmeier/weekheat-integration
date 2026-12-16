"""A room's holds (domain/control/): the scenarios of weekheat-card's
tests/blueprints/test_room_hold.py: windows, the room sensor, the heating switch, changed
thermostats.

See room_sim.py for the room: Monday 2026-11-16, two thermostats, the starter plans (Werktag
07:00–17:00 17 °C, 17:00 21 °C).
"""

from dataclasses import replace

import pytest

from custom_components.weekheat.domain.constants import OFF_C
from custom_components.weekheat.domain.control.context import Cause, RunCause
from custom_components.weekheat.domain.control.memory import RunMode
from custom_components.weekheat.domain.room import RoomConfig

from .room_sim import SENSOR, WINDOW, A, B, C, SimRoom

WITH_WINDOW = RoomConfig("Bad", (A, B), windows=(WINDOW,), window_delay_seconds=30)  # the room
# The room with a room sensor and a margin of 0.5 °C.
WITH_SENSOR = RoomConfig("Bad", (A, B), windows=(WINDOW,), room_sensor=SENSOR, margin_c=0.5)


def room_at_eight(config: RoomConfig = WITH_WINDOW) -> SimRoom:
    """A room at 08:00 (17 °C), its first writes forgotten."""
    room = SimRoom(config=config)
    room.at("08:00")
    room.take()
    return room


def open_window(room: SimRoom, seconds: int = 35) -> None:
    """Open the window, and let `seconds` pass (running at the opening and at the end)."""
    room.open_since[WINDOW] = room.now
    room.run()
    room.wait(seconds)


def close_window(room: SimRoom) -> None:
    """Close the window; the room runs."""
    del room.open_since[WINDOW]
    room.run()


def test_a_window_turns_down_and_closing_gives_the_setpoints_back() -> None:
    """Open for the delay: 5 °C, setpoints saved; closed: a setpoint set by hand comes back."""
    room = room_at_eight()
    room.set_thermostat(A, 20)
    room.open_since[WINDOW] = room.now
    room.wait(10)
    assert room.take() == []
    room.wait(19)  # 29 s: within the second a window event may come early
    assert room.take() == [(A, OFF_C), (B, OFF_C)]
    assert room.memory.saved_c == {A: 20.0, B: 17.0}
    close_window(room)
    assert room.take() == [(A, 20.0), (B, 17.0)]
    assert room.memory.saved_c is None


def test_a_short_opening_does_nothing() -> None:
    """A window open for less than the delay changes nothing."""
    room = room_at_eight()
    open_window(room, seconds=10)
    close_window(room)
    room.wait(60)
    assert room.take() == []
    assert room.memory.saved_c is None


def test_a_new_period_while_open_is_given_on_closing() -> None:
    """A period that starts while the window is open writes nothing; closing gives its value."""
    room = SimRoom(config=WITH_WINDOW)
    room.at("16:59")
    open_window(room, seconds=31)
    room.take()
    assert room.at("17:00").mode is RunMode.HOLD
    assert room.take() == []
    assert room.memory.saved_c == {A: 21.0, B: 21.0}
    close_window(room)
    assert room.take() == [(A, 21.0), (B, 21.0)]


def test_an_off_or_unreachable_thermostat_is_not_turned_up_on_closing() -> None:
    """One that was off stays off; one that was unreachable is turned down once it is back."""
    room = room_at_eight()
    room.unavailable(B)
    open_window(room)
    assert room.take() == [(A, OFF_C)]
    room.set_thermostat(B, 17)
    room.run(RunCause(Cause.BACK, B))
    assert room.take() == [(B, OFF_C)]
    close_window(room)
    assert room.take() == [(A, 17.0)]


def closed_by_the_room_sensor() -> SimRoom:
    """A room at 19 °C with a room sensor; at 07:00 (17 °C) it closes the valves."""
    room = SimRoom(config=WITH_SENSOR, room_c=19.0)
    room.at("06:30")
    assert room.setpoints() == [21.0, 21.0]
    room.take()
    assert room.at("07:00").mode is RunMode.CLOSE
    return room


def test_the_room_sensor_closes_the_valves_and_releases_them() -> None:
    """Room 19 °C at the 17 °C period: closed; cooled to the setpoint: released after the hold."""
    room = closed_by_the_room_sensor()
    assert room.take() == [(A, OFF_C), (B, OFF_C)]
    assert room.memory.saved_c == {A: 17.0, B: 17.0}
    assert room.memory.is_room_closed
    room.room_c = 16.8
    room.at("07:05")
    assert room.take() == []
    room.room_c = 16.7
    room.at("07:11")
    assert room.take() == [(A, 17.0), (B, 17.0)]
    assert not room.memory.is_room_closed


def test_a_setpoint_set_by_hand_while_closed_is_kept() -> None:
    """20 °C by hand while closed (room 19 °C): released at once; 6 °C is a nudge and undone."""
    room = closed_by_the_room_sensor()
    room.take()
    room.by_hand(A, 6)
    assert room.take() == [(A, OFF_C)]
    assert room.memory.saved_c == {A: 17.0, B: 17.0}
    room.by_hand(A, 20)
    assert room.take() == [(B, 17.0)]  # A has its 20 °C already
    assert room.memory.saved_c is None


def test_a_setpoint_by_hand_below_the_room_keeps_the_valves_closed() -> None:
    """18 °C by hand while the room has 19 °C: saved, and 5 °C written again."""
    room = closed_by_the_room_sensor()
    room.take()
    room.by_hand(A, 18)
    assert room.take() == [(A, OFF_C)]
    assert room.memory.saved_c == {A: 18.0, B: 17.0}


def test_setpoint_changes_matter_only_while_closed() -> None:
    """Weekheat's own Off and a change outside a hold start no run."""
    room = closed_by_the_room_sensor()
    assert room.by_hand(A, OFF_C).mode is RunMode.SKIP
    assert room_at_eight().by_hand(A, 22).mode is RunMode.SKIP


def test_a_window_closing_hands_the_room_to_the_room_sensor() -> None:
    """With a room sensor, closing the window keeps the valves closed while the room is warm."""
    room = room_at_eight(WITH_SENSOR)
    room.room_c = 18.0
    open_window(room)
    room.take()
    close_window(room)
    assert room.last_run is not None
    assert room.last_run.mode is RunMode.ROOM_SENSOR
    assert room.take() == []
    assert room.memory.is_room_closed
    room.room_c = 16.5
    room.at("08:11")  # the room sensor closed the valves at 08:00, before the window counted
    assert room.take() == [(A, 17.0), (B, 17.0)]


def test_without_a_room_temperature_the_saved_setpoints_come_back() -> None:
    """The room sensor stops reporting a number while closed: the room runs on the plan alone."""
    room = closed_by_the_room_sensor()
    room.take()
    room.room_c = None
    assert room.run().mode is RunMode.RESTORE
    assert room.take() == [(A, 17.0), (B, 17.0)]


def test_the_heating_switch_ignores_windows() -> None:
    """Switched off: 5 °C, a window changes nothing; switched on with it open: the plan is saved."""
    room = room_at_eight()
    room.is_heating_on = False
    room.run(RunCause(Cause.SWITCH))
    room.take()
    open_window(room)
    assert room.take() == []
    assert room.memory.saved_c is None
    room.is_heating_on = True
    assert room.run(RunCause(Cause.SWITCH)).mode is RunMode.OPEN
    assert room.memory.saved_c == {A: 17.0, B: 17.0}
    room.take()
    close_window(room)
    assert room.take() == [(A, 17.0), (B, 17.0)]


# How the thermostats change while the window is open, and the setpoints they end with.
CHANGED = {
    "moved": ((B, A), [23.0, 20.0]),
    "replaced": ((A, C), [20.0, 17.0]),
    "removed": ((A,), [20.0]),
}


@pytest.mark.parametrize(("thermostats", "given_back"), CHANGED.values(), ids=CHANGED.keys())
def test_thermostats_changed_while_held_get_their_own_setpoints(
    thermostats: tuple[str, ...], given_back: list[float]
) -> None:
    """Saved by thermostat (round 3, point 4): each gets its own back, an added one the plan's."""
    room = room_at_eight()
    room.set_thermostat(C, 19)
    room.set_thermostat(A, 20)
    room.set_thermostat(B, 23)
    open_window(room)
    room.config = replace(WITH_WINDOW, thermostats=thermostats)
    room.take()
    room.run()
    assert room.take() == ([(C, OFF_C)] if C in thermostats else [])
    close_window(room)
    assert room.setpoints() == given_back


def test_an_unreachable_thermostat_gets_nothing_back() -> None:
    """Closing the window while a thermostat cannot be reached writes only to the others."""
    room = room_at_eight()
    open_window(room)
    room.take()
    room.unavailable(B)
    close_window(room)
    assert room.take() == [(A, 17.0)]


def test_thermostats_that_were_off_leave_the_room_sensor_nothing_to_hold() -> None:
    """Both off when the window opened: closing it gives nothing back, whatever the room has."""
    room = room_at_eight(WITH_SENSOR)
    for entity_id in (A, B):
        room.thermostats[entity_id] = replace(room.reading(entity_id), is_off=True)
    open_window(room)
    room.room_c = 25.0
    close_window(room)
    assert room.memory.saved_c is None
    assert room.take() == []


def test_the_room_sensor_closes_only_valves_it_can_reach() -> None:
    """An unreachable thermostat is saved without a setpoint and not turned down."""
    room = SimRoom(config=WITH_SENSOR, room_c=19.0)
    room.at("06:30")
    room.unavailable(B)
    room.take()
    room.at("07:00")
    assert room.take() == [(A, OFF_C)]
    assert room.memory.saved_c == {A: 17.0, B: None}


def test_off_is_never_warm_enough() -> None:
    """During an Off period the room sensor has nothing to close."""
    room = SimRoom(config=WITH_SENSOR, room_c=25.0)
    assert room.at("23:00").mode is RunMode.PLAN
    assert not room.memory.is_room_closed
