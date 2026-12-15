"""The frontend's way into Weekheat: its bundle and page and its WebSocket commands
(decisions.md, round 7, points 1 to 3). `__init__.py` sets them up (decisions.md, *`__init__.py`
wires the frontend's API*).

`panel.py` serves the bundle and adds the sidebar page. The frontend reads one snapshot
(`snapshot.py`), sent again whenever something changes (`subscription.py`), and writes plans, the
rooms' order and exceptions through the commands (`commands.py`); everything else it does through
Home Assistant's own actions on Weekheat's entities. Nothing here decides anything: it converts
and hands on to the runtime.
"""

from homeassistant.components import websocket_api
from homeassistant.core import HomeAssistant

from ..runtime.entry import WeekheatConfigEntry
from .commands import COMMANDS
from .panel import async_serve_bundle, async_show_frontend, async_version


async def async_setup_api(hass: HomeAssistant) -> None:
    """Register Weekheat's WebSocket commands and serve its bundle (once, when Home Assistant
    loads Weekheat)."""
    for command in COMMANDS:
        websocket_api.async_register_command(hass, command)
    await async_serve_bundle(hass)


async def async_start_frontend(hass: HomeAssistant, entry: WeekheatConfigEntry) -> None:
    """Show the page and load the room card while the config entry is set up."""
    entry.async_on_unload(await async_show_frontend(hass, await async_version(hass)))
