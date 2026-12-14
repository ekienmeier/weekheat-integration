"""The running Weekheat: the rooms and the day decision while Home Assistant runs.

Only this layer listens to states and the clock and writes thermostats (guideline H6). It does not
decide anything itself: what to write comes from `domain/`.
"""
