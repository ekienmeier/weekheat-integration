"""Repairs issues for missing entities (runtime/repairs.py)."""

from homeassistant.helpers import issue_registry as ir

from custom_components.weekheat.const import DOMAIN

from .home import FAMILY, WINDOW, A, B, Home

WINDOW_ISSUE = f"missing_Bad_{WINDOW}"  # the issue of the room's window
FAMILY_ISSUE = f"missing_days_{FAMILY}"  # the issue of the keyword calendar


def issues(home: Home) -> set[str]:
    """The ids of Weekheat's open issues."""
    registry = ir.async_get(home.hass)
    return {issue_id for (domain, issue_id) in registry.issues if domain == DOMAIN}


async def test_a_missing_window_is_reported_and_the_room_keeps_running(home: Home) -> None:
    """The window is gone: an issue for the room, and 06:00 is still written."""
    home.hass.states.async_remove(WINDOW)
    await home.start()
    assert issues(home) == {WINDOW_ISSUE}
    home.take()
    await home.at("06:00")
    assert home.take() == [(A, 21.0), (B, 21.0)]


async def test_a_missing_calendar_is_reported_for_the_day_settings(home: Home) -> None:
    """The keyword calendar is gone: an issue for the day settings, with its own text."""
    home.hass.states.async_remove(FAMILY)
    await home.start()
    issue = ir.async_get(home.hass).async_get_issue(DOMAIN, FAMILY_ISSUE)
    assert issue is not None
    assert issue.translation_key == "missing_day_entity"


async def test_the_issue_goes_away_when_the_entity_is_back(home: Home) -> None:
    """The window is back: the 15-minute check withdraws the issue."""
    home.hass.states.async_remove(WINDOW)
    await home.start()
    home.hass.states.async_set(WINDOW, "off")
    await home.at("05:16")
    assert issues(home) == set()


async def test_unloading_withdraws_every_issue(home: Home) -> None:
    """Nothing of Weekheat is left in Repairs after unloading (guideline H3)."""
    home.hass.states.async_remove(WINDOW)
    entry = await home.start()
    assert await home.hass.config_entries.async_unload(entry.entry_id)
    assert issues(home) == set()
