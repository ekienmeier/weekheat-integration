"""Weekheat: heating plans for heat-only thermostats. Starts and stops the integration.

This module only wires the parts together when Home Assistant sets up or unloads Weekheat's config
entry; it holds no logic. The running parts are in `runtime/`.
"""

from homeassistant.const import Platform
from homeassistant.core import HomeAssistant
from homeassistant.helpers import config_validation as cv
from homeassistant.helpers.typing import ConfigType

from .api import async_setup_api, async_start_frontend
from .const import DOMAIN
from .runtime.entry import WeekheatConfigEntry, async_start
from .storage.store import WeekheatStore

PLATFORMS = [  # the entities' platforms, one module each
    Platform.BINARY_SENSOR,
    Platform.BUTTON,
    Platform.CALENDAR,
    Platform.CLIMATE,
    Platform.SENSOR,
    Platform.SWITCH,
]

CONFIG_SCHEMA = cv.config_entry_only_config_schema(DOMAIN)  # Weekheat has no YAML


async def async_setup(hass: HomeAssistant, _config: ConfigType) -> bool:
    """Set up what serves every config entry: the frontend's WebSocket commands and bundle."""
    await async_setup_api(hass)
    return True


async def async_setup_entry(hass: HomeAssistant, entry: WeekheatConfigEntry) -> bool:
    """Start Weekheat for its config entry; True when it runs.

    A change of its options or rooms reloads it, so every part starts from the new settings.
    """
    entry.runtime_data = await async_start(hass, entry)
    entry.async_on_unload(entry.runtime_data.stop)
    await hass.config_entries.async_forward_entry_setups(entry, PLATFORMS)
    await async_start_frontend(hass, entry)
    entry.async_on_unload(entry.add_update_listener(async_reload_entry))
    return True


async def async_reload_entry(hass: HomeAssistant, entry: WeekheatConfigEntry) -> None:
    """Reload Weekheat after its options or rooms changed."""
    await hass.config_entries.async_reload(entry.entry_id)


async def async_unload_entry(hass: HomeAssistant, entry: WeekheatConfigEntry) -> bool:
    """Stop Weekheat and write what its store still holds; True when everything it started is
    gone (guideline H3)."""
    is_unloaded = await hass.config_entries.async_unload_platforms(entry, PLATFORMS)
    entry.runtime_data.stop()
    await entry.runtime_data.store.async_flush_pending()
    return is_unloaded


async def async_remove_entry(hass: HomeAssistant, entry: WeekheatConfigEntry) -> None:  # noqa: ARG001 - Home Assistant's signature
    """Delete Weekheat's store when Weekheat itself is removed."""
    await WeekheatStore(hass).async_remove_file()
