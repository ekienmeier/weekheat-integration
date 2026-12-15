"""The room's sensors, *Fenster* and *Zurück zum Plan* (sensor.py, binary_sensor.py, button.py;
decisions.md, round 2, points 3 to 5)."""

from datetime import UTC, datetime

import pytest
from homeassistant.const import ATTR_ENTITY_ID
from homeassistant.exceptions import ServiceValidationError

from custom_components.weekheat.domain.constants import OFF_C
from custom_components.weekheat.flows.forms import NAME
from custom_components.weekheat.storage.codec import RoomRecord
from custom_components.weekheat.storage.settings import THERMOSTATS

from ..domain.room_sim import STARTER
from ..flows.flow import async_room_steps
from ..runtime.home import KUECHE, MONDAY, WINDOW, A, B, Home

STATUS = "sensor.bad_status"  # the room's *Status* (entity ids in English, the tests' language)
PLAN_TODAY = "sensor.bad_plan_today"  # its *Plan heute*
NEXT_CHANGE = "sensor.bad_next_change"  # its *Nächste Änderung*
NEXT_C = "sensor.bad_next_temperature"  # its *Nächste Temperatur*
WINDOW_OPEN = "binary_sensor.bad_window"  # its *Fenster*
BACK = "button.bad_back_to_plan"  # its *Zurück zum Plan*
CLIMATE = "climate.bad"  # its climate entity


def shown(home: Home, entity_id: str) -> str:
    """An entity's state."""
    state = home.hass.states.get(entity_id)
    assert state is not None
    return state.state


async def press_back(home: Home) -> None:
    """Press *Zurück zum Plan* and let it finish."""
    await home.hass.services.async_call("button", "press", {ATTR_ENTITY_ID: BACK}, blocking=True)
    await home.settle()


async def test_the_sensors_show_the_plan_and_its_next_change(home: Home) -> None:
    """Monday 05:00: Werktag, as planned, 21 °C at 06:00; then 17 °C at 07:00."""
    await home.start()
    assert (shown(home, STATUS), shown(home, PLAN_TODAY)) == ("plan", "Werktag")
    next_change = datetime(2026, 11, 16, 5, 0, tzinfo=UTC)  # 06:00 in Vienna
    assert shown(home, NEXT_CHANGE) == next_change.isoformat()
    assert float(shown(home, NEXT_C)) == 21.0
    await home.at("06:00")
    assert shown(home, NEXT_CHANGE) == datetime(2026, 11, 16, 6, 0, tzinfo=UTC).isoformat()
    assert float(shown(home, NEXT_C)) == 17.0


async def test_a_free_day_shows_its_plan(home: Home) -> None:
    """A holiday on Monday: Freier Tag."""
    home.holidays.add(MONDAY)
    await home.start()
    assert shown(home, PLAN_TODAY) == "Freier Tag"


async def test_back_to_plan_ends_a_manual_change(home: Home) -> None:
    """23 °C by hand at 06:10: manual; the button gives both thermostats 21 °C again."""
    await home.start()
    await home.at("06:10")
    home.thermostat(A, 23)
    await home.settle()
    assert shown(home, STATUS) == "manual"
    home.take()
    await press_back(home)
    assert home.take() == [(A, 21.0)]
    assert shown(home, STATUS) == "plan"
    await home.at("06:20")
    assert home.take() == []


async def test_back_to_plan_switches_the_heating_on(home: Home) -> None:
    """Heating off at 06:10 (5 °C): the button switches it on and gives the plan's 21 °C."""
    await home.start()
    await home.at("06:10")
    await home.hass.services.async_call(
        "climate", "set_hvac_mode", {ATTR_ENTITY_ID: CLIMATE, "hvac_mode": "off"}, blocking=True
    )
    await home.settle()
    assert shown(home, CLIMATE) == "off"
    home.take()
    await press_back(home)
    assert shown(home, CLIMATE) == "heat"
    assert home.take_each() == {A: [21.0], B: [21.0]}
    assert shown(home, STATUS) == "plan"


async def test_back_to_plan_is_refused_while_paused(home: Home) -> None:
    """*Zeitplan* off: the button says so and writes nothing."""
    await home.start({"bad": RoomRecord(STARTER, is_scheduled=False)})
    assert shown(home, STATUS) == "paused"
    home.take()
    with pytest.raises(ServiceValidationError) as refused:
        await press_back(home)
    assert refused.value.translation_key == "paused"
    assert home.take() == []


async def test_the_window_counts_once_its_delay_has_passed(home: Home) -> None:
    """Open at 08:00: *Fenster* on after the 30 s delay, status window open; closed: off."""
    await home.start()
    await home.at("08:00")
    home.take()
    home.hass.states.async_set(WINDOW, "on")
    await home.settle()
    assert shown(home, WINDOW_OPEN) == "off"
    await home.at("08:01")
    assert (shown(home, WINDOW_OPEN), shown(home, STATUS)) == ("on", "window")
    home.hass.states.async_set(WINDOW, "off")
    await home.settle()
    assert (shown(home, WINDOW_OPEN), shown(home, STATUS)) == ("off", "plan")
    assert home.take_each() == {A: [OFF_C, 17.0], B: [OFF_C, 17.0]}


async def test_a_room_without_windows_has_no_fenster(home: Home) -> None:
    """A new room Küche without windows: its sensors, but no *Fenster*."""
    entry = await home.start()
    await async_room_steps(home, entry, {NAME: "Küche", THERMOSTATS: [KUECHE]})
    await home.settle()
    assert shown(home, "sensor.kuche_status") == "plan"
    assert home.hass.states.get("binary_sensor.kuche_window") is None
