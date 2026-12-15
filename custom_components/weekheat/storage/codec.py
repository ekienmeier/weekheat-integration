"""The JSON of Weekheat's store, and its conversion to the domain's dataclasses and back.

The store holds one record per room, by the room's sub-entry id: its plans, week, memory and its
two switches (decisions.md, round 4); the rooms' order (round 8, point 1); and the home's week
with its day types (round 12). A room's plans and week, and the home's week, have the same JSON
in the store and in the frontend's messages, each with a revision that changes whenever they do.
Periods are kept readably, `{"start": "06:00", "temperature": 21}` or `{"start": "22:00",
"off": true}` (round 4, point 5). This is the one place
where that JSON is read and written (guideline A5); this module does not load or save files (see
`store.py`).
"""

import hashlib
import json
from collections.abc import Mapping
from dataclasses import dataclass, field
from datetime import datetime
from typing import Any, NotRequired, TypedDict

from ..domain.card_week import card_room_week
from ..domain.constants import MINUTES_PER_HOUR, OFF_C, USUAL_WORKDAYS
from ..domain.control.memory import RoomMemory
from ..domain.periods import Period
from ..domain.plans import Plan, RoomPlans, RoomWeek
from ..domain.week import DayType, HomeWeek, week_for

REVISION_LENGTH = 16  # the hex digits of a revision: plenty for the few saves of a room or week
ORDER_MINOR_VERSION = 2  # the store's minor version that added the rooms' order
WEEK_MINOR_VERSION = 3  # the store's minor version that added day types and the home's week
# The ids of the two day types a store older than WEEK_MINOR_VERSION is given.
MIGRATED_TYPE_IDS = ("weekday", "weekend")


class PeriodJson(TypedDict):
    """A period as stored."""

    start: str  # its start, "HH:MM"
    temperature: NotRequired[float]  # its temperature in °C; missing for Off
    off: NotRequired[bool]  # true for an Off period


class PlanJson(TypedDict):
    """A plan as stored."""

    id: str  # its id, a ULID (round 4, point 4)
    name: str  # its name
    periods: list[PeriodJson]  # its periods, the first at 00:00
    keywords: NotRequired[list[str]]  # its keywords (since 1.3; missing: none)


class MemoryJson(TypedDict):
    """A room's memory as stored (`RoomMemory`)."""

    applied: dict[str, float]  # the setpoint last applied, by thermostat, in °C
    saved: dict[str, float | None] | None  # the setpoints to give back while held; null: not held
    room_closed: bool  # the room sensor holds the valves closed
    room_switched_at: str | None  # the room sensor's last switch, ISO 8601; null: never


class PlansJson(TypedDict):
    """A room's plans and week, as stored and as the frontend sends and gets them."""

    plans: list[PlanJson]  # its plans, in its order
    day_types: dict[str, str]  # the plan id by the home's day type id
    holiday: str  # the holiday plan's id
    own_weekdays: dict[str, str]  # the plan id by weekday key where the room has its own


class DayTypeJson(TypedDict):
    """A day type as stored."""

    id: str  # its id
    name: str  # its name


class WeekJson(TypedDict):
    """The home's week, as stored and as the frontend sends and gets it."""

    day_types: list[DayTypeJson]  # the day types, in their order
    weekdays: dict[str, str]  # the day type id by weekday key


class RoomJson(PlansJson):
    """A room's record as stored."""

    memory: MemoryJson  # what it remembers between runs
    heating_on: bool  # its heating switch (round 4, point 3)
    scheduled: bool  # its switch *Zeitplan*: false while paused


class StoreJson(TypedDict):
    """The whole store."""

    rooms: dict[str, RoomJson]  # the records, by the room's sub-entry id
    order: list[str]  # the rooms' sub-entry ids in the order they are shown (since 1.2)
    week: NotRequired[WeekJson]  # the home's week (since 1.3; missing until Weekheat starts)


@dataclass(frozen=True)
class RoomRecord:
    """What the store keeps for one room."""

    plans: RoomPlans  # its plans and week
    memory: RoomMemory = field(default_factory=RoomMemory)  # what it remembers between runs
    is_heating_on: bool = True  # its heating switch
    is_scheduled: bool = True  # its switch *Zeitplan*: False while paused


def clock_text(minute: int) -> str:
    """A minute of the day as "HH:MM"."""
    hours, minutes = divmod(minute, MINUTES_PER_HOUR)
    return f"{hours:02d}:{minutes:02d}"


def clock_minute(text: str) -> int:
    """ "HH:MM" (or "HH:MM:SS") as a minute of the day."""
    hours, minutes, *_ = text.split(":")
    return int(hours) * MINUTES_PER_HOUR + int(minutes)


def encode_period(period: Period) -> PeriodJson:
    """A period as stored."""
    if period.is_off:
        return {"start": clock_text(period.start_minute), "off": True}
    return {"start": clock_text(period.start_minute), "temperature": period.temperature_c}


def decode_period(stored: PeriodJson) -> Period:
    """A stored period."""
    if stored.get("off", False):
        return Period(clock_minute(stored["start"]), OFF_C, is_off=True)
    return Period(clock_minute(stored["start"]), float(stored.get("temperature", OFF_C)))


def encode_plan(plan: Plan) -> PlanJson:
    """A plan as stored."""
    periods = [encode_period(period) for period in plan.periods]
    return {
        "id": plan.plan_id,
        "name": plan.name,
        "periods": periods,
        "keywords": list(plan.keywords),
    }


def decode_plan(stored: PlanJson) -> Plan:
    """A stored plan."""
    periods = tuple(decode_period(period) for period in stored["periods"])
    keywords = tuple(str(keyword) for keyword in stored.get("keywords", ()))
    return Plan(stored["id"], stored["name"], periods, keywords)


