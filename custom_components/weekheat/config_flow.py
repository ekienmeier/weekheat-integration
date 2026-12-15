"""Setting Weekheat up from Settings → Devices & services → Add integration (round 6, point 2).

First a confirmation; then, if weekheat-card's room automations are found, the import with every
room ticked and the card's day settings and valve exercise; otherwise (or with that box cleared)
the day settings and the valve exercise (Saturdays at 13:00 suggested, round 13, point 2).
Imported rooms start paused. Home Assistant allows one Weekheat per home (`single_config_entry` in
the manifest). *Configure* and the rooms' forms are in `flows/`.
"""

from typing import Any

from homeassistant.config_entries import (
    ConfigEntry,
    ConfigFlow,
    ConfigFlowResult,
    ConfigSubentryFlow,
    OptionsFlow,
)
from homeassistant.core import callback

from .const import DOMAIN, SUBENTRY_ROOM
from .domain.exercise import ExerciseSettings
from .flows.forms import (
    CARD_SETTINGS,
    ROOMS,
    day_options,
    day_schema,
    exercise_schema,
    exercise_settings,
    import_schema,
)
from .flows.importing import (
    PreparedRoom,
    async_prepare,
    async_store,
    card_options,
    chosen,
    left_to_import,
)
from .flows.options import WeekheatOptionsFlow
from .flows.room import RoomFlow
from .runtime.card_reader import CardAutomation
from .runtime.entry import async_open_store
from .storage.settings import DayOptions, encode_day_options, encode_exercise

TITLE = "Weekheat"  # the config entry's title in Devices & services
# The valve exercise the setup suggests: Saturdays at the default time (round 13, point 2).
SUGGESTED_EXERCISE = ExerciseSettings(weekday="sat")


class WeekheatConfigFlow(ConfigFlow, domain=DOMAIN):
    """The flow that creates Weekheat's one config entry."""

    VERSION = 1  # the shape of the entry's data; a change needs a migration (guideline H9)

    def __init__(self) -> None:
        """A new setup: nothing found or chosen yet."""
        self._found: list[CardAutomation] = []  # the card's room automations
        self._prepared: list[PreparedRoom] = []  # the card rooms to import
        self._days: dict[str, Any] = {}  # the day settings chosen, as options

    async def async_step_user(self, user_input: dict[str, Any] | None = None) -> ConfigFlowResult:
        """Ask to confirm; then the import if the card is found, else the day settings."""
        if user_input is None:
            return self.async_show_form(step_id="user")
        self._found = left_to_import(self.hass, None)
        if self._found:
            return await self.async_step_card()
        return await self.async_step_days()

    async def async_step_card(self, user_input: dict[str, Any] | None = None) -> ConfigFlowResult:
        """*Import from weekheat-card*: the rooms, and whether to take the card's settings."""
        if user_input is None:
            schema = import_schema(self._found, with_settings=True)
            return self.async_show_form(step_id="card", data_schema=schema)
        rooms = chosen(self._found, user_input[ROOMS])
        self._prepared = await async_prepare(self.hass, rooms, await async_open_store(self.hass))
        if user_input[CARD_SETTINGS]:
            return await self._async_create(card_options(self.hass, rooms or self._found))
        return await self.async_step_days()

    async def async_step_days(self, user_input: dict[str, Any] | None = None) -> ConfigFlowResult:
        """*Day settings*; every field may stay empty (round 6, point 3)."""
        if user_input is None:
            return self.async_show_form(step_id="days", data_schema=day_schema(DayOptions()))
        self._days = encode_day_options(day_options(user_input))
        return await self.async_step_exercise()

    async def async_step_exercise(
        self, user_input: dict[str, Any] | None = None
    ) -> ConfigFlowResult:
        """*Valve exercise*: a weekday suggested, *no valve exercise* may be chosen."""
        if user_input is None:
            schema = exercise_schema(SUGGESTED_EXERCISE)
            return self.async_show_form(step_id="exercise", data_schema=schema)
        exercise = encode_exercise(exercise_settings(user_input))
        return await self._async_create({**self._days, **exercise})

    async def _async_create(self, options: dict[str, Any]) -> ConfigFlowResult:
        """Store the imported rooms' records and create the entry with its rooms."""
        await async_store(await async_open_store(self.hass), self._prepared)
        subentries = [room.subentry for room in self._prepared]
        return self.async_create_entry(title=TITLE, data={}, options=options, subentries=subentries)

    @staticmethod
    @callback
    def async_get_options_flow(config_entry: ConfigEntry) -> OptionsFlow:  # noqa: ARG004 - Home Assistant's signature
        """*Configure*."""
        return WeekheatOptionsFlow()

    @classmethod
    @callback
    def async_get_supported_subentry_types(
        cls,
        config_entry: ConfigEntry,  # noqa: ARG003 - Home Assistant's signature
    ) -> dict[str, type[ConfigSubentryFlow]]:
        """*+ Add room* and a room's *Reconfigure*."""
        return {SUBENTRY_ROOM: RoomFlow}
