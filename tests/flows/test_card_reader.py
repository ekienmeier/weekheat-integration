"""Reading weekheat-card's setup and taking a room over (runtime/card_reader.py)."""

from custom_components.weekheat.runtime.card_reader import (
    async_schedules,
    async_take_over,
    card_automations,
    day_script_inputs,
    is_blueprint,
)

from ..runtime.home import Home
from .card import AUTOMATION, install_card


def test_the_blueprint_is_found_in_any_folder() -> None:
    """Only the file name counts."""
    assert is_blueprint("ekienmeier/weekheat_room.yaml", "weekheat_room.yaml")
    assert is_blueprint("weekheat_room.yaml", "weekheat_room.yaml")
    assert not is_blueprint("other/weekheat_room.yaml.bak", "weekheat_room.yaml")
    assert not is_blueprint(None, "weekheat_room.yaml")


async def test_without_the_card_nothing_is_found(home: Home) -> None:
    """No automations or scripts loaded: no rooms, no day script, no helpers."""
    assert (card_automations(home.hass), day_script_inputs(home.hass)) == ([], None)
    assert await async_schedules(home.hass, ["schedule.gone"]) == {}


async def test_taking_a_room_over_switches_its_automation_off_once(home: Home) -> None:
    """On: switched off; already off: left alone."""
    turned_off = install_card(home)
    await async_take_over(home.hass, AUTOMATION)
    await async_take_over(home.hass, AUTOMATION)
    assert turned_off == [AUTOMATION]
