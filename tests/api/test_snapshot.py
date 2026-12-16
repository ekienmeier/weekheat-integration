"""`weekheat/subscribe`: the snapshot, now and after every change (api/snapshot.py,
api/subscription.py; decisions.md, round 7, point 2)."""

import json
from datetime import timedelta
from pathlib import Path

from homeassistant.util import dt as dt_util
from pytest_homeassistant_custom_component.common import async_fire_time_changed

from custom_components.weekheat.api.subscription import SEND_DELAY_SECONDS
from custom_components.weekheat.runtime.days import DAYS_AHEAD

from ..runtime.home import EXCEPTIONS, FAMILY, MONDAY, Home
from .conftest import ClientMaker

FIXTURES = Path(__file__).parents[2] / "frontend" / "tests" / "fixtures"  # for the frontend's tests


async def gather(home: Home) -> None:
    """Let the subscription's gathering time pass."""
    home.freezer.tick(timedelta(seconds=SEND_DELAY_SECONDS * 2))
    async_fire_time_changed(home.hass, dt_util.now())
    await home.settle()


async def test_the_snapshot_has_the_days_and_limits(home: Home, admin: ClientMaker) -> None:
    """14 days from today, each with every room's plan; the limits; the version; who the user is;
    the home's week."""
    await home.start()
    found = await (await admin()).subscribe()
    assert (found["version"], found["running"], found["is_admin"]) == ("0.0.0", True, True)
    assert found["limits"] == {"min_c": 5.0, "max_c": 30.0, "step_c": 0.5, "off_c": 5.0}
    assert len(found["days"]) == DAYS_AHEAD
    assert found["days"][0]["date"] == MONDAY.isoformat()
    monday = found["days"][0]
    assert (monday["label"]["reason"], monday["label"]["day_type"]) == ("normal", "Wochentag")
    assert [room["reason"] for room in monday["rooms"]] == ["day_type"]
    assert [kind["name"] for kind in found["week"]["day_types"]] == ["Wochentag", "Wochenende"]
    assert len(found["week_revision"]) == 16


async def test_the_snapshot_has_the_rooms(home: Home, admin: ClientMaker) -> None:
    """Bad with its entities, status, today's plan, next change, plans and revision."""
    await home.start()
    [bad] = (await (await admin()).subscribe())["rooms"]
    assert (bad["id"], bad["name"], bad["imported"], bad["scheduled"]) == (
        "bad",
        "Bad",
        False,
        True,
    )
    assert bad["now"]["status"]["state"] == "plan"
    assert bad["now"]["next_change"]["at"].startswith(MONDAY.isoformat())
    assert bad["plans"]["plans"][0]["name"] == bad["now"]["plan_today"]
    assert len(bad["revision"]) == 16


async def test_a_room_names_its_entities(home: Home, user: ClientMaker) -> None:
    """The entities the frontend acts on, by their entity ids."""
    await home.start()
    [bad] = (await (await user()).subscribe())["rooms"]
    assert bad["entities"] == {
        "climate": "climate.bad",
        "schedule": "switch.bad_schedule",
        "back_to_plan": "button.bad_back_to_plan",
    }


async def test_a_change_sends_a_new_snapshot(home: Home, admin: ClientMaker) -> None:
    """A new exception in the calendar: after the gathering time, a snapshot with the holiday."""
    await home.start()
    client = await admin()
    await client.subscribe()
    home.all_day(EXCEPTIONS, "Freier Tag", MONDAY)
    entry = home.entry
    assert entry is not None
    await entry.runtime_data.keeper.async_refresh()
    await gather(home)
    found = await client.snapshot()
    monday = found["days"][0]
    assert (monday["label"]["reason"], monday["exception"]["kind"]) == ("exception", "holiday")


async def test_the_snapshot_has_the_settings(home: Home, user: ClientMaker) -> None:
    """What is set in *Configure*, entities by their names; every user gets it (round 14)."""
    await home.start()
    found = (await (await user()).subscribe())["settings"]
    calendar = home.hass.states.get(EXCEPTIONS)
    assert calendar is not None
    assert found["exceptions_calendar"] == calendar.name
    assert (found["holiday_calendar"], len(found["keyword_calendars"])) == (None, 1)
    assert (found["exercise_weekday"], found["exercise_time"]) == ("sun", "13:00")


async def test_without_options_the_settings_are_empty(home: Home, user: ClientMaker) -> None:
    """Not configured yet: no calendars, no Workday sensor, no valve exercise."""
    await home.start(options=False)
    found = (await (await user()).subscribe())["settings"]
    assert found["exceptions_calendar"] is None
    assert (found["workday_sensor"], found["keyword_calendars"]) == (None, [])
    assert found["exercise_weekday"] is None


async def test_a_user_is_no_administrator(home: Home, user: ClientMaker) -> None:
    """Every user may subscribe; the snapshot says who is no administrator."""
    await home.start()
    found = await (await user()).subscribe()
    assert found["is_admin"] is False
    assert found["rooms"][0]["id"] == "bad"


async def test_stopping_and_starting_send_a_snapshot_each(home: Home, admin: ClientMaker) -> None:
    """Unloaded: a snapshot without rooms; loaded again: one with them."""
    entry = await home.start()
    client = await admin()
    await client.subscribe()
    found = []
    for change in (home.hass.config_entries.async_unload, home.hass.config_entries.async_setup):
        assert await change(entry.entry_id)
        await gather(home)
        found.append(await client.snapshot())
    assert [(each["running"], len(each["rooms"])) for each in found] == [(False, 0), (True, 1)]


async def test_unsubscribing_stops_the_snapshots(home: Home, admin: ClientMaker) -> None:
    """After unsubscribing, a change sends nothing."""
    await home.start()
    client = await admin()
    await client.subscribe()
    await client.result("unsubscribe_events", subscription=client.subscription)
    entry = home.entry
    assert entry is not None
    entry.runtime_data.rooms["bad"].notify()
    await gather(home)
    await client.ws.send_json_auto_id({"type": "ping"})
    assert (await client.ws.receive_json())["type"] == "pong"  # and no snapshot before it


async def test_the_frontend_gets_examples_of_the_snapshot(home: Home, admin: ClientMaker) -> None:
    """The snapshot as the frontend's contract test reads it (guideline F9); a changed shape
    rewrites the example, which must then be committed. Tuesday has an exception, Wednesday a
    keyword."""
    home.all_day(EXCEPTIONS, "Plan: Homeoffice – Arzt", MONDAY + timedelta(days=1))
    home.all_day(FAMILY, "Schulfrei", MONDAY + timedelta(days=2))
    await home.start()
    found = {**await (await admin()).subscribe(), "version": "example"}  # the same every release
    text = json.dumps(found, indent=2, ensure_ascii=False) + "\n"
    path = FIXTURES / "snapshot.json"
    old = path.read_text(encoding="utf-8") if path.exists() else None
    if old != text:
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_text(text, encoding="utf-8")
    assert old == text, f"{path} was rewritten: commit it"


async def test_without_weekheat_there_is_nothing_to_subscribe(
    home: Home, admin: ClientMaker
) -> None:
    """Weekheat removed: `not_running`."""
    entry = await home.start()
    assert await home.hass.config_entries.async_remove(entry.entry_id)
    assert await (await admin()).error("weekheat/subscribe") == "not_running"
