"""The commands that change things: plans, the rooms' order and exceptions (api/commands.py;
decisions.md, round 7, point 3; round 8, point 1; guideline H8)."""

from datetime import timedelta
from typing import Any

import pytest

from custom_components.weekheat.domain.exceptions import parse_exception

from ..runtime.home import EXCEPTIONS, MONDAY, SUBENTRIES, Home
from .calendar import async_add_writable
from .client import Client
from .conftest import ClientMaker

TUESDAY = MONDAY + timedelta(days=1)  # a working day


async def saved(client: Client) -> tuple[dict[str, Any], str]:
    """Bad's plans and revision as the snapshot has them."""
    bad = (await client.subscribe())["rooms"][0]
    return bad["plans"], bad["revision"]


async def test_an_administrator_saves_plans(home: Home, admin: ClientMaker) -> None:
    """Saved plans are stored, the room runs on them and the answer has their new revision."""
    await home.start()
    client = await admin()
    plans, revision = await saved(client)
    plans["plans"][0]["periods"][1]["temperature"] = 22.0
    answer = await client.result(
        "weekheat/plans/save", room_id="bad", revision=revision, plans=plans
    )
    assert answer["revision"] != revision
    record = home.entry.runtime_data.rooms["bad"].record() if home.entry else None
    assert record is not None
    assert record.plans.plans[0].periods[1].temperature_c == 22.0


async def test_plans_saved_meanwhile_are_kept(home: Home, admin: ClientMaker) -> None:
    """A save from an old revision is refused: `plans_changed`."""
    await home.start()
    client = await admin()
    plans, revision = await saved(client)
    plans["plans"][0]["name"] = "Arbeit"
    await client.result("weekheat/plans/save", room_id="bad", revision=revision, plans=plans)
    error = await client.error("weekheat/plans/save", room_id="bad", revision=revision, plans=plans)
    assert error == "plans_changed"


async def test_invalid_plans_are_refused(home: Home, admin: ClientMaker) -> None:
    """Plans `plans_problems` finds fault with: `plans_invalid`; an unknown room: `unknown_room`."""
    await home.start()
    client = await admin()
    plans, revision = await saved(client)
    plans["holiday"] = "nowhere"
    save = "weekheat/plans/save"
    assert (
        await client.error(save, room_id="bad", revision=revision, plans=plans) == "plans_invalid"
    )
    assert await client.error(save, room_id="nix", revision=revision, plans=plans) == "unknown_room"


async def test_only_administrators_change_plans_and_order(
    home: Home, admin: ClientMaker, user: ClientMaker
) -> None:
    """A user who is no administrator: `unauthorized` (guideline H8)."""
    await home.start()
    plans, revision = await saved(await admin())
    client = await user()
    save = await client.error("weekheat/plans/save", room_id="bad", revision=revision, plans=plans)
    order = await client.error("weekheat/rooms/order", room_ids=["bad"])
    assert (save, order) == ("unauthorized", "unauthorized")


async def test_the_rooms_order_is_stored(home: Home, admin: ClientMaker) -> None:
    """An order naming every room once is stored and sent; any other: `invalid_order`."""
    kueche = {**SUBENTRIES[0], "title": "Küche", "subentry_id": "kueche"}
    SUBENTRIES.append(kueche)
    try:
        await home.start()
    finally:
        SUBENTRIES.remove(kueche)
    client = await admin()
    assert [room["id"] for room in (await client.subscribe())["rooms"]] == ["bad", "kueche"]
    await client.result("weekheat/rooms/order", room_ids=["kueche", "bad"])
    assert await client.error("weekheat/rooms/order", room_ids=["bad"]) == "invalid_order"
    assert home.entry is not None
    assert home.entry.runtime_data.store.room_ids() == ["kueche", "bad"]


async def test_not_running_refuses_changes(home: Home, admin: ClientMaker) -> None:
    """While Weekheat is unloaded: `not_running`."""
    entry = await home.start()
    client = await admin()
    plans, revision = await saved(client)
    assert await home.hass.config_entries.async_unload(entry.entry_id)
    save = await client.error("weekheat/plans/save", room_id="bad", revision=revision, plans=plans)
    order = await client.error("weekheat/rooms/order", room_ids=["bad"])
    when = MONDAY.isoformat()
    exception = await client.error("weekheat/exception/set", date=when, exception=None)
    assert (save, order, exception) == ("not_running", "not_running", "not_running")


