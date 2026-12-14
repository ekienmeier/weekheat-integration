"""The type of Weekheat's config entry, shared by every surface (guideline H2).

It lives in the runtime layer, not in the integration's `__init__.py`, so that the surfaces (the
platforms, the flows, the WebSocket commands) can use it without importing each other (A2).
"""

from homeassistant.config_entries import ConfigEntry

# Weekheat's config entry; its runtime_data is the running Weekheat (nothing yet: the rooms and the
# day decision come with the next steps).
type WeekheatConfigEntry = ConfigEntry[None]
