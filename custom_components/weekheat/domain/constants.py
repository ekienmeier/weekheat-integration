"""The fixed values of the heating, named once (guideline D5).

They come from weekheat-card's `src/domain/constants.js` and the variables of its blueprints, which
had to agree on them. The frontend gets them from the integration instead of keeping its own copy.
This module holds values only; it computes nothing.
"""

from typing import Final

DAY_MINUTES: Final = 1440  # minutes in a day: the end of the last period (24:00)
MINUTES_PER_HOUR: Final = 60  # for turning "HH:MM" into minutes and back

# The weekday keys, Monday first (index 0 is Monday, as `date.weekday()` counts). The week and the
# day decision use them; weekheat-card's room automations store the same keys.
WEEKDAYS: Final = ("mon", "tue", "wed", "thu", "fri", "sat", "sun")
# The working weekdays when the Workday sensor cannot say (its `workdays` attribute is missing).
USUAL_WORKDAYS: Final = ("mon", "tue", "wed", "thu", "fri")

MIN_C: Final = 5.0  # the lowest setpoint a plan or a manual change sets, in °C
MAX_C: Final = 30.0  # the highest setpoint a plan or a manual change sets, in °C
# The setpoint of Off, an open window, the heating switched off and closed valves, in °C. Off is a
# low setpoint, never HVAC off, so that the thermostats' frost protection stays (guideline H7).
OFF_C: Final = 5.0
PLAN_STEP_C: Final = 0.5  # the step of a plan period's temperature, in °C

# Two setpoints closer than this are the same: a thermostat rounds what it is sent, in °C.
SAME_SETPOINT_C: Final = 0.25
# Two wanted temperatures closer than this are unchanged, in °C.
SAME_WANTED_C: Final = 0.05
# A setpoint above this is more than Off, in °C.
ABOVE_OFF_C: Final = OFF_C + SAME_WANTED_C
# A valve that reports "heating" while the room is at most this much below its setpoint does not
# count as heating, in °C: over HomeKit, Aqara valves report "heating" whenever the mode is heat.
HEATING_MARGIN_C: Final = 0.2
# While the room sensor holds the valves closed, a setpoint set on a thermostat counts as a manual
# change from this on, in °C. A lower one is a nudge from the 5 °C the thermostat shows (seen
# 2026-11-18: an unlocked knob turned to 6 °C) and is undone.
BY_HAND_FROM_C: Final = 10.0
# Rounding allowance when the room temperature is compared with a setpoint and the margin, in °C.
FLOAT_SLACK_C: Final = 0.001

# The window delay: how long a window must be open before the room turns down.
WINDOW_DELAY_MIN_SECONDS: Final = 0  # the shortest a room may set
WINDOW_DELAY_MAX_SECONDS: Final = 900  # the longest a room may set
WINDOW_DELAY_DEFAULT_SECONDS: Final = 30  # a new room's
# A window event can come a moment before its delay has passed.
WINDOW_SLACK_SECONDS: Final = 1

# The room sensor's margin: how far above the setpoint the room must be before the valves close.
MARGIN_MIN_C: Final = 0.1  # the smallest a room may set, in °C
MARGIN_MAX_C: Final = 3.0  # the largest a room may set, in °C
MARGIN_DEFAULT_C: Final = 0.1  # a new room's, in °C (round 21: 0.5 heated the room too much)
CARD_MARGIN_DEFAULT_C: Final = 0.5  # weekheat-card's, for an imported room without one, in °C
MARGIN_STEP_C: Final = 0.1  # the step of the form field, in °C
# The shortest time between two switches the room temperature causes (saves batteries and motors);
# fixed since round 3, point 7.
ROOM_HOLD_MINUTES: Final = 10

# How long a thermostat has to report a new setpoint before the write counts as failed; fixed since
# round 3, point 7.
SETTLE_SECONDS: Final = 30

EXERCISE_OPEN_C: Final = 30.0  # the valve exercise's setpoint for fully open, in °C
EXERCISE_CLOSED_C: Final = 5.0  # the valve exercise's setpoint for fully closed, in °C
EXERCISE_ROUNDS: Final = 2  # how often the valve exercise opens and closes the valves
# How long the valve exercise holds the valves fully open and fully closed, each time.
EXERCISE_WAIT_MIN_SECONDS: Final = 10  # the shortest that may be set
EXERCISE_WAIT_MAX_SECONDS: Final = 600  # the longest that may be set
EXERCISE_WAIT_DEFAULT_SECONDS: Final = 60  # the default: the W600 moves slowly
EXERCISE_MINUTE_DEFAULT: Final = 13 * MINUTES_PER_HOUR  # the default time of day: 13:00
