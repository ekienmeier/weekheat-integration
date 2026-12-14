"""Weekheat: heating plans for heat-only thermostats. Starts and stops the integration.

This module only wires the parts together when Home Assistant sets up or unloads Weekheat's config
entry; it holds no logic. The running parts are in `runtime/`.
"""

from homeassistant.core import HomeAssistant

from .runtime.entry import WeekheatConfigEntry, async_start


async def async_setup_entry(hass: HomeAssistant, entry: WeekheatConfigEntry) -> bool:
    """Start Weekheat for its config entry; True when it runs.

    A change of its options or rooms reloads it, so every part starts from the new settings.
    """
    entry.runtime_data = await async_start(hass, entry)
    entry.async_on_unload(entry.runtime_data.stop)
    entry.async_on_unload(entry.add_update_listener(async_reload_entry))
    return True


async def async_reload_entry(hass: HomeAssistant, entry: WeekheatConfigEntry) -> None:
    """Reload Weekheat after its options or rooms changed."""
    await hass.config_entries.async_reload(entry.entry_id)


async def async_unload_entry(hass: HomeAssistant, entry: WeekheatConfigEntry) -> bool:  # noqa: ARG001 - Home Assistant's signature
    """Stop Weekheat; True when everything it started is gone (guideline H3)."""
    return True
