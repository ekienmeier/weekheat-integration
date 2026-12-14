"""The valve exercise, weekly and on *Run now* (weekheat-card's design, *Valve exercise*).

`ExerciseClock` wakes at the next exercise (`domain/exercise.py`'s `next_exercise`) and has every
room that is not paused exercise its valves at the same time; each room does it in its runner, so
its runs wait until the exercise is over and then run once. If Weekheat stops during an exercise,
the setpoints and modes are still given back, so no valve stays open or closed (guideline H3).
"""

import asyncio
from collections.abc import Collection, Mapping
from dataclasses import dataclass, field
from datetime import datetime

from homeassistant.core import CALLBACK_TYPE, HomeAssistant, callback
from homeassistant.helpers.event import async_track_point_in_time
from homeassistant.util import dt as dt_util

from ..domain.exercise import ExerciseSettings, next_exercise
from .room import RoomRunner


@dataclass(eq=False)
class ExerciseClock:
    """The home's valve exercise: when it runs, and running it."""

    hass: HomeAssistant  # Home Assistant
    settings: ExerciseSettings  # when it runs, and its wait
    rooms: Mapping[str, RoomRunner]  # the rooms, by sub-entry id
    _timer: CALLBACK_TYPE | None = None  # stops the timer of the next exercise
    _tasks: set[asyncio.Task[None]] = field(default_factory=set)  # exercises that run

    def start(self) -> CALLBACK_TYPE:
        """Wake at the next exercise; what is returned stops the clock and every exercise."""
        self._plan()
        return self.stop

    def _plan(self) -> None:
        """Set the timer of the next exercise, if there is one."""
        due = next_exercise(self.settings, dt_util.now())
        if due is not None:
            self._timer = async_track_point_in_time(self.hass, self._on_due, due)

    @callback
    def _on_due(self, _now: datetime) -> None:
        """The exercise is due: run it, and plan the next one."""
        self._plan()
        self.run_now()

    @callback
    def run_now(self, room_ids: Collection[str] | None = None) -> None:
        """Exercise some rooms now (all with None), in the background."""
        task = self.hass.async_create_background_task(self.async_run(room_ids), "weekheat exercise")
        self._tasks.add(task)
        task.add_done_callback(self._tasks.discard)

    async def async_run(self, room_ids: Collection[str] | None = None) -> None:
        """Exercise some rooms (all with None) at the same time."""
        chosen = [room for key, room in self.rooms.items() if room_ids is None or key in room_ids]
        await asyncio.gather(*(room.async_exercise(self.settings) for room in chosen))

    @callback
    def stop(self) -> None:
        """Stop the timer and every exercise (each still gives back what it moved)."""
        if self._timer is not None:
            self._timer()
            self._timer = None
        for task in self._tasks:
            task.cancel()
