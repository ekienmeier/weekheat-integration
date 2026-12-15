"""What a room shows (domain/status.py): its status in the order of round 3, point 5."""

from dataclasses import replace

import pytest

from custom_components.weekheat.domain.constants import OFF_C
from custom_components.weekheat.domain.room import ThermostatReading
from custom_components.weekheat.domain.status import (
    Activity,
    RoomState,
    RoomStatus,
    StatusInput,
    ThermostatStatus,
    is_heating,
    room_status,
    thermostat_statuses,
)

from .room_sim import A, B, SimRoom
from .test_control_hold import closed_by_the_room_sensor, open_window, room_at_eight


def status(
    room: SimRoom, activity: Activity = Activity.RUNNING, wanted_c: float = 17.0
) -> RoomStatus:
    """The status of a simulated room, its plan wanting `wanted_c`."""
    return room_status(StatusInput(room.config, room.memory, room.readings(), wanted_c, activity))


def test_a_room_as_planned() -> None:
    """08:00, both at 17 °C: as planned, 17 °C shown."""
    shown = status(room_at_eight())
    assert shown == RoomStatus(
        RoomState.PLAN, 17.0, None, is_heating=False, is_manual=False, unreachable=0
    )


def test_a_setpoint_by_hand_is_manual_and_shown_as_the_average() -> None:
    """One thermostat at 21 °C: manual, 19 °C shown."""
    room = room_at_eight()
    room.set_thermostat(A, 21)
    shown = status(room)
    assert (shown.state, shown.is_manual, shown.setpoint_c) == (RoomState.MANUAL, True, 19.0)


def test_an_off_thermostat_counts_as_manual() -> None:
    """A thermostat switched off by hand differs from the plan."""
    room = room_at_eight()
    room.thermostats[A] = replace(room.reading(A), is_off=True)
    assert status(room).state is RoomState.MANUAL


def test_the_status_order() -> None:
    """Paused wins over the exercise, the exercise over off, off over unreachable."""
    room = room_at_eight()
    room.unavailable(B)
    assert status(room).state is RoomState.UNREACHABLE
    assert status(room).unreachable == 1
    room.is_heating_on = False
    assert status(room).state is RoomState.OFF
    assert status(room, Activity.EXERCISE).state is RoomState.EXERCISE
    assert status(room, Activity.PAUSED).state is RoomState.PAUSED


def test_an_open_window_shows_the_setpoint_that_comes_back() -> None:
    """Window open with 20 °C and 17 °C saved: window, 18.5 °C, not manual."""
    room = room_at_eight()
    room.set_thermostat(A, 20)
    open_window(room)
    shown = status(room)
    assert (shown.state, shown.setpoint_c, shown.is_manual) == (RoomState.WINDOW, 18.5, False)


def test_warm_enough_shows_the_room_sensor_and_the_saved_setpoint() -> None:
    """Closed by the room sensor in a 19 °C room: warm enough, 17 °C shown, not heating."""
    room = closed_by_the_room_sensor()
    room.thermostats[A] = ThermostatReading(is_available=True, setpoint_c=OFF_C, is_heating=True)
    shown = status(room)
    assert (shown.state, shown.setpoint_c, shown.current_c) == (RoomState.WARM_ENOUGH, 17.0, 19.0)
    assert not shown.is_heating


def test_a_saved_setpoint_set_by_hand_is_manual_while_warm_enough() -> None:
    """Closed with 20 °C saved for the 17 °C period: manual."""
    room = closed_by_the_room_sensor()
    room.memory = replace(room.memory, saved_c={A: 20.0, B: None})
    shown = status(room)
    assert (shown.state, shown.is_manual) == (RoomState.WARM_ENOUGH, True)


def test_nothing_known_shows_the_plans_setpoint() -> None:
    """No thermostat reachable: the plan's setpoint, no temperature."""
    room = room_at_eight()
    room.unavailable(A)
    room.unavailable(B)
    shown = status(room, wanted_c=21.0)
    assert (shown.setpoint_c, shown.current_c, shown.unreachable) == (21.0, None, 2)


def test_the_temperature_is_the_thermostats_average_without_a_room_sensor() -> None:
    """20 °C and 21 °C: 20.5 °C."""
    room = room_at_eight()
    room.thermostats = {
        A: ThermostatReading(is_available=True, setpoint_c=17.0, current_c=20.0),
        B: ThermostatReading(is_available=True, setpoint_c=17.0, current_c=21.0),
    }
    assert status(room).current_c == 20.5


def valve(
    setpoint_c: float, current_c: float | None = None, *, says: str = "heating"
) -> ThermostatReading:
    """A reachable thermostat at a setpoint and temperature, reporting `says` as its action."""
    is_heating_said = says == "heating"
    return ThermostatReading(
        is_available=True, setpoint_c=setpoint_c, current_c=current_c, is_heating=is_heating_said
    )


# Valves that heat: they say so and are colder than their setpoint, or report no temperature.
HEATING = {"cold": valve(21, 19), "no temperature": valve(21)}
# Valves that do not heat although Home Assistant might say so.
IDLE = {"within the margin": valve(21, 20.9), "says idle": valve(21, 19, says="idle")}


@pytest.mark.parametrize("reading", HEATING.values(), ids=HEATING.keys())
def test_a_valve_heats_below_its_setpoint(reading: ThermostatReading) -> None:
    """A valve that says "heating" and is colder than its setpoint heats."""
    assert is_heating(reading, reading.setpoint_c)


@pytest.mark.parametrize("reading", IDLE.values(), ids=IDLE.keys())
def test_a_valve_near_its_setpoint_does_not_heat(reading: ThermostatReading) -> None:
    """Aqara valves over HomeKit say "heating" whenever their mode is heat."""
    assert not is_heating(reading, reading.setpoint_c)


def test_a_paused_room_is_never_manual() -> None:
    """Paused, a setpoint by hand is the user's own business."""
    room = room_at_eight()
    room.set_thermostat(A, 23)
    assert status(room, Activity.PAUSED).is_manual is False


def thermostats(room: SimRoom, wanted_c: float = 17.0) -> list[ThermostatStatus]:
    """What each thermostat of a simulated room shows, its plan wanting `wanted_c`."""
    given = StatusInput(room.config, room.memory, room.readings(), wanted_c, Activity.RUNNING)
    return thermostat_statuses(given, room_status(given))


def test_only_the_thermostat_changed_by_hand_is_manual() -> None:
    """A at 21 °C by hand: A manual, B (at the plan's 17 °C) not; each with its own setpoint."""
    room = room_at_eight()
    room.set_thermostat(A, 21)
    found = {each.entity_id: each for each in thermostats(room)}
    assert (found[A].is_manual, found[A].setpoint_c) == (True, 21)
    assert (found[B].is_manual, found[B].setpoint_c) == (False, 17.0)


def test_an_unreachable_thermostat_is_neither_manual_nor_heating() -> None:
    """B unreachable, A by hand: B shows nothing it cannot know."""
    room = room_at_eight()
    room.set_thermostat(A, 21)
    room.unavailable(B)
    b = thermostats(room)[1]
    assert (b.entity_id, b.is_available, b.is_manual, b.is_heating) == (B, False, False, False)


def test_an_open_window_makes_no_thermostat_manual() -> None:
    """While a window holds the room at Off, no thermostat is manual."""
    room = room_at_eight()
    open_window(room)
    assert not any(each.is_manual for each in thermostats(room))
