"""Driving Weekheat's flows in the test home."""

from typing import Any

from homeassistant.config_entries import SOURCE_RECONFIGURE, SOURCE_USER, ConfigEntry
from homeassistant.data_entry_flow import FlowResult

from custom_components.weekheat.const import DOMAIN, SUBENTRY_ROOM

from ..runtime.home import Home


async def async_setup_steps(home: Home, *answers: dict[str, Any]) -> FlowResult[Any, Any]:
    """Start the setup and give its steps these answers; the last result."""
    flow = home.hass.config_entries.flow
    result = await flow.async_init(DOMAIN, context={"source": SOURCE_USER})
    for answer in answers:
        result = await flow.async_configure(result["flow_id"], answer)
    await home.settle()
    return result


async def async_options_steps(
    home: Home, entry: ConfigEntry, *answers: dict[str, Any]
) -> FlowResult[Any, Any]:
    """Open *Configure* and give its steps these answers (a menu step takes {"next_step_id"})."""
    options = home.hass.config_entries.options
    result = await options.async_init(entry.entry_id)
    for answer in answers:
        result = await options.async_configure(result["flow_id"], answer)
    await home.settle()
    return result


async def async_room_steps(
    home: Home, entry: ConfigEntry, *answers: dict[str, Any], room_id: str | None = None
) -> FlowResult[Any, Any]:
    """*+ Add room* (or a room's *Reconfigure* with `room_id`) with these answers."""
    flows = home.hass.config_entries.subentries
    context: dict[str, Any] = {"source": SOURCE_USER}
    if room_id is not None:
        context = {"source": SOURCE_RECONFIGURE, "subentry_id": room_id}
    result = await flows.async_init((entry.entry_id, SUBENTRY_ROOM), context=context)
    for answer in answers:
        result = await flows.async_configure(result["flow_id"], answer)
    await home.settle()
    return result
