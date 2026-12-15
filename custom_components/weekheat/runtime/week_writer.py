"""Saving the home's week from the frontend: the day types and which one each weekday is
(decisions.md, round 12, points 1 and 2).

A new day type uses each room's plan of the first day type until another is picked, so no room is
left without a plan for it; a removed one is dropped from the rooms' weeks. Then the days are
decided again and every room runs. This module checks and stores; the rules are the domain's.
"""

from dataclasses import replace

from ..domain.control.context import RunCause
from ..domain.plans import RoomPlans, RoomWeek
from ..domain.week import HomeWeek, WeekProblem, week_problems
from ..storage.codec import week_revision
from ..storage.store import WeekheatStore
from .entry import WeekheatRuntime


class WeekChangedError(Exception):
    """The week was saved by someone else since the frontend read it."""


class WeekInvalidError(Exception):
    """The week cannot be saved; `problems` says why."""

    def __init__(self, problems: set[WeekProblem]) -> None:
        """An error for these problems."""
        super().__init__(",".join(sorted(problems)))
        self.problems = problems  # what `week_problems` found


def room_week_for(plans: RoomPlans, week: HomeWeek) -> RoomPlans:
    """A room's plans with a plan for each of the week's day types: kept where it had one, its
    plan of the first day type for a new one; day types the week no longer has are dropped."""
    old = plans.week.plan_id_by_day_type
    first = old.get(week.day_types[0].type_id) or next(iter(old.values()), plans.plans[0].plan_id)
    by_type = {kind.type_id: old.get(kind.type_id, first) for kind in week.day_types}
    room_week = RoomWeek(by_type, plans.week.holiday_plan_id, plans.week.own_weekdays)
    return replace(plans, week=room_week)


async def async_adapt_rooms(store: WeekheatStore, week: HomeWeek) -> None:
    """Every room's week in the home's new week, saved now (`room_week_for`)."""
    for room_id in store.room_ids():
        if (record := store.record(room_id)) is not None:
            plans = room_week_for(record.plans, week)
            await store.async_save_now(room_id, replace(record, plans=plans))


async def async_save_week(runtime: WeekheatRuntime, week: HomeWeek, revision: str) -> str:
    """Store the home's week and adapt every room's; then decide the days again and run every
    room; the week's new revision. Raises WeekChangedError if it changed since `revision`,
    WeekInvalidError if `week_problems` finds anything."""
    store = runtime.store
    if week_revision(runtime.keeper.week) != revision:
        raise WeekChangedError
    if problems := week_problems(week):
        raise WeekInvalidError(problems)
    await async_adapt_rooms(store, week)
    await store.async_set_week(week)
    await runtime.keeper.async_refresh()
    for room in runtime.rooms.values():
        room.notify()
        await room.async_run(RunCause())
    return week_revision(week)
