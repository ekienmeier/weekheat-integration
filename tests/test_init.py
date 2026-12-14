"""Starting and stopping Weekheat (the integration's __init__.py)."""

from homeassistant.config_entries import ConfigEntryState
from homeassistant.core import HomeAssistant
from pytest_homeassistant_custom_component.common import MockConfigEntry

from custom_components.weekheat.const import DOMAIN


async def test_weekheat_starts_and_unloads(hass: HomeAssistant) -> None:
    """Set up, the entry runs; unloaded, it stops (guideline H3)."""
    entry = MockConfigEntry(domain=DOMAIN, title="Weekheat")
    entry.add_to_hass(hass)
    assert await hass.config_entries.async_setup(entry.entry_id)
    assert entry.state is ConfigEntryState.LOADED
    assert await hass.config_entries.async_unload(entry.entry_id)
    assert entry.state is ConfigEntryState.NOT_LOADED
