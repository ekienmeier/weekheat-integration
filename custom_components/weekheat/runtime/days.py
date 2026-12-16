"""The day keeper: today and the next days, decided, and decided again when they may change.

Decides DAYS_AHEAD days from today (decisions.md, round 5, point 1) at setup, at midnight, every
15 minutes and when asked (an exception, the home's week or a plan's keywords changed), and tells
its listeners (the rooms) when a decision changed. Without day settings (before *Configure*) the
home's week alone decides. This module writes nothing; the rules are `domain/days.py`'s.
"""

from collections.abc import Callable
from datetime import date, timedelta
from typing import Final

from homeassistant.core import CALLBACK_TYPE, HomeAssistant, callback
from homeassistant.helpers.event import async_track_time_change
from homeassistant.util import dt as dt_util

from ..domain.constants import USUAL_WORKDAYS
from ..domain.days import Day, DaySettings, DaySources, decide_day
from ..domain.week import HomeWeek
from ..storage.settings import DayOptions
from .day_sources import calendars, is_workday, read_events, workdays

DAYS_AHEAD: Final = 14  # today and the next 13 days (round 5, point 1; round 7, point 8)
REFRESH_MINUTES: Final = (0, 15, 30, 45)  # the minutes of every hour at which the days are decided
REFRESH_SECOND: Final = 5  # the second of those minutes, after the calendars' own updates


class DayKeeper:
    """The decided days of the home."""

    def __init__(
        self,
        hass: HomeAssistant,
        options: DayOptions | None,
        home: Callable[[], tuple[HomeWeek, tuple[str, ...]]],
    ) -> None:
        """A keeper for the day settings `options` (None: not configured yet); `home` gives the
        home's week and every room's keywords as they are now."""
        self._hass = hass  # Home Assistant
        self._options = options  # the day settings; None: the home's week alone decides
        self._home = home  # the home's week and the rooms' keywords now
        self._days: tuple[Day, ...] = ()  # the days decided last, from today on
        self._listeners: list[Callable[[], None]] = []  # told when a decision changed

    @property
    def options(self) -> DayOptions | None:
        """The day settings; None: not configured yet."""
        return self._options

    @property
    def exceptions_calendar(self) -> str | None:
        """The calendar with the exceptions; None if there is none."""
        return self._options.exceptions_calendar if self._options else None

    def settings(self) -> DaySettings:
        """The day decision's settings now (the home's week alone without options)."""
        week, keywords = self._home()
        if self._options is None:
            return DaySettings(week, workdays=frozenset(USUAL_WORKDAYS))
        return self._options.day_settings(workdays(self._hass, self._options), week, keywords)

    @property
    def week(self) -> HomeWeek:
        """The home's week now."""
        return self._home()[0]

    def day(self, day: date) -> Day:
        """The decision for a date: the decided one, else by the home's week alone."""
        found = next((decided for decided in self._days if decided.day == day), None)
        return found or decide_day(DaySources(day, is_workday=None), self.settings())

    def days_from(self, first: date) -> list[Day]:
        """The decided days from a date on; at least that date's."""
        found = [decided for decided in self._days if decided.day >= first]
        return found if found and found[0].day == first else [self.day(first)]

    async def async_decide(self, first: date, count: int) -> list[Day]:
        """Decide `count` days from `first` on, reading the sources now."""
        last = first + timedelta(days=count - 1)
        options = self._options
        if options is None:
            return [self.day(first + timedelta(days=offset)) for offset in range(count)]
        events = await read_events(self._hass, calendars(self._hass, options), first, last)
        settings = self.settings()
        decided = []
        for offset in range(count):
            day = first + timedelta(days=offset)
            sources = DaySources(day, await is_workday(self._hass, options, day), events)
            decided.append(decide_day(sources, settings))
        return decided

    async def async_refresh(self) -> None:
        """Decide the days ahead again; tell the listeners if a decision changed."""
        days = tuple(await self.async_decide(dt_util.now().date(), DAYS_AHEAD))
        if days == self._days:
            return
        self._days = days
        for listener in list(self._listeners):
            listener()

    def add_listener(self, listener: Callable[[], None]) -> CALLBACK_TYPE:
        """Tell `listener` whenever a decision changed; returns what stops it."""
        self._listeners.append(listener)
        return lambda: self._listeners.remove(listener)

    def start(self) -> CALLBACK_TYPE:
        """Decide again at midnight and every 15 minutes; returns what stops it."""

        @callback
        def refresh(_now: object) -> None:
            """Decide again, in the background."""
            self._hass.async_create_background_task(self.async_refresh(), "weekheat days")

        return async_track_time_change(
            self._hass, refresh, minute=REFRESH_MINUTES, second=REFRESH_SECOND
        )
