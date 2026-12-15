"""A room follows its plans (domain/control/): the scenarios of weekheat-card's
tests/blueprints/test_room_plan.py, and the heating switch.

See room_sim.py for the room: Monday 2026-11-16, two thermostats, the starter plans.
"""

from dataclasses import replace

from custom_components.weekheat.domain.constants import OFF_C
from custom_components.weekheat.domain.control.context import Cause, RunCause
from custom_components.weekheat.domain.control.memory import (
    RoomMemory,
    RunMode,
    Write,
    confirm_write,
)
from custom_components.weekheat.domain.periods import Period
from custom_components.weekheat.domain.plans import STARTER_FREE_DAY, Plan, RoomPlans
from custom_components.weekheat.domain.room import ThermostatReading

from .homes import room_week
from .room_sim import STARTER, A, B, SimRoom


def plans_with(
    working_day: tuple[Period, ...], free_day: tuple[Period, ...] = STARTER_FREE_DAY
) -> RoomPlans:
    """The starter plans with another working-day plan (and free-day plan)."""
    plans = (Plan("werktag", "Werktag", working_day), Plan("frei", "Freier Tag", free_day))
    return RoomPlans(plans, room_week("werktag", "frei"))


def test_a_period_boundary_writes_the_new_temperature() -> None:
    """At 06:00 the 21 °C period starts: both thermostats get it, and the memory says so."""
    room = SimRoom()
    room.run()
    assert room.take() == [(A, OFF_C), (B, OFF_C)]
    room.at("06:00")
    assert room.take() == [(A, 21.0), (B, 21.0)]
    assert room.memory == RoomMemory(applied_c={A: 21.0, B: 21.0})


def test_a_change_by_hand_holds_until_the_next_period() -> None:
    """A setpoint set by hand is not fought, by a later run, until the next period."""
    room = SimRoom()
    room.at("06:00")
    room.take()
    assert room.by_hand(A, 23).mode is RunMode.SKIP
    room.at("06:15")
    room.at("06:45")
    assert room.take() == []
    assert room.setpoints() == [23, 21]
    room.at("07:00")
    assert room.take() == [(A, 17.0), (B, 17.0)]


def test_equal_adjacent_periods_behave_as_one() -> None:
    """A period with the same temperature as the one before writes nothing; by hand holds."""
    plan = (Period(0, OFF_C, is_off=True), Period(360, 21), Period(420, 21), Period(480, 17))
    room = SimRoom(plans=plans_with(plan))
    room.at("06:00")
    room.take()
    room.by_hand(A, 23)
    room.at("07:00")
    assert room.take() == []
    room.at("08:00")
    assert room.take() == [(A, 17.0), (B, 17.0)]


def test_off_across_midnight_keeps_a_change_by_hand() -> None:
    """22:00 Off followed by 00:00 Off does not reset a manual 22 °C at midnight."""
    room = SimRoom()
    room.at("22:00")
    room.take()
    room.by_hand(A, 22)
    room.at("23:00")
    room.at("00:00", days=1)
    assert room.take() == []
    assert room.setpoints() == [22, OFF_C]
    room.at("06:00")
    assert room.take() == [(A, 21.0), (B, 21.0)]


def test_midnight_starts_the_next_days_plan() -> None:
    """From Friday to Saturday, the free-day plan takes over at midnight."""
    free = (Period(0, 16), Period(540, 19))
    room = SimRoom(plans=plans_with(STARTER_FREE_DAY[:1], free))
    room.at("23:00", days=4)
    room.take()
    room.at("00:00", days=1)
    assert room.take() == [(A, 16.0), (B, 16.0)]


def test_an_unavailable_thermostat_is_written_when_it_is_back() -> None:
    """A thermostat that is unavailable at a period boundary gets the period's value later."""
    room = SimRoom()
    room.run()
    room.unavailable(B)
    room.take()
    room.at("06:00")
    assert room.take() == [(A, 21.0)]
    assert room.memory.applied_c[B] == OFF_C
    room.set_thermostat(B, OFF_C)
    room.run(RunCause(Cause.BACK, B))
    assert room.take() == [(B, 21.0)]


def test_a_failed_write_is_tried_again() -> None:
    """A planned write that the thermostat does not report back counts as not applied."""
    room = SimRoom()
    write = room.at("06:00").writes[0]
    unconfirmed = RoomMemory(applied_c={B: 21.0})
    assert room.run().writes == ()
    assert confirm_write(unconfirmed, write) == RoomMemory(applied_c={A: 21.0, B: 21.0})


def test_an_off_thermostat_is_switched_to_heat_first() -> None:
    """A thermostat whose mode is off gets the heat mode with its setpoint (HomeKit Controller)."""
    room = SimRoom()
    room.thermostats[A] = ThermostatReading(is_available=True, is_off=True, setpoint_c=OFF_C)
    assert room.at("06:00").writes[0] == Write(A, 21.0, needs_heat_mode=True, is_planned=True)


def test_after_a_restart_a_new_period_is_written_late() -> None:
    """Home Assistant was down at 06:00: the start run writes 21 °C, marked late (round 3, point 8).

    A thermostat that never had a setpoint applied is not late: the room is new.
    """
    room = SimRoom()
    room.run()
    room.config = replace(room.config, thermostats=(A, B, "climate.bad_new"))
    room.now = room.now.replace(hour=6, minute=42)
    writes = room.run(RunCause(Cause.START)).writes
    assert [write.is_late for write in writes] == [True, True, False]
    assert not any(write.is_late for write in SimRoom().at("06:00").writes)


def test_the_heating_switch_holds_off_until_switched_on() -> None:
    """Switched off: 5 °C once, so it can be set by hand; switched on: the plan's temperature."""
    room = SimRoom()
    room.at("08:00")
    room.take()
    room.is_heating_on = False
    assert room.run(RunCause(Cause.SWITCH)).mode is RunMode.OFF
    assert room.take() == [(A, OFF_C), (B, OFF_C)]
    room.by_hand(A, 19)
    room.at("17:00")
    assert room.take() == []
    room.is_heating_on = True
    room.run(RunCause(Cause.SWITCH))
    assert room.take() == [(A, 21.0), (B, 21.0)]


def test_the_starter_plans_are_the_simulated_rooms() -> None:
    """room_sim's room uses the starter plans."""
    assert SimRoom().plans == STARTER
