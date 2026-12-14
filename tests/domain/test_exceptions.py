"""Exceptions in the exceptions calendar: their titles read and written (domain/exceptions.py)."""

import pytest

from custom_components.weekheat.domain.exceptions import (
    ExceptionDay,
    exception_title,
    parse_exception,
)

# Event titles and the exception each is read as.
TITLES = {
    "Werktag": ExceptionDay(is_free=False),
    "working day": ExceptionDay(is_free=False),
    "  ARBEITSTAG ": ExceptionDay(is_free=False),
    "Freier Tag": ExceptionDay(is_free=True),
    "Weekend": ExceptionDay(is_free=True),
    "Freier Tag – Brückentag": ExceptionDay(is_free=True, note="Brückentag"),
    "Free day - bridge day - long": ExceptionDay(is_free=True, note="bridge day - long"),
    "Plan: Homeoffice": ExceptionDay(is_free=False, plan_name="Homeoffice"),
    "plan:Home office – Handwerker": ExceptionDay(
        is_free=False, plan_name="Home office", note="Handwerker"
    ),
}


@pytest.mark.parametrize(("title", "exception"), TITLES.items(), ids=TITLES.keys())
def test_a_title_is_read_as_its_exception(title: str, exception: ExceptionDay) -> None:
    """Case and spaces do not matter; a note follows a dash between spaces."""
    assert parse_exception(title) == exception


@pytest.mark.parametrize(
    "title", ["Zahnarzt", "Werktage", "Frei", "Werktag-Notiz", "Werktag – ", ""]
)
def test_other_titles_are_no_exception(title: str) -> None:
    """An event that is not an exception is ignored; a dash without a note is no separator."""
    assert parse_exception(title) is None


# Titles Weekheat writes, with the exception and the language they are written for.
WRITTEN = {
    "Freier Tag": (ExceptionDay(is_free=True), "de"),
    "Working day – Handwerker": (ExceptionDay(is_free=False, note="Handwerker"), "en"),
    "Plan: Homeoffice": (ExceptionDay(is_free=False, plan_name="Homeoffice"), "de"),
    "Free day": (ExceptionDay(is_free=True), "fr"),
}


@pytest.mark.parametrize(("title", "written"), WRITTEN.items(), ids=WRITTEN.keys())
def test_an_exception_is_written_as_a_title_it_reads_back(
    title: str, written: tuple[ExceptionDay, str]
) -> None:
    """Each title Weekheat writes reads back as the same exception; other languages get English."""
    exception, language = written
    assert exception_title(exception, language) == title
    assert parse_exception(title) == exception
