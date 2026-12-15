"""*Configure* on Weekheat: a menu of day settings, valve exercise and the card import (round 6,
point 4).

Saving a form changes the entry's options, which reloads Weekheat. The import adds a room sub-entry
for each ticked card room (each one reloads Weekheat too) and leaves the options as they are; it
is offered while card rooms are left (round 5, point 4) and needs Weekheat to be running, since its
store holds the rooms' records.
"""

from typing import Any

from homeassistant.config_entries import (
    ConfigEntryState,
    ConfigFlowResult,
    OptionsFlow,
)

from ..runtime.entry import WeekheatConfigEntry
from ..storage.settings import (
    decode_day_options,
    decode_exercise,
    encode_day_options,
    encode_exercise,
)
from .forms import ROOMS, day_options, day_schema, exercise_schema, exercise_settings, import_schema
from .importing import async_prepare, async_store, chosen, left_to_import

MENU = ["days", "exercise"]  # the menu's steps, besides the import


class WeekheatOptionsFlow(OptionsFlow):
    """*Configure*."""

    async def async_step_init(self, user_input: dict[str, Any] | None = None) -> ConfigFlowResult:  # noqa: ARG002 - Home Assistant's signature
        """The menu; *Import from weekheat-card* only while card rooms are left."""
        left = left_to_import(self.hass, self.config_entry)
        return self.async_show_menu(step_id="init", menu_options=[*MENU, "card"] if left else MENU)

    async def async_step_days(self, user_input: dict[str, Any] | None = None) -> ConfigFlowResult:
        """*Day settings*."""
        options = self.config_entry.options
        if user_input is None:
            schema = day_schema(decode_day_options(options))
            return self.async_show_form(step_id="days", data_schema=schema)
        return self.async_create_entry(
            data={**options, **encode_day_options(day_options(user_input))}
        )

    async def async_step_exercise(
        self, user_input: dict[str, Any] | None = None
    ) -> ConfigFlowResult:
        """*Valve exercise*."""
        options = self.config_entry.options
        if user_input is None:
            schema = exercise_schema(decode_exercise(options))
            return self.async_show_form(step_id="exercise", data_schema=schema)
        return self.async_create_entry(
            data={**options, **encode_exercise(exercise_settings(user_input))}
        )

    async def async_step_card(self, user_input: dict[str, Any] | None = None) -> ConfigFlowResult:
        """*Import from weekheat-card*: the card rooms that are left, all ticked."""
        entry: WeekheatConfigEntry = self.config_entry
        if entry.state is not ConfigEntryState.LOADED:
            return self.async_abort(reason="not_running")
        left = left_to_import(self.hass, entry)
        if user_input is None:
            schema = import_schema(left, with_settings=False)
            return self.async_show_form(step_id="card", data_schema=schema)
        prepared = await async_prepare(
            self.hass, chosen(left, user_input[ROOMS]), entry.runtime_data.store
        )
        await async_store(entry.runtime_data.store, prepared)
        for room in prepared:
            self.hass.config_entries.async_add_subentry(entry, room.as_subentry())
        return self.async_create_entry(data=dict(entry.options))
