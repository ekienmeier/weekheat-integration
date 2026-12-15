"""Exceptions: all-day events in the exceptions calendar that set a day by hand (decisions.md,
round 12, point 7).

An exception makes a day go by the week, count as a holiday, count as a day type, or use a plan
by its name. Their titles are a data format, not texts for display: "Wie die Woche", "Feiertag",
"Tag: <day type>", "Plan: <name>", each optionally followed by " – <note>", and the English ones.
weekheat-card's titles stay readable: "Werktag" goes by the week, "Freier Tag" counts as a
holiday. This module reads and writes titles only; what a room does with them is `plans.py`'s.
"""

import re
from dataclasses import dataclass
from enum import StrEnum
from typing import Final


class ExceptionKind(StrEnum):
    """What an exception makes of its day."""

    WEEK = "week"  # as the week says, even on a holiday or with a keyword
    HOLIDAY = "holiday"  # as a holiday
    DAY_TYPE = "day_type"  # as a day type, named by the exception
    PLAN = "plan"  # a plan, named by the exception


# Titles that make a day go by the week, compared in lower case: Weekheat's and the card's.
WEEK_WORDS: Final = ("wie die woche", "like the week", "werktag", "working day", "arbeitstag")
# Titles that make a day a holiday, compared in lower case: Weekheat's and the card's.
HOLIDAY_WORDS: Final = ("feiertag", "holiday", "freier tag", "free day", "wochenende", "weekend")
# The prefixes of titles that name a day type or a plan, compared in lower case.
PREFIXES: Final = {
    "tag:": ExceptionKind.DAY_TYPE,
    "day:": ExceptionKind.DAY_TYPE,
    "plan:": ExceptionKind.PLAN,
}
NOTE_SEPARATOR: Final = " – "  # what Weekheat writes between a title and its note
# What separates a title's exception from its note: a dash (en dash or hyphen) between spaces.
NOTE_PATTERN: Final = re.compile(r"\s+[–-]\s+")
# The titles Weekheat writes, by language and kind; a name follows the day type and plan prefixes.
TITLES: Final = {
    "de": {"week": "Wie die Woche", "holiday": "Feiertag", "day_type": "Tag: ", "plan": "Plan: "},
    "en": {"week": "Like the week", "holiday": "Holiday", "day_type": "Day: ", "plan": "Plan: "},
}
DEFAULT_LANGUAGE: Final = "en"  # the titles used for a language TITLES does not have


@dataclass(frozen=True)
class ExceptionDay:
    """What an exception says about its day."""

    kind: ExceptionKind  # what it makes of the day
    name: str | None = None  # the day type's or plan's name; None for the other kinds
    note: str | None = None  # free text after the dash; None: no note


def parse_exception(title: str) -> ExceptionDay | None:
    """An event title read as an exception, or None if it is none (e.g. "Zahnarzt")."""
    base, *rest = NOTE_PATTERN.split(title.strip(), maxsplit=1)
    note = (rest[0].strip() if rest else "") or None
    lower = base.lower()
    if lower in WEEK_WORDS:
        return ExceptionDay(ExceptionKind.WEEK, note=note)
    if lower in HOLIDAY_WORDS:
        return ExceptionDay(ExceptionKind.HOLIDAY, note=note)
    for prefix, kind in PREFIXES.items():
        if lower.startswith(prefix) and (name := base[len(prefix) :].strip()):
            return ExceptionDay(kind, name, note)
    return None


def exception_title(exception: ExceptionDay, language: str) -> str:
    """The event title Weekheat writes for an exception, in a language ("de" or "en")."""
    titles = TITLES.get(language, TITLES[DEFAULT_LANGUAGE])
    base = titles[exception.kind] + (exception.name or "")
    return f"{base}{NOTE_SEPARATOR}{exception.note}" if exception.note else base
