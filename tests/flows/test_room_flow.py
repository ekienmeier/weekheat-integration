"""*+ Add room* and a room's *Reconfigure* (flows/room.py, round 6, points 5 and 6)."""

from homeassistant.data_entry_flow import FlowResultType
from homeassistant.helpers import device_registry as dr

from custom_components.weekheat.const import DOMAIN
from custom_components.weekheat.flows.forms import NAME
from custom_components.weekheat.storage.settings import (
    MARGIN,
    THERMOSTATS,
    WINDOW_DELAY,
    WINDOWS,
)

from ..runtime.home import KUECHE, A, B, Home
from .card import install_card
from .flow import async_room_steps


def new_room_id(home: Home, title: str) -> str:
    """The sub-entry id of the room with this title."""
    assert home.entry is not None
    return next(key for key, room in home.entry.subentries.items() if room.title == title)


async def test_a_new_room_gets_the_starter_plans_and_runs(home: Home) -> None:
    """A room with a thermostat no card automation runs: starter plans, *Zeitplan* on, 06:00."""
    home.thermostat(KUECHE, 5)
    entry = await home.start()
    result = await async_room_steps(home, entry, {NAME: "Küche", THERMOSTATS: [KUECHE]})
    assert result["type"] is FlowResultType.CREATE_ENTRY
    record = entry.runtime_data.store.record(new_room_id(home, "Küche"))
    assert record is not None
    assert record.is_scheduled
    assert entry.subentries[new_room_id(home, "Küche")].data[MARGIN] == 0.1  # round 21
    await home.at("06:00")
    assert home.setpoint(KUECHE) == 21.0


async def test_a_room_the_card_still_runs_starts_paused(home: Home) -> None:
    """A thermostat of a card automation that is on: a step says why, the room starts paused."""
    entry = await home.start()
    install_card(home, [KUECHE])
    result = await async_room_steps(home, entry, {NAME: "Küche", THERMOSTATS: [KUECHE]})
    assert (result["step_id"], result["description_placeholders"]) == (
        "paused",
        {"automation": "Weekheat Bad"},
    )
    flows = home.hass.config_entries.subentries
    await flows.async_configure(result["flow_id"], {})
    await home.settle()
    record = entry.runtime_data.store.record(new_room_id(home, "Küche"))
    assert record is not None
    assert not record.is_scheduled


async def test_a_room_needs_a_name_and_a_thermostat(home: Home) -> None:
    """An empty name: the form asks again."""
    entry = await home.start()
    result = await async_room_steps(home, entry, {NAME: " ", THERMOSTATS: [KUECHE]})
    assert result["errors"] == {"base": "name_and_thermostats"}


async def test_reconfigure_changes_the_room_and_restarts_it(home: Home) -> None:
    """New devices are saved, and the room runs with them after the reload."""
    entry = await home.start()
    answer = {THERMOSTATS: [A], WINDOWS: [], WINDOW_DELAY: 60, MARGIN: 0.5}
    result = await async_room_steps(home, entry, answer, room_id="bad")
    assert result["reason"] == "reconfigure_successful"
    config = entry.runtime_data.rooms["bad"].config
    assert (config.thermostats, config.windows, config.margin_c) == ((A,), (), 0.5)
    assert B not in entry.subentries["bad"].data[THERMOSTATS]


async def test_reconfigure_needs_a_thermostat(home: Home) -> None:
    """No thermostat left: the form asks again."""
    entry = await home.start()
    answer = {THERMOSTATS: [], WINDOW_DELAY: 60, MARGIN: 0.5}
    result = await async_room_steps(home, entry, answer, room_id="bad")
    assert result["errors"] == {"base": "thermostats"}


async def test_removing_a_room_drops_its_record(home: Home) -> None:
    """Deleting the sub-entry reloads Weekheat, which forgets the room (round 4, point 7), and
    its device goes with it (Quality Scale, stale-devices)."""
    entry = await home.start()
    devices = dr.async_get(home.hass)
    room = next(
        each
        for each in dr.async_entries_for_config_entry(devices, entry.entry_id)
        if (DOMAIN, "bad") in each.identifiers
    )
    home.hass.config_entries.async_remove_subentry(entry, "bad")
    await home.settle()
    assert entry.runtime_data.store.room_ids() == []
    assert devices.async_get(room.id) is None
