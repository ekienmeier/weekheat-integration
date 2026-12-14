"""Setting Weekheat up from Settings → Devices & services → Add integration.

The first step only confirms; the day settings and the rooms follow in their own flows
(decisions.md, round 1, point 5). Home Assistant allows one Weekheat per home
(`single_config_entry` in the manifest), so a second attempt ends before this flow starts.
"""

from typing import Any

from homeassistant.config_entries import ConfigFlow, ConfigFlowResult

from .const import DOMAIN

TITLE = "Weekheat"  # the config entry's title in Devices & services


class WeekheatConfigFlow(ConfigFlow, domain=DOMAIN):
    """The flow that creates Weekheat's one config entry."""

    VERSION = 1  # the shape of the entry's data; a change needs a migration (guideline H9)

    async def async_step_user(self, user_input: dict[str, Any] | None = None) -> ConfigFlowResult:
        """Ask to confirm, then create the entry; `user_input` is None until the user confirms."""
        if user_input is None:
            return self.async_show_form(step_id="user")
        return self.async_create_entry(title=TITLE, data={})
