"""The snapshot: everything the frontend shows (decisions.md, round 7, point 2).

The rooms in their order (each with its entities, switches, status, today's plan, next change,
plans and their revision), the decided days with their labels, the heating's limits and the
integration's version (guideline F10); the shapes are in `messages.py`. This module computes
nothing the runtime does not already know.
"""

from typing import Final

from homeassistant.const import Platform
from homeassistant.core import HomeAssistant
from homeassistant.util import dt as dt_util

from ..domain.constants import MAX_C, MIN_C, OFF_C, PLAN_STEP_C
from ..domain.day_label import day_label
from ..runtime.entry import WeekheatRuntime
from ..runtime.ids import BACK_KEY, MAIN_KEY, SCHEDULE_KEY, entity_id_of
from ..runtime.room import RoomRunner
from ..runtime.room_view import plan_today, upcoming_change
from ..storage.codec import encode_plans, plans_revision
from .messages import (
    DayMessage,
    Limits,
    NextChange,
    RoomEntities,
    RoomMessage,
    RoomNow,
    Snapshot,
)

LIMITS: Final = Limits(min_c=MIN_C, max_c=MAX_C, step_c=PLAN_STEP_C, off_c=OFF_C)  # sent as is


def room_entities(hass: HomeAssistant, room: RoomRunner) -> RoomEntities:
    """The entity ids of the room's entities the frontend acts on."""
    return RoomEntities(
        climate=entity_id_of(hass, Platform.CLIMATE, room.room_id, MAIN_KEY),
        schedule=entity_id_of(hass, Platform.SWITCH, room.room_id, SCHEDULE_KEY),
        back_to_plan=entity_id_of(hass, Platform.BUTTON, room.room_id, BACK_KEY),
    )


def room_now(room: RoomRunner) -> RoomNow:
    """What the room shows now: its status, today's plan and its next change."""
    change = upcoming_change(room)
    upcoming = NextChange(change.at.isoformat(), change.setpoint_c) if change else None
    return RoomNow(status=room.status(), plan_today=plan_today(room), next_change=upcoming)


def room_message(hass: HomeAssistant, room: RoomRunner) -> RoomMessage | None:
    """A room as the frontend shows it; None without a record."""
    if (record := room.record()) is None:
        return None
    return RoomMessage(
        id=room.room_id,
        name=room.config.name,
        thermostats=list(room.config.thermostats),
        entities=room_entities(hass, room),
        imported=room.card_automation is not None,
        heating_on=record.is_heating_on,
        scheduled=record.is_scheduled,
        now=room_now(room),
        plans=encode_plans(record.plans),
        revision=plans_revision(record.plans),
    )


def day_messages(runtime: WeekheatRuntime) -> list[DayMessage]:
    """The decided days from today on, as shown (`domain/day_label.py`)."""
    days = runtime.keeper.days_from(dt_util.now().date())
    return [DayMessage(day.day.isoformat(), day_label(day)) for day in days]


def snapshot(
    hass: HomeAssistant, runtime: WeekheatRuntime | None, *, is_admin: bool, version: str
) -> Snapshot:
    """Everything the frontend shows; without a runtime (Weekheat not running) no rooms and
    no days."""
    rooms = [room_message(hass, room) for room in ordered(runtime)]
    return Snapshot(
        version=version,
        running=runtime is not None,
        is_admin=is_admin,
        limits=LIMITS,
        rooms=[room for room in rooms if room is not None],
        days=day_messages(runtime) if runtime else [],
    )


def ordered(runtime: WeekheatRuntime | None) -> list[RoomRunner]:
    """The rooms in their order (decisions.md, round 8, point 1); none without a runtime."""
    if runtime is None:
        return []
    return [runtime.rooms[key] for key in runtime.store.room_ids() if key in runtime.rooms]
