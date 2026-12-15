"""The store's JSON (storage/codec.py): every record reads back as it was written."""

from dataclasses import replace
from datetime import UTC, datetime

from custom_components.weekheat.domain.constants import OFF_C
from custom_components.weekheat.domain.control.memory import RoomMemory
from custom_components.weekheat.domain.periods import Period
from custom_components.weekheat.domain.plans import (
    STARTER_FREE_DAY,
    STARTER_WORKING_DAY,
    Plan,
    RoomPlans,
)
from custom_components.weekheat.storage.codec import (
    RoomRecord,
    clock_minute,
    clock_text,
    decode_plans,
    decode_store,
    decode_week,
    encode_period,
    encode_plans,
    encode_store,
    encode_week,
    migrate_store,
    plans_revision,
    stored_week,
    week_revision,
)

from ..domain.homes import WEEK, WEEKDAY, room_week

WORKING = Plan("01JF0000000000000000000001", "Werktag", STARTER_WORKING_DAY)  # a plan
# The plan of Wochenende and holidays, with keywords.
FREE = Plan("01JF0000000000000000000002", "Freier Tag", STARTER_FREE_DAY, ("ferien", "krank"))
# A room in the middle of a hold, with everything set.
HELD = RoomRecord(
    plans=RoomPlans(
        (WORKING, FREE), room_week(WORKING.plan_id, FREE.plan_id, {"wed": FREE.plan_id})
    ),
    memory=RoomMemory(
        applied_c={"climate.a": 17.0, "climate.b": 17.0},
        saved_c={"climate.a": 20.0, "climate.b": None},
        is_room_closed=True,
        room_switched_at=datetime(2026, 11, 16, 7, 0, tzinfo=UTC),
    ),
    is_heating_on=False,
    is_scheduled=False,
)


def test_a_record_reads_back_as_it_was() -> None:
    """Encoding and decoding keep every field; a new room's record too."""
    records = {"held": HELD, "new": RoomRecord(HELD.plans)}
    stored = encode_store(records, list(records), WEEK)
    assert (decode_store(stored), stored_week(stored)) == (records, WEEK)
    assert stored_week(encode_store(records, [], None)) is None


def test_periods_are_stored_readably() -> None:
    """Round 4, point 5: "HH:MM" and a temperature, or Off."""
    assert encode_period(Period(360, 21.0)) == {"start": "06:00", "temperature": 21.0}
    assert encode_period(Period(1320, OFF_C, is_off=True)) == {"start": "22:00", "off": True}


def test_clock_texts() -> None:
    """Minutes and "HH:MM" both ways; seconds are ignored."""
    assert clock_text(0) == "00:00"
    assert clock_text(1439) == "23:59"
    assert clock_minute("13:00:00") == 780
    assert clock_minute("06:30") == 390


def test_a_stored_period_without_a_temperature_is_off() -> None:
    """A period stored without a temperature (edited by hand) does not heat."""
    stored = encode_store({"r": RoomRecord(HELD.plans)}, ["r"], None)
    stored["rooms"]["r"]["plans"][0]["periods"][1] = {"start": "06:00"}
    record = decode_store(stored)["r"]
    assert record.plans.plans[0].periods[1].setpoint_c == OFF_C


def test_a_plans_revision_follows_the_plans() -> None:
    """The same plans give the same revision; a renamed plan another one."""
    renamed = replace(HELD.plans.plans[0], name="Anders")
    other = replace(HELD.plans, plans=(renamed, *HELD.plans.plans[1:]))
    assert plans_revision(HELD.plans) == plans_revision(decode_plans(encode_plans(HELD.plans)))
    assert plans_revision(other) != plans_revision(HELD.plans)


def test_the_weeks_revision_follows_the_week() -> None:
    """The same week gives the same revision; a renamed day type another one."""
    renamed = replace(WEEK, day_types=(replace(WEEKDAY, name="Schultag"), *WEEK.day_types[1:]))
    assert week_revision(decode_week(encode_week(WEEK))) == week_revision(WEEK)
    assert week_revision(renamed) != week_revision(WEEK)


def test_a_plan_stored_without_keywords_has_none() -> None:
    """A plan written before 1.3 has no keywords."""
    stored = encode_plans(HELD.plans)
    del stored["plans"][1]["keywords"]
    assert decode_plans(stored).plans[1].keywords == ()


# A room of a store before 1.3: Werktag Monday to Thursday, "kurz" on Friday, the free-day plan.
OLD_ROOM = {
    "plans": [{"id": "werktag"}, {"id": "frei"}, {"id": "kurz"}],
    "week": {"mon": "werktag", "tue": "werktag", "wed": "werktag", "fri": "kurz", "sat": "kurz"},
    "free_day": "frei",
}


def test_a_store_without_an_order_keeps_its_rooms_order() -> None:
    """1.1 had no order: the rooms as stored."""
    old = {"rooms": {"b": OLD_ROOM, "a": OLD_ROOM}}
    assert migrate_store(1, old, ("Wochentag", "Wochenende"))["order"] == ["b", "a"]


def test_a_store_before_1_3_gets_the_week_and_the_rooms_theirs() -> None:
    """Two day types with the names given; each room: the plan most workdays had (a missing
    Thursday had the first plan), its other workdays its own, the free-day plan on the weekend
    and on holidays (Saturday's working-day plan never applied)."""
    migrated = migrate_store(2, {"rooms": {"r": OLD_ROOM}, "order": ["r"]}, ("Wt", "We"))
    week = decode_week(migrated["week"])
    assert [kind.name for kind in week.day_types] == ["Wt", "We"]
    room = migrated["rooms"]["r"]
    assert room["day_types"] == {"weekday": "werktag", "weekend": "frei"}
    assert (room["holiday"], room["own_weekdays"]) == ("frei", {"fri": "kurz"})
    assert "week" not in room
    assert "free_day" not in room
    assert migrate_store(3, {"rooms": {}, "order": []}, ("Wt", "We")) == {"rooms": {}, "order": []}
