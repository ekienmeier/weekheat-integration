"""How names and keywords are compared (domain/names.py)."""

import pytest

from custom_components.weekheat.domain.names import has_keyword, name_key


@pytest.mark.parametrize(
    ("name", "key"),
    [
        ("Home office", "homeoffice"),
        ("home-office", "homeoffice"),
        ("Straße", "strasse"),
        ("Éß_Büro 2", "essburo2"),
        ("  ", ""),
    ],
)
def test_names_compare_without_case_accents_spaces_and_punctuation(name: str, key: str) -> None:
    """Round 3, point 3."""
    assert name_key(name) == key


# Titles and keywords they hold (round 12, point 5).
FOUND = {
    "a word of the title": ("Mama krank", "krank"),
    "in other case": ("KRANK", "krank"),
    "two words": ("Papa Home Office", "Home Office"),
    "with a hyphen": ("Home-Office", "Home Office"),
    "written as one word": ("Home-Office", "homeoffice"),
    "one word for two": ("Homeoffice", "Home Office"),
    "punctuation around it": ("(krank!)", "krank"),
}
# Titles and keywords they do not hold.
NOT_FOUND = {
    "a part of a word": ("Krankenhausbesuch Oma", "krank"),
    "words that only start alike": ("Home Officer", "Home Office"),
    "an empty keyword": ("Zahnarzt", "  "),
}


@pytest.mark.parametrize(("title", "keyword"), FOUND.values(), ids=FOUND.keys())
def test_a_keyword_is_found_as_whole_words(title: str, keyword: str) -> None:
    """Whole words, compared like names."""
    assert has_keyword(title, keyword)


@pytest.mark.parametrize(("title", "keyword"), NOT_FOUND.values(), ids=NOT_FOUND.keys())
def test_a_part_of_a_word_is_no_keyword(title: str, keyword: str) -> None:
    """Never a part of a word, never an empty keyword."""
    assert not has_keyword(title, keyword)