@pytest.mark.parametrize(
    ("sent", "title"),
    [
        ({"kind": "holiday", "note": "Christtag"}, "Holiday – Christtag"),
        ({"kind": "week"}, "Like the week"),
        ({"kind": "day_type", "name": "Wochenende"}, "Day: Wochenende"),
        ({"kind": "plan", "name": "Homeoffice", "note": " "}, "Plan: Homeoffice"),
    ],
)
async def test_every_user_sets_an_exception(
    home: Home, user: ClientMaker, sent: dict[str, Any], title: str
) -> None:
    """The exception replaces the day's earlier one in the calendar, and the day is decided
    again at once."""
    await async_add_writable(home)
    home.all_day(EXCEPTIONS, "Freier Tag", TUESDAY)
    await home.start()
    client = await user()
    await client.result("weekheat/exception/set", date=TUESDAY.isoformat(), exception=sent)
    assert [event["summary"] for event in home.events[EXCEPTIONS]] == [title]
    day = (await client.subscribe())["days"][1]
    assert day["label"]["reason"] == "exception"
    assert day["exception"]["kind"] == sent["kind"]


async def test_an_exception_is_removed(home: Home, user: ClientMaker) -> None:
    """`null` removes the day's exception and leaves other events alone."""
    calendar = await async_add_writable(home)
    home.all_day(EXCEPTIONS, "Freier Tag", TUESDAY)
    home.all_day(EXCEPTIONS, "Geburtstag", TUESDAY)
    await home.start()
    await (await user()).result("weekheat/exception/set", date=TUESDAY.isoformat(), exception=None)
    assert [event["summary"] for event in calendar.events] == ["Geburtstag"]
    assert parse_exception("Geburtstag") is None


async def test_an_exception_over_days_is_left_alone(home: Home, admin: ClientMaker) -> None:
    """An exception over several days: `several_days`; nothing is written."""
    await async_add_writable(home)
    home.events[EXCEPTIONS].append(
        {
            "start": MONDAY.isoformat(),
            "end": (MONDAY + timedelta(days=3)).isoformat(),
            "summary": "Freier Tag – Urlaub",
        }
    )
    await home.start()
    when = TUESDAY.isoformat()
    error = await (await admin()).error("weekheat/exception/set", date=when, exception=None)
    assert error == "several_days"
    assert len(home.events[EXCEPTIONS]) == 1


async def test_a_calendar_that_cannot_be_written(home: Home, admin: ClientMaker) -> None:
    """The home's exceptions calendar is only a state: `no_calendar`."""
    await home.start()
    when = TUESDAY.isoformat()
    error = await (await admin()).error("weekheat/exception/set", date=when, exception=None)
    assert error == "no_calendar"


async def test_a_calendar_without_writing(home: Home, admin: ClientMaker) -> None:
    """A calendar that cannot create and delete events: `read_only`."""
    calendar = await async_add_writable(home)
    calendar._attr_supported_features = None  # a calendar that only reads
    await home.start()
    when = TUESDAY.isoformat()
    error = await (await admin()).error("weekheat/exception/set", date=when, exception=None)
    assert error == "read_only"


async def home_office_friday(admin: ClientMaker) -> tuple[dict[str, Any], str]:
    """The home's week with a new day type "Home Office" on Friday, and its revision."""
    found = await (await admin()).subscribe()
    week = found["week"]
    week["day_types"].append({"id": "ho", "name": "Home Office"})
    week["weekdays"]["fri"] = "ho"
    return week, found["week_revision"]


async def test_an_administrator_saves_the_week(home: Home, admin: ClientMaker) -> None:
    """A new day type on Friday: stored, Bad uses its plan of the first type for it, the days
    show it; an old revision: `week_changed`; a type without a name: `week_invalid`."""
    await home.start()
    week, revision = await home_office_friday(admin)
    client = await admin()
    answer = await client.result("weekheat/week/save", revision=revision, week=week)
    assert answer["revision"] != revision
    by_type = (await saved(client))[0]["day_types"]
    assert by_type["ho"] == by_type[week["day_types"][0]["id"]]
    save = "weekheat/week/save"
    assert await client.error(save, revision=revision, week=week) == "week_changed"
    week["day_types"][2]["name"] = " "
    assert await client.error(save, revision=answer["revision"], week=week) == "week_invalid"
    friday = (await (await admin()).subscribe())["days"][4]
    assert friday["label"]["day_type"] == "Home Office"


async def test_only_administrators_change_the_week(
    home: Home, admin: ClientMaker, user: ClientMaker
) -> None:
    """A user who is no administrator: `unauthorized`; while unloaded: `not_running`."""
    entry = await home.start()
    found = await (await admin()).subscribe()
    client = await user()
    save = "weekheat/week/save"
    sent = {"revision": found["week_revision"], "week": found["week"]}
    assert await client.error(save, **sent) == "unauthorized"
    assert await home.hass.config_entries.async_unload(entry.entry_id)
    assert await (await admin()).error(save, **sent) == "not_running"
