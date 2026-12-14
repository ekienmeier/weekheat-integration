"""The valve exercise (domain/exercise.py): the cases of weekheat-card's
tests/blueprints/test_exercise.py that are not the runtime's."""

from datetime import datetime
from zoneinfo import ZoneInfo

from custom_components.weekheat.domain.exercise import (
    ExerciseSettings,
    ExerciseStep,
    exercise_plan,
    next_exercise,
)
from custom_components.weekheat.domain.room import ThermostatReading

from .room_sim import START, A, B, SimRoom

VIENNA = ZoneInfo("Europe/Vienna")  # the home's time zone
WEDNESDAY_13 = ExerciseSettings(weekday="wed", minute=780, wait_seconds=60)  # Wednesdays at 13:00


def test_the_exercise_moves_the_valves_twice_and_keeps_what_to_give_back() -> None:
    """30 °C and 5 °C twice, a wait after each; the setpoints and modes from before are kept."""
    room = SimRoom()
    room.thermostats = {
        A: ThermostatReading(is_available=True, setpoint_c=21.0),
        B: ThermostatReading(is_available=True, is_off=True, setpoint_c=17.0),
    }
    plan = exercise_plan(room.config, room.readings(), WEDNESDAY_13)
    assert plan is not None
    assert [step.setpoint_c for step in plan.steps] == [30.0, 5.0, 30.0, 5.0]
    assert set(plan.steps) == {ExerciseStep(30.0, 60), ExerciseStep(5.0, 60)}
    assert plan.before == room.thermostats
    assert plan.switched_off() == [B]


def test_unreachable_thermostats_are_left_out() -> None:
    """Only reachable thermostats are exercised; with none, there is no exercise."""
    room = SimRoom()
    room.unavailable(B)
    plan = exercise_plan(room.config, room.readings(), WEDNESDAY_13)
    assert plan is not None
    assert list(plan.before) == [A]
    room.unavailable(A)
    assert exercise_plan(room.config, room.readings(), WEDNESDAY_13) is None


def test_the_next_exercise() -> None:
    """From Monday 05:00: Wednesday 13:00; on Wednesday at 13:00 and later: a week later."""
    assert next_exercise(WEDNESDAY_13, START) == datetime(2026, 11, 18, 13, 0, tzinfo=VIENNA)
    wednesday = datetime(2026, 11, 18, 13, 0, tzinfo=VIENNA)
    assert next_exercise(WEDNESDAY_13, wednesday) == datetime(2026, 11, 25, 13, 0, tzinfo=VIENNA)
    morning = datetime(2026, 11, 18, 12, 59, tzinfo=VIENNA)
    assert next_exercise(WEDNESDAY_13, morning) == wednesday


def test_a_switched_off_exercise_never_runs() -> None:
    """No weekday: no next exercise."""
    assert next_exercise(ExerciseSettings(), START) is None
