"""The JSON of Weekheat's store, and its conversion to the domain's dataclasses and back.

The store holds one record per room, by the room's sub-entry id: its plans, week, memory and its
two switches (decisions.md, round 4); and the rooms' order (round 8, point 1). A room's plans and
week have the same JSON in the store and in the frontend's messages, with a revision that changes
whenever they do. Periods are kept readably, `{"start": "06:00",
"temperature": 21}` or `{"start": "22:00", "off": true}` (round 4, point 5). This is the one place
where that JSON is read and written (guideline A5); this module does not load or save files (see
`store.py`).
"""

import hashlib
import json
from collections.abc import Mapping
from dataclasses import dataclass, field
from datetime import datetime
from typing import Any, NotRequired, TypedDict

from ..domain.constants import MINUTES_PER_HOUR, OFF_C
from ..domain.control.memory import RoomMemory
from ..domain.periods import Period
from ..domain.plans import Plan, RoomPlans, Week

REVISION_LENGTH = 16  # the hex digits of a plans revision: plenty for one room's few saves
ORDER_MINOR_VERSION = 2  # the store's minor version that added the rooms' order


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


class MemoryJson(TypedDict):
    """A room's memory as stored (`RoomMemory`)."""

    applied: dict[str, float]  # the setpoint last applied, by thermostat, in °C
    saved: dict[str, float | None] | None  # the setpoints to give back while held; null: not held
    room_closed: bool  # the room sensor holds the valves closed
    room_switched_at: str | None  # the room sensor's last switch, ISO 8601; null: never


class PlansJson(TypedDict):
    """A room's plans and week, as stored and as the frontend sends and gets them."""

    plans: list[PlanJson]  # its plans, in its order
    week: dict[str, str]  # the plan id for a working day, by weekday key
    free_day: str  # the free-day plan's id


class RoomJson(PlansJson):
    """A room's record as stored."""

    memory: MemoryJson  # what it remembers between runs
    heating_on: bool  # its heating switch (round 4, point 3)
    scheduled: bool  # its switch *Zeitplan*: false while paused


class StoreJson(TypedDict):
    """The whole store."""

    rooms: dict[str, RoomJson]  # the records, by the room's sub-entry id
    order: list[str]  # the rooms' sub-entry ids in the order they are shown (since 1.2)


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
    return {"id": plan.plan_id, "name": plan.name, "periods": periods}


def decode_plan(stored: PlanJson) -> Plan:
    """A stored plan."""
    periods = tuple(decode_period(period) for period in stored["periods"])
    return Plan(stored["id"], stored["name"], periods)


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
        "week": dict(week.plan_id_by_weekday),
        "free_day": week.free_day_plan_id,
    }


def decode_plans(stored: PlansJson) -> RoomPlans:
    """A room's plans and week from JSON."""
    plans = tuple(decode_plan(plan) for plan in stored["plans"])
    return RoomPlans(plans, Week(dict(stored["week"]), free_day_plan_id=stored["free_day"]))


def plans_revision(plans: RoomPlans) -> str:
    """A short fingerprint of a room's plans and week: it changes whenever they do, so a save made
    from an older state can be refused."""
    text = json.dumps(encode_plans(plans), sort_keys=True, ensure_ascii=False)
    return hashlib.sha256(text.encode()).hexdigest()[:REVISION_LENGTH]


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


def encode_store(records: Mapping[str, RoomRecord], order: list[str]) -> StoreJson:
    """All records and the rooms' order as the store's JSON."""
    rooms = {room_id: encode_room(record) for room_id, record in records.items()}
    return {"rooms": rooms, "order": order}


def decode_store(stored: StoreJson) -> dict[str, RoomRecord]:
    """The records in the store's JSON, by room."""
    return {room_id: decode_room(room) for room_id, room in stored["rooms"].items()}


def migrate_store(minor_version: int, stored: dict[str, Any]) -> dict[str, Any]:
    """The store's JSON of an older minor version, brought up to date: 1.1 had no order, so the
    rooms keep the order they were stored in."""
    if minor_version < ORDER_MINOR_VERSION:
        return {**stored, "order": list(stored["rooms"])}
    return stored
