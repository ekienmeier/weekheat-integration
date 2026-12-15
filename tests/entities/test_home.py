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
    """Monday and Tuesday: working days, because they are weekdays."""
    await home.start()
    assert (shown(home, TODAY), shown(home, REASON_TODAY)) == ("working_day", "Weekday")
    assert (shown(home, TOMORROW), shown(home, REASON_TOMORROW)) == ("working_day", "Weekday")
    assert shown(home, CALENDAR) == "on"
    assert await summaries(home, START, START + timedelta(days=2)) == ["Working day"] * 3


async def test_the_days_show_why_they_are_free(home: Home) -> None:
    """An exception with a note today, a holiday tomorrow, the weekend in the calendar."""
    home.all_day(EXCEPTIONS, "Freier Tag – Christtag", MONDAY)
    home.holidays.add(TUESDAY)
    await home.start()
    assert (shown(home, TODAY), shown(home, REASON_TODAY)) == ("free_day", "Christtag")
    assert (shown(home, TOMORROW), shown(home, REASON_TOMORROW)) == ("free_day", "Public holiday")
    found = await summaries(home, START, START + timedelta(days=7))
    assert found[:2] == ["Free day · Christtag", "Free day · Public holiday"]
    assert found[5:7] == ["Free day · Weekend"] * 2


async def test_a_keywords_plan_shows_in_the_calendar(home: Home) -> None:
    """Homeoffice in the family calendar: a working day with the plan Homeoffice, in German."""
    home.hass.config.language = "de"
    home.all_day(FAMILY, "Homeoffice", MONDAY)
    await home.start()
    assert shown(home, "sensor.weekheat_grund_heute") == "Homeoffice"
    assert shown(home, "sensor.weekheat_grund_morgen") == "Wochentag"
    assert await summaries(home, START, START + timedelta(hours=1)) == ["Werktag · Homeoffice"]
    assert shown(home, "sensor.bad_plan_heute") == "Werktag"  # Bad has no plan Homeoffice


async def test_the_days_follow_a_new_exception(home: Home) -> None:
    """An exception added at 05:05 shows after the next decision, at 05:15."""
    await home.start()
    home.all_day(EXCEPTIONS, "Freier Tag", MONDAY)
    await home.at("05:16")
    assert (shown(home, TODAY), shown(home, REASON_TODAY)) == ("free_day", "Exception")


async def test_the_home_is_a_service_device(home: Home) -> None:
    """One device "Weekheat" with the day sensors and the calendar, on the entry itself."""
    entry = await home.start()
    entity = er.async_get(home.hass).async_get(CALENDAR)
    assert entity is not None
    assert (entity.unique_id, entity.config_subentry_id) == (f"{entry.entry_id}_days", None)
    device = dr.async_get(home.hass).async_get(entity.device_id or "")
    assert device is not None
    assert (device.name, device.entry_type) == ("Weekheat", dr.DeviceEntryType.SERVICE)
