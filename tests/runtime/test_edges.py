"""The runtime where things go wrong or change (runtime/): failing actions, reloads, odd values."""

import pytest

from custom_components.weekheat.runtime.readings import number

from .home import A, B, Home


async def test_an_off_thermostat_is_switched_to_heat_first(home: Home) -> None:
    """A is off at 06:00: it is set to heat, then to 21 °C."""
    await home.start()
    home.thermostat(A, 5, "off")
    await home.at("06:00")
    state = home.hass.states.get(A)
    assert state is not None
    assert (state.state, home.setpoint(A)) == ("heat", 21.0)


async def test_a_failing_action_leaves_the_other_thermostat_be(home: Home) -> None:
    """B's action fails: A still gets 21 °C, and the run goes on."""
    await home.start()
    home.take()
    home.failing.add(B)
    await home.at("06:00")
    assert home.take() == [(A, 21.0)]


async def test_without_workday_the_weekday_decides(home: Home) -> None:
    """workday.check_date is missing: Monday is a working day by the Workday sensor's days."""
    home.hass.services.async_remove("workday", "check_date")
    await home.start()
    await home.at("08:00")
    assert home.setpoint(A) == 17.0


async def test_new_options_restart_weekheat(home: Home) -> None:
    """Changed options reload the entry: a new runtime starts."""
    entry = await home.start()
    before = entry.runtime_data
    home.hass.config_entries.async_update_entry(entry, options={})
    await home.settle()
    assert entry.runtime_data is not before


async def test_a_room_without_a_record_does_not_run(home: Home) -> None:
    """No stored plans for the room: it gets no runner."""
    entry = await home.start({})
    assert entry.runtime_data.rooms == {}
    assert home.take() == []


@pytest.mark.parametrize(
    ("value", "expected"), [(True, None), ("abc", None), ([], None), ("2.5", 2.5), (3, 3.0)]
)
def test_numbers_of_states(value: object, expected: float | None) -> None:
    """Only numbers and number texts are numbers."""
    assert number(value) == expected
