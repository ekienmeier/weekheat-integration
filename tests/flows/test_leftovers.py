"""weekheat-card's leftovers in Repairs (runtime/leftovers.py; decisions.md, round 6, point 10)."""

from homeassistant.const import ATTR_ENTITY_ID
from homeassistant.helpers import issue_registry as ir

from custom_components.weekheat.const import DOMAIN
from custom_components.weekheat.storage.codec import RoomRecord

from ..domain.room_sim import STARTER
from ..runtime.home import Home
from .card import AUTOMATION, FREI, STATE, SWITCH, WERKTAG, install_card

ISSUE = "card_leftovers"  # the issue's id
DAY_SCRIPT = "script.weekheat_day"  # the card's day script
PAUSED = {"bad": RoomRecord(STARTER, is_scheduled=False)}  # Bad as the import leaves it


def listed(home: Home) -> str | None:
    """The leftovers the issue lists; None without an issue."""
    issue = ir.async_get(home.hass).async_get_issue(DOMAIN, ISSUE)
    if issue is None:
        return None
    assert issue.translation_placeholders is not None
    return issue.translation_placeholders["items"]


async def take_over(home: Home) -> None:
    """Switch Bad's *Zeitplan* on."""
    data = {ATTR_ENTITY_ID: "switch.bad_schedule"}
    await home.hass.services.async_call("switch", "turn_on", data, blocking=True)
    await home.settle()


async def test_taking_the_last_room_over_lists_the_leftovers(home: Home) -> None:
    """While the card runs Bad: no issue; taken over: its automation, helpers and script."""
    install_card(home)
    home.hass.states.async_set(DAY_SCRIPT, "off", {"friendly_name": "Weekheat Tag"})
    await home.start(PAUSED, unique_id=AUTOMATION)
    assert listed(home) is None
    await take_over(home)
    items = listed(home)
    assert items is not None
    for entity_id in (AUTOMATION, WERKTAG, FREI, STATE, SWITCH, DAY_SCRIPT):
        assert f"(`{entity_id}`)" in items
    assert items.startswith("- Weekheat Bad (`automation.weekheat_bad`)")


async def test_the_issue_goes_when_everything_is_deleted(home: Home) -> None:
    """Deleted one by one: the list shrinks, and goes with the automation, the last one."""
    install_card(home)
    await home.start(PAUSED, unique_id=AUTOMATION)
    await take_over(home)
    for entity_id in (WERKTAG, FREI, STATE, SWITCH):
        home.hass.states.async_remove(entity_id)
    await home.at("05:16")
    assert listed(home) == "- Weekheat Bad (`automation.weekheat_bad`)"
    home.hass.states.async_remove(AUTOMATION)
    await home.settle()
    assert listed(home) is None


async def test_a_card_room_not_imported_keeps_the_card(home: Home) -> None:
    """The card's room is not a Weekheat room: nothing is listed, even with its automation off."""
    install_card(home)
    home.hass.states.async_set(AUTOMATION, "off")
    entry = await home.start()
    assert listed(home) is None
    assert await home.hass.config_entries.async_unload(entry.entry_id)


async def test_unloading_withdraws_the_issue(home: Home) -> None:
    """Unloaded: the issue goes (it comes back with the next start)."""
    install_card(home)
    home.hass.states.async_set(AUTOMATION, "off")
    entry = await home.start(PAUSED, unique_id=AUTOMATION)
    assert listed(home) is not None
    assert await home.hass.config_entries.async_unload(entry.entry_id)
    assert listed(home) is None
