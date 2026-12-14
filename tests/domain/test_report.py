"""Why a run wrote (domain/report.py): the reason of each run mode, and the plan's period."""

import pytest

from custom_components.weekheat.domain.control.memory import RoomMemory, RoomRun, RunMode, Write
from custom_components.weekheat.domain.plans import STARTER_WORKING_DAY, Plan
from custom_components.weekheat.domain.report import Reason, RunReport, run_reason, run_report

WRITE = Write("climate.a", 21.0, is_planned=True)  # a planned write
LATE = Write("climate.a", 21.0, is_planned=True, is_late=True)  # one after a restart
CLOSED = RoomMemory(saved_c={"climate.a": 21.0}, is_room_closed=True)  # held by the room sensor
WERKTAG = Plan("werktag", "Werktag", STARTER_WORKING_DAY)  # the starter working-day plan


@pytest.mark.parametrize(
    ("room_run", "expected"),
    [
        (RoomRun(RunMode.PLAN, (WRITE,), RoomMemory()), Reason.PLAN),
        (RoomRun(RunMode.PLAN, (WRITE, LATE), RoomMemory()), Reason.LATE),
        (RoomRun(RunMode.OFF, (WRITE,), RoomMemory()), Reason.OFF),
        (RoomRun(RunMode.OPEN, (WRITE,), RoomMemory()), Reason.WINDOW_OPEN),
        (RoomRun(RunMode.HOLD, (WRITE,), RoomMemory()), Reason.WINDOW_OPEN),
        (RoomRun(RunMode.RESTORE, (WRITE,), RoomMemory()), Reason.WINDOW_CLOSED),
        (RoomRun(RunMode.CLOSE, (WRITE,), CLOSED), Reason.WARM),
        (RoomRun(RunMode.ROOM_SENSOR, (WRITE,), CLOSED), Reason.WARM),
        (RoomRun(RunMode.ROOM_SENSOR, (WRITE,), RoomMemory()), Reason.NOT_WARM),
        (RoomRun(RunMode.PLAN, (), RoomMemory()), None),
        (RoomRun(RunMode.SKIP, (), RoomMemory()), None),
    ],
)
def test_each_run_mode_has_its_reason(room_run: RoomRun, expected: Reason | None) -> None:
    """A run that wrote has one reason; one that did not has none."""
    assert run_reason(room_run) == expected


def test_the_report_names_the_plan_and_the_start_of_its_period() -> None:
    """At 06:40 the 21 °C period of "Werktag" runs; it began at 06:00."""
    room_run = RoomRun(RunMode.PLAN, (WRITE,), RoomMemory())
    assert run_report(room_run, WERKTAG, 400) == RunReport(Reason.PLAN, "Werktag", 360)


def test_a_run_without_writes_has_no_report() -> None:
    """Nothing written, nothing logged."""
    assert run_report(RoomRun(RunMode.PLAN, (), RoomMemory()), WERKTAG, 400) is None
