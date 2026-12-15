"""Exceptions in the exceptions calendar: their titles read and written (domain/exceptions.py)."""

import pytest

from custom_components.weekheat.domain.exceptions import (
    ExceptionDay,
    ExceptionKind,
    exception_title,
    parse_exception,
)

WEEK, HOLIDAY = ExceptionKind.WEEK, ExceptionKind.HOLIDAY  # the kinds without a name
DAY_TYPE, PLAN = ExceptionKind.DAY_TYPE, ExceptionKind.PLAN  # the kinds with a name

# Event titles and the exception each is read as: Weekheat's and weekheat-card's.
TITLES = {
    "Wie die Woche": ExceptionDay(WEEK),
    "Like the week": ExceptionDay(WEEK),
    "Werktag": ExceptionDay(WEEK),
    "  ARBEITSTAG ": ExceptionDay(WEEK),
    "Feiertag": ExceptionDay(HOLIDAY),
    "Freier Tag": ExceptionDay(HOLIDAY),
    "Weekend": ExceptionDay(HOLIDAY),
    "Freier Tag – Brückentag": ExceptionDay(HOLIDAY, note="Brückentag"),
    "Free day - bridge day - long": ExceptionDay(HOLIDAY, note="bridge day - long"),
    "Tag: Wochenende": ExceptionDay(DAY_TYPE, "Wochenende"),
    "day:Kurzer Schultag – Konferenz": ExceptionDay(DAY_TYPE, "Kurzer Schultag", "Konferenz"),
    "Plan: Homeoffice": ExceptionDay(PLAN, "Homeoffice"),
    "plan:Home office – Handwerker": ExceptionDay(PLAN, "Home office", "Handwerker"),
}


@pytest.mark.parametrize(("title", "exception"), TITLES.items(), ids=TITLES.keys())
def test_a_title_is_read_as_its_exception(title: str, exception: ExceptionDay) -> None:
    """Case and spaces do not matter; a note follows a dash between spaces."""
    assert parse_exception(title) == exception


@pytest.mark.parametrize(
    "title", ["Zahnarzt", "Werktage", "Frei", "Werktag-Notiz", "Werktag – ", "", "Plan: ", "Tag:"]
)
def test_other_titles_are_no_exception(title: str) -> None:
    """An event that is not an exception is ignored; a dash without a note is no separator, a
    prefix without a name no exception."""
    assert parse_exception(title) is None


# Titles Weekheat writes, with the exception and the language they are written for.
WRITTEN = {
    "Wie die Woche": (ExceptionDay(WEEK), "de"),
    "Holiday – Handwerker": (ExceptionDay(HOLIDAY, note="Handwerker"), "en"),
    "Tag: Wochenende": (ExceptionDay(DAY_TYPE, "Wochenende"), "de"),
    "Plan: Homeoffice": (ExceptionDay(PLAN, "Homeoffice"), "de"),
    "Like the week": (ExceptionDay(WEEK), "fr"),
}


@pytest.mark.parametrize(("title", "written"), WRITTEN.items(), ids=WRITTEN.keys())
def test_an_exception_is_written_as_a_title_it_reads_back(
    title: str, written: tuple[ExceptionDay, str]
) -> None:
    """Each title Weekheat writes reads back as the same exception; other languages get English."""
    exception, language = written
    assert exception_title(exception, language) == title
    assert parse_exception(title) == exception
