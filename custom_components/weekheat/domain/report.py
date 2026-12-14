"""Why a run wrote what it wrote: the reason the logbook gives (decisions.md, round 2, point 9).

One logbook entry per run and room (round 5, point 3): its setpoints and one reason, e.g. the
plan and the start of its period, a window, the heating switch or the room sensor; a planned write
after Home Assistant's start is late (round 3, point 8). The texts themselves are in the
translation files; this module only picks the reason and its values.
"""

from dataclasses import dataclass
from enum import StrEnum

from .control.memory import RoomRun, RunMode
from .periods import current_period
from .plans import Plan


class Reason(StrEnum):
    """Why a run wrote; the values are the logbook texts' translation keys."""

    PLAN = "log_plan"  # the plan's period began
    LATE = "log_late"  # the plan's period began while Home Assistant was not running
    OFF = "log_off"  # the heating switch is off
    WINDOW_OPEN = "log_window_open"  # a window is open
    WINDOW_CLOSED = "log_window_closed"  # the windows closed: the setpoints are back
    WARM = "log_warm"  # the room is warm enough: the valves are closed
    NOT_WARM = "log_not_warm"  # the room is no longer warm enough: the setpoints are back


# The reason of each run mode that does not depend on what the run did.
MODE_REASONS: dict[RunMode, Reason] = {
    RunMode.OFF: Reason.OFF,
    RunMode.OPEN: Reason.WINDOW_OPEN,
    RunMode.HOLD: Reason.WINDOW_OPEN,
    RunMode.RESTORE: Reason.WINDOW_CLOSED,
    RunMode.CLOSE: Reason.WARM,
}


@dataclass(frozen=True)
class RunReport:
    """What the logbook says about a run."""

    reason: Reason  # why it wrote
    plan_name: str  # the plan of the day
    period_start_minute: int  # when the plan's current period began, in minutes since midnight


def run_reason(room_run: RoomRun) -> Reason | None:
    """Why a run wrote; None if it wrote nothing."""
    if not room_run.writes:
        return None
    if room_run.mode is RunMode.PLAN:
        return Reason.LATE if any(write.is_late for write in room_run.writes) else Reason.PLAN
    if room_run.mode is RunMode.ROOM_SENSOR:
        return Reason.WARM if room_run.memory.is_room_closed else Reason.NOT_WARM
    return MODE_REASONS.get(room_run.mode)


def run_report(room_run: RoomRun, plan: Plan, minute: int) -> RunReport | None:
    """What the logbook says about a run at a minute of the day; None if it wrote nothing."""
    reason = run_reason(room_run)
    if reason is None:
        return None
    start_minute = current_period(plan.periods, minute).period.start_minute
    return RunReport(reason, plan.name, start_minute)
