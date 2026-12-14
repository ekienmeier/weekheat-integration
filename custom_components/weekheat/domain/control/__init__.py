"""A room's run: what Weekheat writes to its thermostats, and what it remembers for the next run.

The port of weekheat-card's room blueprint (`blueprints/automation/weekheat_room.yaml`): the run
modes, writing only when the wanted setpoint changes, windows, the heating switch and the room
sensor. `run.decide_run` is the entry point; the runtime carries out its writes and stores its
memory. Not here: the day decision and the plans (they give the wanted setpoint), the valve
exercise (`exercise.py`) and manual changes made on the room (`manual.py`).
"""
