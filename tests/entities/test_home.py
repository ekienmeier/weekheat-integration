"""The home device "Weekheat": *Heute*, *Morgen*, their reasons and the calendar (sensor.py,
calendar.py; decisions.md, round 2, points 6 and 7)."""

from datetime import datetime, timedelta

from homeassistant.components.calendar import DATA_COMPONENT, CalendarEntity
from homeassistant.helpers import device_registry as dr
from homeassistant.helpers import entity_registry as er

from ..runtime.home import EXCEPTIONS, FAMILY, MONDAY, START, Home

TODAY = "sensor.weekheat_today"  # *Heute* (entity ids in English, the tests' language)
TOMORROW = "sensor.weekheat_tomorrow"  # *Morgen*
REASON_TODAY = "sensor.weekheat_reason_today"  # *Grund heute*
REASON_TOMORROW = "sensor.weekheat_reason_tomorrow"  # *Grund morgen*
CALENDAR = "calendar.weekheat"  # the calendar "Weekheat"
TUESDAY = MONDAY + timedelta(days=1)  # the second day


def shown(home: Home, entity_id: str) -> str:
    """An entity's state."""
    state = home.hass.states.get(entity_id)
    assert state is not None
    return state.state


def calendar(home: Home) -> CalendarEntity:
    """The calendar "Weekheat" itself."""
    entity = home.hass.data[DATA_COMPONENT].get_entity(CALENDAR)
    assert entity is not None
    return entity


async def summaries(home: Home, start: datetime, end: datetime) -> list[str]:
    """The calendar's events in a span of time, as their summaries."""
    events = await calendar(home).async_get_events(home.hass, start, end)
    return [event.summary for event in events]


async def test_an_ordinary_week_starts_with_two_working_days(home: Home) -> None:
    """Monday and Tuesday: normal days, named by their day type."""
    await home.start()
    assert (shown(home, TODAY), shown(home, REASON_TODAY)) == ("normal", "Wochentag")
    assert (shown(home, TOMORROW), shown(home, REASON_TOMORROW)) == ("normal", "Wochentag")
    assert shown(home, CALENDAR) == "on"
    found = await summaries(home, START, START + timedelta(days=7))
    assert found[4:7] == ["Wochentag", "Wochenende", "Wochenende"]


async def test_the_days_show_why_they_are_special(home: Home) -> None:
    """An exception with a note today, a holiday tomorrow; a normal day shows just its type."""
    home.all_day(EXCEPTIONS, "Freier Tag – Christtag", MONDAY)
    home.holidays.add(TUESDAY)
    await home.start()
    assert (shown(home, TODAY), shown(home, REASON_TODAY)) == ("exception", "Christtag")
    assert (shown(home, TOMORROW), shown(home, REASON_TOMORROW)) == ("holiday", "Public holiday")
    found = await summaries(home, START, START + timedelta(days=3))
    assert found[:3] == ["Exception · Christtag", "Public holiday", "Wochentag"]


async def test_a_keywords_plan_shows_in_the_calendar(home: Home) -> None:
    """A title with Bad's keyword "schulfrei" makes a keyword day and Bad's plan the keyword's;
    a title with no room's keyword changes nothing; in German."""
    home.hass.config.language = "de"
    home.all_day(FAMILY, "Schulfrei!", MONDAY)
    home.all_day(FAMILY, "Homeoffice", TUESDAY)
    await home.start()
    assert shown(home, "sensor.weekheat_heute") == "keyword"
    assert shown(home, "sensor.weekheat_grund_heute") == "Schulfrei!"
    assert shown(home, "sensor.weekheat_grund_morgen") == "Wochentag"
    found = await summaries(home, START, START + timedelta(days=1))
    assert found == ["Stichwort · Schulfrei!", "Wochentag"]
    assert shown(home, "sensor.bad_plan_heute") == "Freier Tag"


async def test_the_days_follow_a_new_exception(home: Home) -> None:
    """An exception added at 05:05 shows after the next decision, at 05:15."""
    await home.start()
    home.all_day(EXCEPTIONS, "Freier Tag", MONDAY)
    await home.at("05:16")
    assert (shown(home, TODAY), shown(home, REASON_TODAY)) == ("exception", "Freier Tag")


async def test_the_home_is_a_service_device(home: Home) -> None:
    """One device "Weekheat" with the day sensors and the calendar, on the entry itself."""
    entry = await home.start()
    entity = er.async_get(home.hass).async_get(CALENDAR)
    assert entity is not None
    assert (entity.unique_id, entity.config_subentry_id) == (f"{entry.entry_id}_days", None)
    device = dr.async_get(home.hass).async_get(entity.device_id or "")
    assert device is not None
    assert (device.name, device.entry_type) == ("Weekheat", dr.DeviceEntryType.SERVICE)
