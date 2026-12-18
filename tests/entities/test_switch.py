"""The room's switch *Zeitplan* (switch.py; decisions.md, round 2, point 4; round 5, point 5)."""

from dataclasses import replace

import pytest
from homeassistant.const import ATTR_ENTITY_ID, EntityCategory
from homeassistant.helpers import area_registry as ar
from homeassistant.helpers import entity_registry as er

from custom_components.weekheat.storage.codec import RoomRecord

from ..domain.room_sim import STARTER
from ..flows.card import AUTOMATION, install_card
from ..runtime.home import A, B, Home

SWITCH = "switch.bad_schedule"  # the room's *Zeitplan* (in English, the tests' language)


async def switch(home: Home, action: str) -> None:
    """Switch *Zeitplan* and let it finish."""
    await home.hass.services.async_call("switch", action, {ATTR_ENTITY_ID: SWITCH}, blocking=True)
    await home.settle()


async def test_off_leaves_the_room_alone(home: Home) -> None:
    """Paused at 05:30: 06:00 writes nothing; the switch is a configuration entity."""
    await home.start()
    home.take()
    assert home.hass.states.is_state(SWITCH, "on")
    await home.at("05:30")
    await switch(home, "turn_off")
    assert home.hass.states.is_state(SWITCH, "off")
    await home.at("06:00")
    assert home.take() == []
    entity = er.async_get(home.hass).async_get(SWITCH)
    assert entity is not None
    assert entity.entity_category is EntityCategory.CONFIG


async def test_on_runs_the_room_at_once(home: Home) -> None:
    """Back on at 06:10: 21 °C at once, and the choice outlives a reload."""
    entry = await home.start({"bad": RoomRecord(STARTER, is_scheduled=False)})
    home.take()
    await home.at("06:10")
    await switch(home, "turn_on")
    assert home.take() == [(A, 21.0), (B, 21.0)]
    assert await home.hass.config_entries.async_reload(entry.entry_id)
    await home.settle()
    assert home.hass.states.is_state(SWITCH, "on")


async def test_on_takes_an_imported_room_over_from_the_card(home: Home) -> None:
    """A room imported paused: switching it on turns the card's automation off first."""
    turned_off = install_card(home)
    await home.start({"bad": RoomRecord(STARTER, is_scheduled=False)}, unique_id=AUTOMATION)
    await switch(home, "turn_on")
    assert turned_off == [AUTOMATION]
    await switch(home, "turn_off")
    await switch(home, "turn_on")
    assert turned_off == [AUTOMATION]  # already off: nothing to take over


async def test_taking_over_keeps_what_changed_meanwhile(
    home: Home, monkeypatch: pytest.MonkeyPatch
) -> None:
    """The heating is switched off while the card's automation is turned off: it stays off."""
    entry = await home.start({"bad": RoomRecord(STARTER, is_scheduled=False)}, unique_id=AUTOMATION)
    store = entry.runtime_data.store

    async def take_over(*_: object) -> None:
        """Someone switches Bad's heating off meanwhile."""
        record = store.record("bad")
        assert record is not None
        await store.async_save_now("bad", replace(record, is_heating_on=False))

    monkeypatch.setattr("custom_components.weekheat.runtime.room.async_take_over", take_over)
    await switch(home, "turn_on")
    record = store.record("bad")
    assert record is not None
    assert (record.is_scheduled, record.is_heating_on) == (True, False)


async def test_its_entity_id_follows_home_assistants_language(home: Home) -> None:
    """In German, with the room in the area "Bad": `switch.bad_zeitplan`."""
    home.hass.config.language = "de"
    ar.async_get(home.hass).async_create("Bad")
    await home.start()
    assert home.hass.states.is_state("switch.bad_zeitplan", "on")
