"""Repairs issues for entities Weekheat is set up with but Home Assistant no longer knows.

An entity of the day settings (Workday, the calendars) or of a room (thermostats, windows, room
sensor) without a state once Home Assistant runs gets an issue in Settings → Repairs; the room
keeps running without it (decisions.md, round 2, point 8 and round 5, point 6). The issue goes
away when the entity is back, at the latest with the next check every 15 minutes, and when
Weekheat is unloaded (guideline H3).
"""

from collections.abc import Callable, Iterable
from dataclasses import dataclass
from typing import Final

from homeassistant.core import CALLBACK_TYPE, HomeAssistant, callback
from homeassistant.helpers import issue_registry as ir
from homeassistant.helpers.event import async_track_time_change
from homeassistant.helpers.start import async_at_started

from ..const import DOMAIN
from ..domain.room import RoomConfig
from ..storage.settings import DayOptions
from .days import REFRESH_MINUTES

ROOM_ISSUE: Final = "missing_room_entity"  # the issue of a room's entity
DAY_ISSUE: Final = "missing_day_entity"  # the issue of an entity of the day settings
CHECK_SECOND: Final = 50  # the second of the 15-minute check: after the rooms' runs


@dataclass(frozen=True)
class Needed:
    """An entity Weekheat is set up with."""

    entity_id: str  # the entity
    room_name: str | None  # the room that uses it; None: the day settings

    @property
    def issue_id(self) -> str:
        """The id of its issue: one per entity and user."""
        return f"missing_{self.room_name or 'days'}_{self.entity_id}"


def day_entities(options: DayOptions | None) -> list[Needed]:
    """The entities of the day settings."""
    if options is None:
        return []
    found = [options.workday_sensor, options.exceptions_calendar, options.holiday_calendar]
    entity_ids = [*filter(None, found), *options.keyword_calendars]
    return [Needed(entity_id, None) for entity_id in entity_ids]


def room_entities(config: RoomConfig) -> list[Needed]:
    """The entities of a room."""
    entity_ids = [*config.thermostats, *config.windows, *filter(None, [config.room_sensor])]
    return [Needed(entity_id, config.name) for entity_id in entity_ids]


def needed_entities(options: DayOptions | None, rooms: Iterable[RoomConfig]) -> list[Needed]:
    """Every entity Weekheat is set up with."""
    return [*day_entities(options), *(item for room in rooms for item in room_entities(room))]


def create_issue(hass: HomeAssistant, needed: Needed) -> None:
    """Report a missing entity in Repairs."""
    room = needed.room_name
    ir.async_create_issue(
        hass,
        DOMAIN,
        needed.issue_id,
        is_fixable=False,
        severity=ir.IssueSeverity.WARNING,
        translation_key=DAY_ISSUE if room is None else ROOM_ISSUE,
        translation_placeholders={"entity": needed.entity_id, "room": room or ""},
    )


@callback
def check_entities(hass: HomeAssistant, needed: Iterable[Needed]) -> None:
    """Report the missing entities, and withdraw the reports of those that are back."""
    for item in needed:
        if hass.states.get(item.entity_id) is None:
            create_issue(hass, item)
        else:
            ir.async_delete_issue(hass, DOMAIN, item.issue_id)


def start_checks(hass: HomeAssistant, needed: list[Needed]) -> CALLBACK_TYPE:
    """Check the entities once Home Assistant runs and every 15 minutes; what is returned stops
    the checks and withdraws every report."""

    def withdraw() -> None:
        """Withdraw every report."""
        for item in needed:
            ir.async_delete_issue(hass, DOMAIN, item.issue_id)

    return start_repeating(hass, lambda: check_entities(hass, needed), withdraw)


def start_repeating(
    hass: HomeAssistant, check: Callable[[], None], withdraw: Callable[[], None]
) -> CALLBACK_TYPE:
    """Run a check once Home Assistant runs and every 15 minutes; what is returned stops it and
    calls `withdraw`."""

    run = callback(lambda _now: check())  # the check, whatever starts it
    stops = [
        async_at_started(hass, run),
        async_track_time_change(hass, run, minute=REFRESH_MINUTES, second=CHECK_SECOND),
    ]

    @callback
    def stop() -> None:
        """Stop the checks and withdraw the reports."""
        for each in stops:
            each()
        withdraw()

    return stop
