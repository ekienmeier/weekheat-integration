"""Weekheat: heating plans for heat-only thermostats. Starts and stops the integration.

This module only wires the parts together when Home Assistant sets up or unloads Weekheat's config
entry; it holds no logic. Rooms, plans and the day decision come with the next steps.
"""

from homeassistant.core import HomeAssistant

from .runtime.entry import WeekheatConfigEntry


async def async_setup_entry(hass: HomeAssistant, entry: WeekheatConfigEntry) -> bool:  # noqa: ARG001 - Home Assistant's signature
    """Start Weekheat for its config entry; True when it runs."""
    return True


async def async_unload_entry(hass: HomeAssistant, entry: WeekheatConfigEntry) -> bool:  # noqa: ARG001 - Home Assistant's signature
    """Stop Weekheat; True when everything it started is gone (guideline H3)."""
    return True
