"""Weekheat's own texts in Home Assistant's language: the translation files' `common` section.

Home Assistant translates entity names, states and messages itself; the texts Weekheat puts
together (logbook entries, the plans' starter names, the days' reasons and the calendar's events)
come from `common` (guideline C7).
"""

from collections.abc import Mapping
from dataclasses import dataclass
from typing import Final

from homeassistant.core import HomeAssistant
from homeassistant.helpers.translation import async_get_translations

from ..const import DOMAIN
from ..domain.day_label import DayLabel, DayReason, DayType

TEXT_PREFIX: Final = f"component.{DOMAIN}.common."  # the keys of Weekheat's `common` texts
DECIMAL_SEPARATOR: Final = "decimal_separator"  # the text that separates decimals
PLAN_WORKING_DAY: Final = "plan_working_day"  # "Werktag": a working day, and its starter plan
PLAN_FREE_DAY: Final = "plan_free_day"  # "Freier Tag": a free day, and its starter plan
SUMMARY_SEPARATOR: Final = " · "  # between a calendar event's parts, "Freier Tag · Christtag"
# The text of each type of day.
DAY_TYPE_TEXTS: Final = {DayType.WORKING: PLAN_WORKING_DAY, DayType.FREE: PLAN_FREE_DAY}


@dataclass(frozen=True)
class Texts:
    """Weekheat's `common` texts in Home Assistant's language."""

    by_key: Mapping[str, str]  # the texts by their full translation key

    def text(self, key: str) -> str:
        """A text; its key if it is missing."""
        return self.by_key.get(TEXT_PREFIX + key, key)

    def celsius(self, value_c: float) -> str:
        """A temperature as shown, e.g. "20,5 °C"."""
        return f"{value_c:g}".replace(".", self.text(DECIMAL_SEPARATOR)) + " °C"


async def async_texts(hass: HomeAssistant) -> Texts:
    """Weekheat's `common` texts in Home Assistant's language."""
    language = hass.config.language
    return Texts(await async_get_translations(hass, language, "common", {DOMAIN}))


def reason_text(texts: Texts, label: DayLabel) -> str:
    """Why a day is what it is: the calendars' words, else the rule's text ("Wochenende")."""
    return label.words or texts.text(label.reason)


def day_summary(texts: Texts, label: DayLabel) -> str:
    """A day as a calendar event: "Freier Tag · Christtag", "Werktag · Homeoffice" (the plan a
    keyword names), "Werktag" for an ordinary weekday."""
    detail = label.plan_name
    if detail is None and label.reason is not DayReason.WEEKDAY:
        detail = reason_text(texts, label)
    parts = [texts.text(DAY_TYPE_TEXTS[label.day_type]), *filter(None, [detail])]
    return SUMMARY_SEPARATOR.join(parts)