def encode_memory(memory: RoomMemory) -> MemoryJson:
    """A room's memory as stored."""
    switched_at = memory.room_switched_at
    return {
        "applied": dict(memory.applied_c),
        "saved": None if memory.saved_c is None else dict(memory.saved_c),
        "room_closed": memory.is_room_closed,
        "room_switched_at": None if switched_at is None else switched_at.isoformat(),
    }


def decode_memory(stored: MemoryJson) -> RoomMemory:
    """A stored room memory."""
    switched_at = stored["room_switched_at"]
    return RoomMemory(
        applied_c=dict(stored["applied"]),
        saved_c=None if stored["saved"] is None else dict(stored["saved"]),
        is_room_closed=stored["room_closed"],
        room_switched_at=None if switched_at is None else datetime.fromisoformat(switched_at),
    )


def encode_plans(plans: RoomPlans) -> PlansJson:
    """A room's plans and week as JSON."""
    week = plans.week
    return {
        "plans": [encode_plan(plan) for plan in plans.plans],
        "day_types": dict(week.plan_id_by_day_type),
        "holiday": week.holiday_plan_id,
        "own_weekdays": dict(week.own_weekdays),
    }


def decode_plans(stored: PlansJson) -> RoomPlans:
    """A room's plans and week from JSON."""
    plans = tuple(decode_plan(plan) for plan in stored["plans"])
    week = RoomWeek(dict(stored["day_types"]), stored["holiday"], dict(stored["own_weekdays"]))
    return RoomPlans(plans, week)


def encode_week(week: HomeWeek) -> WeekJson:
    """The home's week as JSON."""
    types: list[DayTypeJson] = [{"id": kind.type_id, "name": kind.name} for kind in week.day_types]
    return {"day_types": types, "weekdays": dict(week.type_id_by_weekday)}


def decode_week(stored: WeekJson) -> HomeWeek:
    """The home's week from JSON."""
    types = tuple(DayType(kind["id"], kind["name"]) for kind in stored["day_types"])
    return HomeWeek(types, dict(stored["weekdays"]))


def revision(value: object) -> str:
    """A short fingerprint of some JSON: it changes whenever the JSON does, so a save made from an
    older state can be refused."""
    text = json.dumps(value, sort_keys=True, ensure_ascii=False)
    return hashlib.sha256(text.encode()).hexdigest()[:REVISION_LENGTH]


def week_revision(week: HomeWeek) -> str:
    """The revision of the home's week."""
    return revision(encode_week(week))


def plans_revision(plans: RoomPlans) -> str:
    """The revision of a room's plans and week."""
    return revision(encode_plans(plans))


def encode_room(record: RoomRecord) -> RoomJson:
    """A room's record as stored."""
    return {
        **encode_plans(record.plans),
        "memory": encode_memory(record.memory),
        "heating_on": record.is_heating_on,
        "scheduled": record.is_scheduled,
    }


def decode_room(stored: RoomJson) -> RoomRecord:
    """A stored room record."""
    return RoomRecord(
        plans=decode_plans(stored),
        memory=decode_memory(stored["memory"]),
        is_heating_on=stored["heating_on"],
        is_scheduled=stored["scheduled"],
    )


def encode_store(
    records: Mapping[str, RoomRecord], order: list[str], week: HomeWeek | None
) -> StoreJson:
    """All records, the rooms' order and the home's week as the store's JSON."""
    rooms = {room_id: encode_room(record) for room_id, record in records.items()}
    stored: StoreJson = {"rooms": rooms, "order": order}
    if week is not None:
        stored["week"] = encode_week(week)
    return stored


def decode_store(stored: StoreJson) -> dict[str, RoomRecord]:
    """The records in the store's JSON, by room."""
    return {room_id: decode_room(room) for room_id, room in stored["rooms"].items()}


def stored_week(stored: StoreJson) -> HomeWeek | None:
    """The home's week in the store's JSON; None if it has none yet."""
    week = stored.get("week")
    return decode_week(week) if week is not None else None


def migrated_room(room: dict[str, Any], week: HomeWeek) -> dict[str, Any]:
    """A room of a store before 1.3 (a working-day plan per weekday and a free-day plan) with its
    week in the home's week (`card_room_week`, Monday to Friday as workdays)."""
    old = (dict(room.pop("week")), str(room.pop("free_day")), str(room["plans"][0]["id"]))
    migrated = card_room_week(old, USUAL_WORKDAYS, week)
    return {
        **room,
        "day_types": dict(migrated.plan_id_by_day_type),
        "holiday": migrated.holiday_plan_id,
        "own_weekdays": dict(migrated.own_weekdays),
    }


def migrate_store(
    minor_version: int, stored: dict[str, Any], type_names: tuple[str, str]
) -> dict[str, Any]:
    """The store's JSON of an older minor version, brought up to date: 1.1 had no order, so the
    rooms keep the order they were stored in; before 1.3 the home had no week, so it gets two day
    types named `type_names` (Monday to Friday, Saturday and Sunday) and every room its week in
    them."""
    if minor_version < ORDER_MINOR_VERSION:
        stored = {**stored, "order": list(stored["rooms"])}
    if minor_version < WEEK_MINOR_VERSION:
        types = (
            DayType(MIGRATED_TYPE_IDS[0], type_names[0]),
            DayType(MIGRATED_TYPE_IDS[1], type_names[1]),
        )
        week = week_for(*types, frozenset(USUAL_WORKDAYS))
        rooms = {key: migrated_room(dict(room), week) for key, room in stored["rooms"].items()}
        stored = {**stored, "rooms": rooms, "week": encode_week(week)}
    return stored
