"""The valve exercise in Home Assistant (runtime/exercise.py), as the card's test_exercise.py."""

from custom_components.weekheat.domain.constants import OFF_C
from custom_components.weekheat.domain.exercise import ExerciseSettings
from custom_components.weekheat.storage.codec import RoomRecord

from ..domain.room_sim import STARTER
from .home import A, B, Home

EXERCISE = ExerciseSettings("mon", 5 * 60 + 30, 10)  # Mondays at 05:30, 10 s per step
OPEN, CLOSED = 30.0, 5.0  # the exercise's setpoints
# What both thermostats get: open and closed twice, then their setpoint back.
MOVES = [(entity_id, c) for c in (OPEN, CLOSED, OPEN, CLOSED) for entity_id in (A, B)]


async def test_the_valves_move_twice_and_get_their_setpoints_back(home: Home) -> None:
    """At 05:30: 30, 5, 30, 5 °C, then the Off of before; the room's run writes nothing more."""
    home.exercise = EXERCISE
    await home.start()
    home.take()
    home.logged.clear()
    await home.at("05:40")
    assert home.take() == [*MOVES, (A, OFF_C), (B, OFF_C)]
    assert home.logged == ["Bad: valve exercise"]


async def test_an_off_thermostat_is_off_again_afterwards(home: Home) -> None:
    """A was off: heat for the exercise, off again at the end, with its setpoint."""
    home.exercise = EXERCISE
    await home.start()
    home.thermostat(A, OFF_C, "off")
    await home.at("05:40")
    state = home.hass.states.get(A)
    assert state is not None
    assert (state.state, home.setpoint(A)) == ("off", OFF_C)


async def test_a_period_that_began_meanwhile_is_written_afterwards(home: Home) -> None:
    """Exercise at 05:59 with 60 s steps: 06:00 falls inside; 21 °C follows the giving back."""
    home.exercise = ExerciseSettings("mon", 5 * 60 + 59, 60)
    await home.start()
    home.take()
    await home.at("06:10")
    assert home.take()[-2:] == [(A, 21.0), (B, 21.0)]


async def test_a_paused_room_is_not_exercised(home: Home) -> None:
    """*Zeitplan* off: no moves."""
    home.exercise = EXERCISE
    await home.start({"bad": RoomRecord(STARTER, is_scheduled=False)})
    await home.at("05:40")
    assert home.take() == []


async def test_unloading_mid_exercise_gives_the_setpoints_back(home: Home) -> None:
    """Unloaded while the valves are open: they get their setpoint back at once."""
    home.exercise = EXERCISE
    entry = await home.start()
    home.take()
    await home.at("05:30")
    assert await home.hass.config_entries.async_unload(entry.entry_id)
    await home.settle()
    assert home.take() == [(A, OPEN), (B, OPEN), (A, OFF_C), (B, OFF_C)]


async def test_run_now_exercises_the_chosen_rooms(home: Home) -> None:
    """*Run now* for the room: it is exercised at once, on any day."""
    entry = await home.start()
    home.take()
    clock = entry.runtime_data.exercise
    assert clock is not None
    clock.run_now({"bad"})
    await home.at("05:10")
    assert home.take() == [*MOVES, (A, OFF_C), (B, OFF_C)]
