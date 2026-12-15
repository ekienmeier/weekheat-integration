"""A frontend's subscription to the snapshot: sent at once, and again after every change.

A change is anything a room or the day keeper reports (a run, a thermostat, a switch, saved
plans, a new decision of the days) and Weekheat starting or stopping (a reload after its options
or rooms changed). Changes that come together are sent as one snapshot, SEND_DELAY_SECONDS after
the first. While Weekheat is not running the snapshot says so and has no rooms.
"""

from collections.abc import Callable
from dataclasses import dataclass, field
from typing import Final

from homeassistant.config_entries import ConfigEntryState
from homeassistant.core import CALLBACK_TYPE, HomeAssistant, callback
from homeassistant.helpers.event import async_call_later

from ..runtime.entry import WeekheatConfigEntry
from .messages import Snapshot
from .snapshot import snapshot

SEND_DELAY_SECONDS: Final = 0.2  # how long changes are gathered into one snapshot


@dataclass(eq=False)
class Subscription:
    """One frontend's subscription; `send` gets each snapshot."""

    hass: HomeAssistant  # Home Assistant
    entry: WeekheatConfigEntry  # Weekheat's config entry
    send: Callable[[Snapshot], None]  # hands a snapshot to the frontend
    is_admin: bool  # the user is an administrator
    version: str  # the integration's version (guideline F10)
    _stops: list[CALLBACK_TYPE] = field(default_factory=list)  # what stops the room listeners
    _pending: CALLBACK_TYPE | None = None  # the timer of a snapshot about to be sent
    _stop_entry: CALLBACK_TYPE | None = None  # what stops listening to the entry

    def start(self) -> None:
        """Send the snapshot now and follow every change."""
        self._stop_entry = self.entry.async_on_state_change(self._on_entry)
        self._attach()
        self._send_now()

    def stop(self) -> None:
        """Stop following changes (the frontend unsubscribed or went away)."""
        self._detach()
        if self._stop_entry is not None:
            self._stop_entry()
            self._stop_entry = None

    def _attach(self) -> None:
        """Listen to the rooms and the days of the running Weekheat, if it runs."""
        if self.entry.state is not ConfigEntryState.LOADED:
            return
        runtime = self.entry.runtime_data
        self._stops = [room.add_listener(self._on_change) for room in runtime.rooms.values()]
        self._stops.append(runtime.keeper.add_listener(self._on_change))

    def _detach(self) -> None:
        """Stop listening to the rooms and days, and drop a snapshot about to be sent."""
        for stop in self._stops:
            stop()
        self._stops = []
        if self._pending is not None:
            self._pending()
            self._pending = None

    @callback
    def _on_entry(self) -> None:
        """Weekheat started or stopped: listen to the new rooms; send once it settled."""
        self._detach()
        self._attach()
        self._on_change()

    @callback
    def _on_change(self) -> None:
        """Something changed: send a snapshot soon, with whatever else changes meanwhile."""
        if self._pending is None:
            self._pending = async_call_later(self.hass, SEND_DELAY_SECONDS, self._on_due)

    @callback
    def _on_due(self, _now: object) -> None:
        """The gathering time is over: send."""
        self._pending = None
        self._send_now()

    def _send_now(self) -> None:
        """Send the snapshot as things are now."""
        is_running = self.entry.state is ConfigEntryState.LOADED
        runtime = self.entry.runtime_data if is_running else None
        self.send(snapshot(self.hass, runtime, is_admin=self.is_admin, version=self.version))
