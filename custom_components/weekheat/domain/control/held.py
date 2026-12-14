"""What a held room does with a new period: shared by an open window and the room sensor.

While a room is held, its thermostats stay at Off and the setpoints to give back are saved. A
period with another setpoint replaces a saved setpoint (and counts as applied), so the room gets
the new period's setpoint when it is released (weekheat-card's design, *Windows and doors*). This
module decides neither when a room is held nor when it is released.
"""

from dataclasses import dataclass

from ..constants import BY_HAND_FROM_C
from ..room import can_take
from .context import RunContext


@dataclass(frozen=True)
class Renewal:
    """The saved setpoints of a held room, brought up to date."""

    # The thermostats whose wanted setpoint changed: the new one, now applied, in °C.
    applied_c: dict[str, float]
    # The setpoints to give back, by thermostat, in °C; None: nothing to give back.
    saved_c: dict[str, float | None]
    by_hand: bool  # a thermostat was set by hand while the room sensor held it


def set_by_hand(context: RunContext, entity_id: str) -> float | None:
    """A setpoint set on a thermostat while the room sensor holds it closed, or None.

    Only from BY_HAND_FROM_C on: a lower one is a nudge from the 5 °C the thermostat shows.
    """
    reading = context.reading(entity_id)
    setpoint_c = reading.setpoint_c
    if setpoint_c is None or not can_take(reading) or setpoint_c < BY_HAND_FROM_C:
        return None
    return setpoint_c


def renew(context: RunContext, *, takes_by_hand: bool) -> Renewal:
    """The saved setpoints with a new period's setpoint, and with `takes_by_hand` a setpoint set by
    hand (`set_by_hand`), in their place."""
    before_c = context.memory.saved_c or {}
    applied_c: dict[str, float] = {}
    saved_c: dict[str, float | None] = {}
    by_hand = False
    for entity_id in context.config.thermostats:
        by_hand_c = set_by_hand(context, entity_id) if takes_by_hand else None
        if context.is_new(entity_id, context.wanted_c):
            applied_c[entity_id] = saved_c[entity_id] = context.wanted_c
        elif by_hand_c is not None:
            saved_c[entity_id], by_hand = by_hand_c, True
        else:
            saved_c[entity_id] = before_c.get(entity_id)
    return Renewal(applied_c, saved_c, by_hand=by_hand)
