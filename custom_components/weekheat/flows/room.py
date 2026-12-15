"""*+ Add room* and a room's *Reconfigure* (round 6, points 5 and 6).

A new room gets the starter plans and *Zeitplan* on, unless one of its thermostats is still run by
a card automation that is on: then it starts paused, and a second step says why. Its record is
stored under the sub-entry's unique id (a new ULID) until the runtime adopts it. *Reconfigure*
changes the devices, the window delay and the margin; saving reloads Weekheat.
"""

from typing import Any

from homeassistant.config_entries import ConfigEntryState, ConfigSubentryFlow, SubentryFlowResult
from homeassistant.util.ulid import ulid_now

from ..domain.room import RoomConfig
from ..runtime.entry import WeekheatConfigEntry, async_new_record
from ..storage.settings import THERMOSTATS, decode_room, encode_room
from .forms import NAME, add_room_schema, room_schema
from .importing import card_runs, thermostats_in_rooms


class RoomFlow(ConfigSubentryFlow):
    """A room's forms."""

    def __init__(self) -> None:
        """A new form: no room asked for yet."""
        self._config = RoomConfig("", ())  # the new room, once named

    async def async_step_user(self, user_input: dict[str, Any] | None = None) -> SubentryFlowResult:
        """*+ Add room*: a name and the thermostats."""
        errors = {}
        if user_input is not None:
            config = RoomConfig(str(user_input[NAME]).strip(), tuple(user_input[THERMOSTATS]))
            if config.name and config.thermostats:
                self._config = config
                return await self.async_step_paused()
            errors["base"] = "name_and_thermostats"
        schema = add_room_schema(thermostats_in_rooms(self._get_entry()))
        return self.async_show_form(step_id="user", data_schema=schema, errors=errors)

    async def async_step_paused(
        self, user_input: dict[str, Any] | None = None
    ) -> SubentryFlowResult:
        """Create the room; first say why it starts paused, if a card automation runs it."""
        automation = card_runs(self.hass, self._config.thermostats)
        if automation is not None and user_input is None:
            names = {"automation": automation.alias}
            return self.async_show_form(step_id="paused", description_placeholders=names)
        return await self._async_create(is_scheduled=automation is None)

    async def _async_create(self, *, is_scheduled: bool) -> SubentryFlowResult:
        """Store the new room's record (if Weekheat runs) and create its sub-entry."""
        key = ulid_now()
        entry: WeekheatConfigEntry = self._get_entry()
        if entry.state is ConfigEntryState.LOADED:
            store = entry.runtime_data.store
            record = await async_new_record(self.hass, store, is_scheduled=is_scheduled)
            await store.async_save_now(key, record)
        config = self._config
        return self.async_create_entry(title=config.name, data=encode_room(config), unique_id=key)

    async def async_step_reconfigure(
        self, user_input: dict[str, Any] | None = None
    ) -> SubentryFlowResult:
        """A room's *Reconfigure*: its devices, the window delay and the margin."""
        subentry = self._get_reconfigure_subentry()
        config = decode_room(subentry.title, subentry.data)
        if user_input is not None and user_input.get(THERMOSTATS):
            changed = encode_room(decode_room(subentry.title, user_input))
            return self.async_update_and_abort(self._get_entry(), subentry, data=changed)
        errors = {"base": "thermostats"} if user_input is not None else {}
        taken = thermostats_in_rooms(self._get_entry(), but=subentry.subentry_id)
        schema = room_schema(config, taken)
        return self.async_show_form(step_id="reconfigure", data_schema=schema, errors=errors)
