"""*Configure* (flows/options.py, round 6, point 4)."""

from homeassistant.data_entry_flow import FlowResultType

from custom_components.weekheat.domain.days import KeywordRule
from custom_components.weekheat.flows.forms import ROOMS
from custom_components.weekheat.storage.settings import (
    EXERCISE_TIME,
    EXERCISE_WAIT,
    EXERCISE_WEEKDAY,
    KEYWORD_RULES,
    WORKDAY_SENSOR,
    decode_day_options,
)

from ..runtime.home import WORKDAY, Home
from .card import AUTOMATION, install_card
from .flow import async_options_steps


async def test_the_menu_offers_the_import_only_while_card_rooms_are_left(home: Home) -> None:
    """The test home's room is no card room: with the card installed, the import is offered."""
    entry = await home.start()
    result = await async_options_steps(home, entry)
    assert result["menu_options"] == ["days", "exercise"]
    install_card(home)
    result = await async_options_steps(home, entry)
    assert result["menu_options"] == ["days", "exercise", "card"]


async def test_day_settings_are_saved_and_reload_weekheat(home: Home) -> None:
    """Keyword rules are typed as "keyword" or "keyword: plan"; saving restarts Weekheat."""
    entry = await home.start()
    before = entry.runtime_data
    rules = {WORKDAY_SENSOR: WORKDAY, KEYWORD_RULES: ["Urlaub", "Homeoffice: Home-Office", " "]}
    await async_options_steps(home, entry, {"next_step_id": "days"}, rules)
    day = decode_day_options(entry.options)
    assert day.keyword_rules == (KeywordRule("Urlaub"), KeywordRule("Homeoffice", "Home-Office"))
    assert entry.runtime_data is not before


async def test_the_valve_exercise_is_saved(home: Home) -> None:
    """Day, time and wait; "off" means none."""
    entry = await home.start()
    answer = {EXERCISE_WEEKDAY: "off", EXERCISE_TIME: "14:30:00", EXERCISE_WAIT: 90}
    await async_options_steps(home, entry, {"next_step_id": "exercise"}, answer)
    assert (entry.options[EXERCISE_WEEKDAY], entry.options[EXERCISE_TIME]) == (None, "14:30")


async def test_card_rooms_are_imported_later(home: Home) -> None:
    """*Import from weekheat-card*: the room is added, paused, and adopted by the runtime."""
    entry = await home.start({})
    install_card(home)
    steps = ({"next_step_id": "card"}, {ROOMS: [AUTOMATION]})
    assert (await async_options_steps(home, entry, *steps))["type"] is FlowResultType.CREATE_ENTRY
    room_id = next(key for key, room in entry.subentries.items() if room.unique_id == AUTOMATION)
    record = entry.runtime_data.store.record(room_id)
    assert record is not None
    assert not record.is_scheduled


async def test_the_import_needs_weekheat_running(home: Home) -> None:
    """Weekheat not loaded: the import ends with a message."""
    entry = await home.start()
    install_card(home)
    await home.hass.config_entries.async_unload(entry.entry_id)
    result = await async_options_steps(home, entry, {"next_step_id": "card"})
    assert result["reason"] == "not_running"
