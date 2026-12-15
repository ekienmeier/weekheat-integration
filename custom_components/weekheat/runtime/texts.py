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
from ..domain.day_label import DayLabel, DayReason

TEXT_PREFIX: Final = f"component.{DOMAIN}.common."  # the keys of Weekheat's `common` texts
DECIMAL_SEPARATOR: Final = "decimal_separator"  # the text that separates decimals
PLAN_WORKING_DAY: Final = "plan_working_day"  # "Werktag": a new room's plan for the first day type
PLAN_FREE_DAY: Final = "plan_free_day"  # "Wochenende": a new room's plan for the other day types
DAY_TYPE_WEEKDAY: Final = "day_type_weekday"  # "Wochentag": a new home's day type for Mon to Fri
DAY_TYPE_WEEKEND: Final = "day_type_weekend"  # "Wochenende": a new home's day type for Sat, Sun
REASON_PREFIX: Final = "reason_"  # a reason's text key is this and the reason, "reason_holiday"
SUMMARY_SEPARATOR: Final = " · "  # between a calendar event's parts, "Feiertag · Christtag"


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


def type_names(texts: Texts) -> tuple[str, str]:
    """The names of a new home's two day types (Monday to Friday, Saturday and Sunday)."""
    return texts.text(DAY_TYPE_WEEKDAY), texts.text(DAY_TYPE_WEEKEND)


def reason_text(texts: Texts, label: DayLabel) -> str:
    """Why a day is what it is: its words (the day type, the holiday's name, the event's title,
    the exception's note), else the reason's text ("Feiertag")."""
    return label.words or texts.text(REASON_PREFIX + label.reason)


def day_summary(texts: Texts, label: DayLabel) -> str:
    """A day as a calendar event: "Wochentag" for a normal day, "Feiertag · Christtag",
    "Stichwort · Mama krank", "Ausnahme · Brückentag"."""
    if label.reason is DayReason.NORMAL:
        return label.words or label.day_type
    parts = [texts.text(REASON_PREFIX + label.reason), *filter(None, [label.words])]
    return SUMMARY_SEPARATOR.join(parts)
