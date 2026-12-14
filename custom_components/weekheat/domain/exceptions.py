"""Exceptions: all-day events in the exceptions calendar that make a day a working day or a free
day, or name a plan.

Their titles are a data format shared with weekheat-card and the events already in the calendar
("Werktag", "Freier Tag", "Plan: Homeoffice", each optionally followed by " – <note>"), not texts
for display. From weekheat-card's `src/domain/exceptions.js` and its day script. This module reads
and writes titles only; which day wins is `days.py`'s.
"""

import re
from dataclasses import dataclass
from typing import Final

# Titles that make a day a working day, compared in lower case.
WORKING_WORDS: Final = ("werktag", "working day", "arbeitstag")
# Titles that make a day a free day, compared in lower case.
FREE_WORDS: Final = ("freier tag", "free day", "wochenende", "weekend")
PLAN_PREFIX: Final = "plan:"  # a title naming a plan starts with this, compared in lower case
NOTE_SEPARATOR: Final = " – "  # what Weekheat writes between a title and its note
# What separates a title's exception from its note: a dash (en dash or hyphen) between spaces.
NOTE_PATTERN: Final = re.compile(r"\s+[–-]\s+")
# The titles Weekheat writes, by language: (working day, free day).
TITLES: Final = {"de": ("Werktag", "Freier Tag"), "en": ("Working day", "Free day")}
DEFAULT_LANGUAGE: Final = "en"  # the titles used for a language TITLES does not have


@dataclass(frozen=True)
class ExceptionDay:
    """What an exception says about its day."""

    is_free: bool  # a free day; otherwise a working day
    plan_name: str | None = None  # a working day with this plan; None: the week decides
    note: str | None = None  # free text after the dash; None: no note


def parse_exception(title: str) -> ExceptionDay | None:
    """An event title read as an exception, or None if it is none (e.g. "Zahnarzt")."""
    base, *rest = NOTE_PATTERN.split(title.strip(), maxsplit=1)
    note = (rest[0].strip() if rest else "") or None
    lower = base.lower()
    if lower in WORKING_WORDS:
        return ExceptionDay(is_free=False, note=note)
    if lower in FREE_WORDS:
        return ExceptionDay(is_free=True, note=note)
    if lower.startswith(PLAN_PREFIX):
        return ExceptionDay(is_free=False, plan_name=base[len(PLAN_PREFIX) :].strip(), note=note)
    return None


def exception_title(exception: ExceptionDay, language: str) -> str:
    """The event title Weekheat writes for an exception, in a language ("de" or "en")."""
    working, free = TITLES.get(language, TITLES[DEFAULT_LANGUAGE])
    base = free if exception.is_free else working
    if exception.plan_name:
        base = f"Plan: {exception.plan_name}"
    return f"{base}{NOTE_SEPARATOR}{exception.note}" if exception.note else base
