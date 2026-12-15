"""What a room's sensors show besides its status: today's plan, its next change, its windows.

Read-only views of a runner (its record, the decided days and its windows' states); the status
itself is `RoomRunner.status` (`domain/status.py`). The next change is the plans' (decisions.md,
round 2, point 3), also while the room is paused or off. A window counts as open once its delay
has passed, as for the runs (round 2, point 5).
"""

from homeassistant.util import dt as dt_util

from ..domain.plans import plan_for_day
from ..domain.room import RoomReadings, is_window_open
from ..domain.schedule import Change, next_change
from .readings import open_since
from .room import RoomRunner


def plan_today(room: RoomRunner) -> str | None:
    """The name of the plan the room follows today; None without a record."""
    record = room.record()
    if record is None:
        return None
    return plan_for_day(record.plans, room.keeper.day(dt_util.now().date())).name


def upcoming_change(room: RoomRunner) -> Change | None:
    """The room's next change within the decided days; None without a record or a change."""
    record = room.record()
    if record is None:
        return None
    now = dt_util.now()
    return next_change(record.plans, room.keeper.days_from(now.date()), now)


def is_window_open_now(room: RoomRunner) -> bool:
    """Whether one of the room's windows has been open for the delay."""
    windows = room.config.windows
    readings = RoomReadings(dt_util.now(), open_since=open_since(room.hass, windows))
    return is_window_open(room.config, readings)
