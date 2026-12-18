"""A room at work in Home Assistant (runtime/): the card's blueprint scenarios, end to end."""

from dataclasses import replace

import pytest
from homeassistant.exceptions import HomeAssistantError

from custom_components.weekheat.domain.constants import OFF_C
from custom_components.weekheat.storage.codec import RoomRecord

from ..domain.room_sim import STARTER
from .home import EXCEPTIONS, FAMILY, MONDAY, ROOM, WINDOW, A, B, Home

SENSOR = "sensor.bad_temperature"  # the room sensor of `WITH_SENSOR`
WITH_SENSOR = replace(ROOM, room_sensor=SENSOR, margin_c=0.5)  # Bad with a room sensor


async def test_a_period_boundary_writes_the_new_temperature(home: Home) -> None:
    """At 06:00 the 21 °C period starts: both thermostats get it at once."""
    await home.start()
    assert home.take() == [(A, OFF_C), (B, OFF_C)]  # nothing known yet: the plan's Off is written
    await home.at("06:00")
    assert home.take() == [(A, 21.0), (B, 21.0)]


async def test_a_change_by_hand_holds_until_the_next_period(home: Home) -> None:
    """23 °C by hand at 06:10 is not fought by the ticks; 07:00 writes 17 °C."""
    await home.start()
    await home.at("06:10")
    home.thermostat(A, 23)
    await home.at("06:50")
    assert home.setpoint(A) == 23
    home.take()
    await home.at("07:00")
    assert home.take() == [(A, 17.0), (B, 17.0)]


async def test_a_window_turns_down_and_closing_gives_back(home: Home) -> None:
    """Open for 30 s: 5 °C; closed: the setpoints from before."""
    await home.start()
    await home.at("08:00")
    home.take()
    home.thermostat(A, 20)
    home.hass.states.async_set(WINDOW, "on")
    await home.settle()
    assert home.take() == []
    await home.at("08:01")
    assert home.take() == [(A, OFF_C), (B, OFF_C)]
    home.hass.states.async_set(WINDOW, "off")
    await home.settle()
    assert home.take() == [(A, 20.0), (B, 17.0)]


async def test_an_unavailable_thermostat_is_written_when_it_is_back(home: Home) -> None:
    """B is unavailable at 06:00; once back it gets 21 °C."""
    await home.start()
    home.take()
    home.unavailable(B)
    await home.at("06:00")
    assert home.take() == [(A, 21.0)]
    home.thermostat(B, OFF_C)
    await home.settle()
    assert home.take() == [(B, 21.0)]


async def test_a_thermostat_that_does_not_answer_is_tried_again(home: Home) -> None:
    """A deaf at 06:00: not applied, so the 06:15 tick writes it again."""
    await home.start()
    home.take()
    home.deaf.add(A)
    await home.at("06:01")
    assert home.take() == [(B, 21.0)]
    home.deaf.clear()
    await home.at("06:16")
    assert home.take() == [(A, 21.0)]


async def test_a_holiday_uses_the_holiday_plan(home: Home) -> None:
    """Monday a holiday: at 08:00 the holiday plan's 21 °C (Freier Tag), not Werktag's 17 °C."""
    home.holidays.add(MONDAY)
    await home.start()
    await home.at("08:00")
    assert [home.setpoint(A), home.setpoint(B)] == [21.0, 21.0]


async def test_an_exception_takes_effect_with_the_next_decision(home: Home) -> None:
    """An exception "Freier Tag" (as a holiday) for today: the 08:15 decision switches to the
    holiday plan."""
    await home.start()
    await home.at("08:00")
    assert home.setpoint(A) == 17.0
    home.all_day(EXCEPTIONS, "Freier Tag", MONDAY)
    await home.at("08:16")
    assert home.setpoint(A) == 21.0


async def test_a_paused_room_is_left_alone(home: Home) -> None:
    """*Zeitplan* off: no writes at all."""
    await home.start({"bad": RoomRecord(STARTER, is_scheduled=False)})
    await home.at("07:30")
    assert home.take() == []


async def test_the_memory_survives_a_reload(home: Home) -> None:
    """A manual 23 °C still holds after Weekheat is reloaded."""
    entry = await home.start()
    await home.at("06:10")
    home.thermostat(A, 23)
    await home.settle()
    await home.hass.config_entries.async_reload(entry.entry_id)
    await home.settle()
    await home.at("06:40")
    assert home.setpoint(A) == 23


async def test_unloading_stops_everything(home: Home) -> None:
    """After unloading, the 06:00 period writes nothing (guideline H3)."""
    entry = await home.start()
    assert await home.hass.config_entries.async_unload(entry.entry_id)
    home.take()
    await home.at("06:30")
    assert home.take() == []


async def test_without_day_settings_the_week_decides(home: Home) -> None:
    """Before *Configure*: Monday is a working day (08:00: 17 °C)."""
    await home.start(options=False)
    await home.at("08:00")
    assert home.setpoint(A) == 17.0


async def test_a_keyword_event_uses_the_plan_with_the_keyword(home: Home) -> None:
    """A "Schulfrei" event in the family calendar: Freier Tag (it has the keyword), 21 °C at
    08:00."""
    home.all_day(FAMILY, "Schulfrei (Herbst)", MONDAY)
    await home.start()
    await home.at("08:00")
    assert home.setpoint(B) == 21.0


@pytest.mark.parametrize("error", [HomeAssistantError("offline"), ValueError("odd answer")])
async def test_a_failing_calendar_leaves_the_others_events(home: Home, error: Exception) -> None:
    """The exceptions calendar fails: the family calendar's "Schulfrei" still counts (08:00:
    21 °C)."""
    home.broken[EXCEPTIONS] = error
    home.all_day(FAMILY, "Schulfrei (Herbst)", MONDAY)
    await home.start()
    await home.at("08:00")
    assert home.setpoint(B) == 21.0


async def test_an_unreadable_event_leaves_the_weekday_to_decide(home: Home) -> None:
    """An event that cannot be read is left out: Monday stays a working day (08:00: 17 °C)."""
    home.events = {FAMILY: [{"start": "broken"}]}
    await home.start()
    await home.at("08:00")
    assert home.setpoint(A) == 17.0


async def test_a_window_open_before_a_restart_counts_from_when_it_opened(home: Home) -> None:
    """Opened at 06:30, Weekheat reloaded at once: Off follows the delay, not the next tick."""
    entry = await home.start()
    await home.at("06:30")
    home.hass.states.async_set(WINDOW, "on")
    await home.hass.config_entries.async_reload(entry.entry_id)
    await home.settle()
    home.take()
    await home.at("06:31")
    assert home.take() == [(A, OFF_C), (B, OFF_C)]


def room_at(home: Home, celsius: float) -> None:
    """The room sensor reads this temperature."""
    home.hass.states.async_set(SENSOR, str(celsius), {"unit_of_measurement": "°C"})


async def test_the_room_sensor_closes_the_valves_and_releases_them(home: Home) -> None:
    """Room 19 °C at the 17 °C period: closed at 07:00; cooled below 17 °C at once: given back by
    the 07:15 tick, once the 10-minute hold is over (weekheat-card's test_room_hold.py)."""
    room_at(home, 19.0)
    home.config = WITH_SENSOR
    await home.start()
    await home.at("06:30")
    home.take()
    await home.at("07:00")
    assert home.take() == [(A, OFF_C), (B, OFF_C)]
    room_at(home, 16.7)
    await home.settle()
    assert home.take() == []
    await home.at("07:16")
    assert home.take() == [(A, 17.0), (B, 17.0)]
