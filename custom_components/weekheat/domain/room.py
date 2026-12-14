"""A room as Weekheat controls it: its configuration, and what its devices report right now.

The configuration is what *+ Add room* and a room's *Reconfigure* set (decisions.md, round 1,
point 5); its plans and week are in `plans.py`. The readings are a snapshot the runtime takes from
Home Assistant's states before every run. From weekheat-card's `src/domain/room.js` and the room
blueprint's inputs. This module decides nothing (see `control/` and `status.py`).
"""

from collections.abc import Mapping
from dataclasses import dataclass, field
from datetime import datetime, timedelta

from .constants import MARGIN_DEFAULT_C, WINDOW_DELAY_DEFAULT_SECONDS, WINDOW_SLACK_SECONDS


@dataclass(frozen=True)
class RoomConfig:
    """A room's configuration."""

    name: str  # as shown, e.g. "Badezimmer"
    thermostats: tuple[str, ...]  # the climate entity ids, in the room's order; never empty
    windows: tuple[str, ...] = ()  # the window and door sensors' entity ids
    window_delay_seconds: int = WINDOW_DELAY_DEFAULT_SECONDS  # how long a window must be open
    room_sensor: str | None = None  # a temperature sensor's entity id; None: none
    margin_c: float = MARGIN_DEFAULT_C  # how far above the setpoint the room closes the valves, °C


@dataclass(frozen=True, kw_only=True)
class ThermostatReading:
    """What one thermostat reports."""

    is_available: bool  # it can be reached (not unavailable or unknown)
    is_off: bool = False  # its HVAC mode is off
    setpoint_c: float | None = None  # its setpoint in °C; None: it reports none
    current_c: float | None = None  # its own temperature in °C; None: it reports none
    is_heating: bool = False  # it reports the HVAC action "heating"


UNAVAILABLE = ThermostatReading(is_available=False)  # a thermostat that cannot be reached


@dataclass(frozen=True)
class RoomReadings:
    """What a room's devices report at one moment."""

    now: datetime  # the moment, in the home's time zone
    # By entity id; a thermostat of the room that is missing here counts as unavailable.
    thermostats: Mapping[str, ThermostatReading] = field(default_factory=dict)
    # Since when each open window or door has been open, by entity id; closed ones are missing.
    open_since: Mapping[str, datetime] = field(default_factory=dict)
    room_c: float | None = None  # the room sensor's temperature in °C; None: none or no number
    is_heating_on: bool = True  # the room's heating switch (its climate entity's heat or off)

    def thermostat(self, entity_id: str) -> ThermostatReading:
        """The reading of a thermostat; UNAVAILABLE if it reported nothing."""
        return self.thermostats.get(entity_id, UNAVAILABLE)


def is_window_open(config: RoomConfig, readings: RoomReadings) -> bool:
    """Whether a window counts as open: one of the room's has been open for the delay."""
    delay = timedelta(seconds=config.window_delay_seconds - WINDOW_SLACK_SECONDS)
    since = (readings.open_since.get(window) for window in config.windows)
    return any(opened is not None and readings.now - opened >= delay for opened in since)


def can_take(reading: ThermostatReading) -> bool:
    """Whether a thermostat takes a setpoint as it is: reachable, on, with a setpoint."""
    return reading.is_available and not reading.is_off and reading.setpoint_c is not None
