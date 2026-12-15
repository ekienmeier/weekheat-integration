"""Setting Weekheat up (config_flow.py, round 6, points 2 and 3)."""

from homeassistant.config_entries import ConfigEntry
from homeassistant.data_entry_flow import FlowResultType

from custom_components.weekheat.flows.forms import CARD_SETTINGS, ROOMS
from custom_components.weekheat.storage.settings import (
    EXERCISE_TIME,
    EXERCISE_WEEKDAY,
    KEYWORD_RULES,
    WORKDAY_SENSOR,
)

from ..runtime.home import WORKDAY, A, Home
from .card import AUTOMATION, install_card
from .flow import async_setup_steps


def created(result: dict[str, object]) -> ConfigEntry:
    """The entry a finished setup created."""
    assert result["type"] is FlowResultType.CREATE_ENTRY
    entry = result["result"]
    assert isinstance(entry, ConfigEntry)
    return entry


async def test_the_cards_room_is_imported_paused(home: Home) -> None:
    """Card found: its room is imported with its devices, plans and memory, and starts paused."""
    install_card(home)
    entry = created(await async_setup_steps(home, {}, {ROOMS: [AUTOMATION], CARD_SETTINGS: True}))
    (room_id, room), *_ = entry.subentries.items()
    assert (room.title, room.unique_id) == ("Bad", AUTOMATION)
    assert room.data["window_delay_seconds"] == 45
    record = entry.runtime_data.store.record(room_id)
    assert record is not None
    assert [plan.name for plan in record.plans.plans] == ["Werktag", "Freier Tag"]
    assert (record.is_scheduled, record.memory.applied_c) == (False, {A: 23.0})
    assert home.take() == []


async def test_the_cards_settings_are_taken_over(home: Home) -> None:
    """The day script's inputs become the day settings, the automation's the valve exercise; its
    keyword rules become the room's keywords (one without a plan: the free-day plan's)."""
    install_card(home)
    entry = created(await async_setup_steps(home, {}, {ROOMS: [AUTOMATION], CARD_SETTINGS: True}))
    assert (entry.options[WORKDAY_SENSOR], entry.options[EXERCISE_WEEKDAY]) == (WORKDAY, "wed")
    assert KEYWORD_RULES not in entry.options
    record = entry.runtime_data.store.record(next(iter(entry.subentries)))
    assert record is not None
    assert [plan.keywords for plan in record.plans.plans] == [(), ("schulfrei",)]


async def test_without_the_cards_settings_the_day_settings_follow(home: Home) -> None:
    """Card settings unticked: the day settings and the valve exercise follow (no valve exercise
    chosen); the room is still imported."""
    install_card(home)
    result = await async_setup_steps(home, {}, {ROOMS: [AUTOMATION], CARD_SETTINGS: False})
    assert result["step_id"] == "days"
    flow = home.hass.config_entries.flow
    result = await flow.async_configure(result["flow_id"], {WORKDAY_SENSOR: WORKDAY})
    assert result["step_id"] == "exercise"
    entry = created(await flow.async_configure(result["flow_id"], {EXERCISE_WEEKDAY: "off"}))
    assert (len(entry.subentries), entry.options[WORKDAY_SENSOR]) == (1, WORKDAY)
    assert entry.options[EXERCISE_WEEKDAY] is None


async def test_without_the_card_the_day_settings_may_stay_empty(home: Home) -> None:
    """No card: confirm, then the day settings, left empty (Weekheat runs without them), then
    the valve exercise as suggested: Saturdays at 13:00."""
    result = await async_setup_steps(home, {})
    assert result["step_id"] == "days"
    flow = home.hass.config_entries.flow
    result = await flow.async_configure(result["flow_id"], {})
    entry = created(await flow.async_configure(result["flow_id"], {}))
    assert entry.options[WORKDAY_SENSOR] is None
    assert (entry.options[EXERCISE_WEEKDAY], entry.options[EXERCISE_TIME]) == ("sat", "13:00")
    assert entry.subentries == {}
