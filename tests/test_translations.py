"""Guideline C7: every text a user sees exists in German and English."""

import json
from pathlib import Path
from typing import Any

from .sources import INTEGRATION

# Home Assistant's texts of the integration, one file per language
TRANSLATIONS = INTEGRATION / "translations"
LANGUAGES = ("en", "de")  # the languages Weekheat speaks


def keys(texts: dict[str, Any], prefix: str = "") -> set[str]:
    """Every key of a nested translation file, as a dotted path to its text
    ("config.step.user.title")."""
    found: set[str] = set()
    for key, value in texts.items():
        path = f"{prefix}{key}"
        found |= keys(value, f"{path}.") if isinstance(value, dict) else {path}
    return found


def texts_of(language: str) -> dict[str, Any]:
    """The translation file of one language."""
    path: Path = TRANSLATIONS / f"{language}.json"
    return dict(json.loads(path.read_text(encoding="utf-8")))


def test_every_language_has_the_same_texts() -> None:
    """German has exactly the keys English has."""
    english, german = (keys(texts_of(language)) for language in LANGUAGES)
    assert sorted(english ^ german) == []
