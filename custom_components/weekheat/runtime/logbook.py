"""The logbook entry of a run: its setpoints and why (decisions.md, round 5, point 3).

One entry per run and room that wrote something, e.g. "Bad: 21 °C – Werktag, ab 06:00", in Home
Assistant's language, attached to the room's climate entity (round 2, point 9); a thermostat that
did not report its setpoint is named in the same entry.
The texts are in the translation files' `common` section (guideline C7); `domain/report.py` picks
the reason. The entry is Home Assistant's `logbook_entry` event, which the logbook records.
"""

from collections.abc import Iterable, Mapping, Sequence
from dataclasses import dataclass
from typing import Final, NamedTuple

from homeassistant.const import ATTR_DOMAIN, ATTR_ENTITY_ID, ATTR_NAME, EVENT_LOGBOOK_ENTRY
from homeassistant.core import HomeAssistant
from homeassistant.helpers.translation import async_get_translations

from ..const import DOMAIN
from ..domain.control.memory import Write
from ..domain.report import RunReport
from ..storage.codec import clock_text

LOGBOOK_MESSAGE: Final = "message"  # the logbook entry's text, in the event's data
TEXT_PREFIX: Final = f"component.{DOMAIN}.common."  # the keys of Weekheat's `common` texts
NOT_REPORTED: Final = "log_not_reported"  # the text naming thermostats that did not report
DECIMAL_SEPARATOR: Final = "decimal_separator"  # the text that separates decimals
LOG_EXERCISE: Final = "log_exercise"  # the text of a room's valve exercise
PLAN_WORKING_DAY: Final = "plan_working_day"  # a new room's working-day plan's name
PLAN_FREE_DAY: Final = "plan_free_day"  # a new room's free-day plan's name


class Subject(NamedTuple):
    """Whom a logbook entry is about."""

    name: str  # the room's name
    entity_id: str | None  # the room's climate entity; None before it is registered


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


def entity_name(hass: HomeAssistant, entity_id: str) -> str:
    """An entity's name as shown; its id if it has no state."""
    state = hass.states.get(entity_id)
    return state.name if state is not None else entity_id


def names(hass: HomeAssistant, entity_ids: Iterable[str]) -> str:
    """Entities' names, separated by commas."""
    return ", ".join(entity_name(hass, entity_id) for entity_id in entity_ids)


def setpoints_text(hass: HomeAssistant, texts: Texts, writes: Sequence[Write]) -> str:
    """The setpoints written: one if all are the same, else each with its thermostat."""
    if len({write.setpoint_c for write in writes}) == 1:
        return texts.celsius(writes[0].setpoint_c)
    each = (f"{entity_name(hass, w.entity_id)} {texts.celsius(w.setpoint_c)}" for w in writes)
    return ", ".join(each)


def run_message(
    hass: HomeAssistant, texts: Texts, report: RunReport, writes: Sequence[Write]
) -> str:
    """The text of a run's logbook entry, without the thermostats that did not report."""
    return texts.text(report.reason).format(
        setpoints=setpoints_text(hass, texts, writes),
        plan=report.plan_name,
        start=clock_text(report.period_start_minute),
    )


async def async_log_run(
    hass: HomeAssistant,
    subject: Subject,
    report: RunReport,
    writes: Sequence[Write],
    not_reported: Sequence[str],
) -> None:
    """Add a run's logbook entry; `not_reported` are the thermostats that did not report."""
    texts = await async_texts(hass)
    message = run_message(hass, texts, report, writes)
    if not_reported:
        thermostats = names(hass, not_reported)
        message = texts.text(NOT_REPORTED).format(message=message, thermostats=thermostats)
    log_entry(hass, subject, message)


def log_entry(hass: HomeAssistant, subject: Subject, message: str) -> None:
    """Add a logbook entry for a room."""
    data = {ATTR_NAME: subject.name, LOGBOOK_MESSAGE: message, ATTR_DOMAIN: DOMAIN}
    if subject.entity_id is not None:
        data[ATTR_ENTITY_ID] = subject.entity_id
    hass.bus.async_fire(EVENT_LOGBOOK_ENTRY, data)


async def async_log_text(hass: HomeAssistant, subject: Subject, key: str) -> None:
    """Add a logbook entry for a room with one of Weekheat's texts."""
    log_entry(hass, subject, (await async_texts(hass)).text(key))
