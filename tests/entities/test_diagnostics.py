"""*Download diagnostics* on the integration and its devices (diagnostics.py; decisions.md, round 2,
point 10)."""

from homeassistant.helpers import device_registry as dr
from pytest_homeassistant_custom_component.components.diagnostics import (
    get_diagnostics_for_config_entry,
    get_diagnostics_for_device,
)
from pytest_homeassistant_custom_component.typing import ClientSessionGenerator

from custom_components.weekheat.const import DOMAIN

from ..runtime.home import A, Home


async def test_the_entry_has_the_days_and_every_room(
    home: Home, hass_client: ClientSessionGenerator
) -> None:
    """The options, eight days and Bad with its plans, status and last run."""
    entry = await home.start()  # its first run writes Off
    found = await get_diagnostics_for_config_entry(home.hass, hass_client, entry)
    assert found["options"] == dict(entry.options)
    assert isinstance(found["days"], list)
    assert len(found["days"]) == 8
    assert isinstance(found["rooms"], dict)
    bad = found["rooms"]["bad"]
    assert isinstance(bad, dict)
    assert bad["status"]["state"] == "plan"  # type: ignore[index]
    assert bad["last_run"]["run"]["writes"][0]["entity_id"] == A  # type: ignore[index]


async def test_a_device_has_its_room_or_the_days(
    home: Home, hass_client: ClientSessionGenerator
) -> None:
    """Bad's device: Bad; the home device: the days."""
    entry = await home.start()
    devices = dr.async_get(home.hass)
    bad = devices.async_get_device_by_identifier((DOMAIN, "bad"), entry.entry_id)
    weekheat = devices.async_get_device_by_identifier((DOMAIN, entry.entry_id), entry.entry_id)
    assert bad is not None
    assert weekheat is not None
    room = await get_diagnostics_for_device(home.hass, hass_client, entry, bad)
    assert room["config"]["thermostats"][0] == A  # type: ignore[index]
    assert list(await get_diagnostics_for_device(home.hass, hass_client, entry, weekheat)) == [
        "days"
    ]
