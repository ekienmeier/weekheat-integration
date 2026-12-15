"""The frontend's way into Weekheat: its WebSocket commands (decisions.md, round 7, points 2
and 3). `__init__.py` sets them up (decisions.md, *`__init__.py` wires the frontend's API*).

The frontend reads one snapshot (`snapshot.py`), sent again whenever something changes
(`subscription.py`), and writes plans, the rooms' order and exceptions through the commands
(`commands.py`); everything else it does through Home Assistant's own actions on Weekheat's
entities. Nothing here decides anything: it converts and hands on to the runtime.
"""

from homeassistant.components import websocket_api
from homeassistant.core import HomeAssistant

from .commands import COMMANDS


def async_setup_api(hass: HomeAssistant) -> None:
    """Register Weekheat's WebSocket commands (once, when Home Assistant loads Weekheat)."""
    for command in COMMANDS:
        websocket_api.async_register_command(hass, command)
