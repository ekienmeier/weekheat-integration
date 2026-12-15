"""weekheat-card's leftovers in Repairs (decisions.md, round 6, point 10).

Once every room automation of the card is a Weekheat room and switched off (taken over), one
Repairs issue lists what the card left: the automations, their schedule helpers, state helpers
and heating switches, and the card's scripts, with links to where they are deleted. Weekheat
deletes nothing itself. The issue is checked once Home Assistant runs, every 15 minutes and when a
card automation changes; it goes when nothing is left, and when Weekheat is unloaded.
"""

from collections.abc import Collection
from typing import Final

from homeassistant.core import CALLBACK_TYPE, HomeAssistant, callback
from homeassistant.helpers import issue_registry as ir
from homeassistant.helpers.event import async_track_state_change_event

from ..const import DOMAIN
from .card_reader import card_automations, card_entities
from .repairs import start_repeating

LEFTOVERS_ISSUE: Final = "card_leftovers"  # the issue's id and translation key


def leftovers(hass: HomeAssistant, imported: Collection[str]) -> list[str]:
    """What the card left, once every room automation of it is imported (its entity id is a
    room's unique id) and off; nothing before."""
    automations = card_automations(hass)
    taken_over = all(not item.is_on and item.entity_id in imported for item in automations)
    return card_entities(hass, automations) if automations and taken_over else []


def items_text(hass: HomeAssistant, entity_ids: list[str]) -> str:
    """The leftovers as a Markdown list: "- Bad Werktag (`schedule.bad_werktag`)"."""
    states = (hass.states.get(entity_id) for entity_id in entity_ids)
    return "\n".join(f"- {state.name} (`{state.entity_id}`)" for state in states if state)


@callback
def check_leftovers(hass: HomeAssistant, imported: Collection[str]) -> None:
    """Report the card's leftovers, or withdraw the report when there are none."""
    found = leftovers(hass, imported)
    if not found:
        ir.async_delete_issue(hass, DOMAIN, LEFTOVERS_ISSUE)
        return
    ir.async_create_issue(
        hass,
        DOMAIN,
        LEFTOVERS_ISSUE,
        is_fixable=False,
        severity=ir.IssueSeverity.WARNING,
        translation_key=LEFTOVERS_ISSUE,
        translation_placeholders={"items": items_text(hass, found)},
    )


def start_leftover_checks(hass: HomeAssistant, imported: Collection[str]) -> CALLBACK_TYPE:
    """Check for leftovers now and then (see the module); what is returned stops it."""
    automations = [automation.entity_id for automation in card_automations(hass)]
    check = callback(lambda *_changed: check_leftovers(hass, imported))  # a card automation changed
    stop_tracking = async_track_state_change_event(hass, automations, check)
    stop_repeating = start_repeating(
        hass, check, lambda: ir.async_delete_issue(hass, DOMAIN, LEFTOVERS_ISSUE)
    )

    @callback
    def stop() -> None:
        """Stop checking and withdraw the report."""
        stop_tracking()
        stop_repeating()

    return stop
