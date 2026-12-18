"""The room's climate entity (climate.py; decisions.md, round 2, point 2)."""

import pytest
from homeassistant.components.climate.const import HVACAction, HVACMode
from homeassistant.const import ATTR_ENTITY_ID, ATTR_TEMPERATURE, EVENT_LOGBOOK_ENTRY
from homeassistant.core import State
from homeassistant.exceptions import ServiceValidationError
from homeassistant.helpers import area_registry as ar
from homeassistant.helpers import device_registry as dr
from homeassistant.helpers import entity_registry as er

from custom_components.weekheat.const import DOMAIN
from custom_components.weekheat.domain.constants import OFF_C
from custom_components.weekheat.storage.codec import RoomRecord

from ..domain.room_sim import STARTER
from ..runtime.home import A, B, Home

ROOM = "climate.bad"  # the room "Bad" as one thermostat


def room_state(home: Home) -> State:
    """The room entity's state."""
    state = home.hass.states.get(ROOM)
    assert state is not None
    return state


async def set_room(home: Home, action: str, **data: object) -> None:
    """Call a climate action on the room and let it finish."""
    await home.hass.services.async_call(
        "climate", action, {ATTR_ENTITY_ID: ROOM, **data}, blocking=True
    )
    await home.settle()


async def test_the_room_shows_its_plan_and_temperature(home: Home) -> None:
    """At 05:00 Off, at 06:00 21 °C; the room measures what its thermostats measure."""
    await home.start()
    state = room_state(home)
    assert (state.state, state.attributes[ATTR_TEMPERATURE]) == (HVACMode.HEAT, OFF_C)
    assert state.attributes["current_temperature"] == 19.0
    assert state.attributes["hvac_action"] == HVACAction.IDLE
    await home.at("06:00")
    assert room_state(home).attributes[ATTR_TEMPERATURE] == 21.0


async def test_a_heating_valve_makes_the_room_heat(home: Home) -> None:
    """A valve that heats below its setpoint: the room heats."""
    await home.start()
    await home.at("06:00")
    home.device(A).heat(is_heating=True)
    await home.settle()
    assert room_state(home).attributes["hvac_action"] == HVACAction.HEATING


async def test_a_setpoint_on_the_room_is_a_manual_change_for_all_thermostats(home: Home) -> None:
    """23 °C at 06:10 goes to both thermostats and holds until 07:00."""
    await home.start()
    await home.at("06:10")
    home.take()
    await set_room(home, "set_temperature", temperature=23)
    assert home.take() == [(A, 23.0), (B, 23.0)]
    assert room_state(home).attributes[ATTR_TEMPERATURE] == 23.0
    await home.at("06:50")
    assert home.take() == []
    await home.at("07:00")
    assert home.take() == [(A, 17.0), (B, 17.0)]


async def test_off_switches_the_heating_off_and_heat_back_on(home: Home) -> None:
    """Off: Off for both, and a setpoint is refused; heat: the plan again."""
    await home.start()
    await home.at("06:10")
    home.take()
    await set_room(home, "set_hvac_mode", hvac_mode=HVACMode.OFF)
    assert home.take() == [(A, OFF_C), (B, OFF_C)]
    assert room_state(home).attributes["hvac_action"] == HVACAction.OFF
    with pytest.raises(ServiceValidationError) as refused:
        await set_room(home, "set_temperature", temperature=23)
    assert refused.value.translation_key == "heating_off"
    await set_room(home, "set_temperature", temperature=21, hvac_mode=HVACMode.HEAT)
    assert room_state(home).state == HVACMode.HEAT
    assert home.take() == [(A, 21.0), (B, 21.0)]


async def test_a_setpoint_with_off_only_switches_the_heating_off(home: Home) -> None:
    """A temperature with the mode off: Off for both, no refusal."""
    await home.start()
    await home.at("06:10")
    home.take()
    await set_room(home, "set_temperature", temperature=23, hvac_mode=HVACMode.OFF)
    assert room_state(home).state == HVACMode.OFF
    assert home.take() == [(A, OFF_C), (B, OFF_C)]


async def test_a_paused_room_refuses_a_setpoint(home: Home) -> None:
    """*Zeitplan* off: setting a temperature is refused, nothing is written."""
    await home.start({"bad": RoomRecord(STARTER, is_scheduled=False)})
    home.take()
    with pytest.raises(ServiceValidationError) as refused:
        await set_room(home, "set_temperature", temperature=23)
    assert refused.value.translation_key == "paused"
    assert home.take() == []


async def test_the_room_is_a_device_in_its_area(home: Home) -> None:
    """The device "Bad" lands in the area "Bad"; the entity id comes from the room's name."""
    area = ar.async_get(home.hass).async_create("Bad")
    entry = await home.start()
    entity = er.async_get(home.hass).async_get(ROOM)
    assert entity is not None
    assert (entity.unique_id, entity.config_subentry_id) == ("bad_room", "bad")
    device = dr.async_get(home.hass).async_get(entity.device_id or "")
    assert device is not None
    assert (device.name, device.area_id, device.identifiers) == ("Bad", area.id, {(DOMAIN, "bad")})
    assert device.config_entry_id == entry.entry_id


async def test_the_logbook_entries_belong_to_the_room(home: Home) -> None:
    """A run's entry is attached to the room's climate entity."""
    attached: list[str | None] = []
    home.hass.bus.async_listen(
        EVENT_LOGBOOK_ENTRY, lambda event: attached.append(event.data.get(ATTR_ENTITY_ID))
    )
    await home.start()
    attached.clear()
    await home.at("06:00")
    assert attached == [ROOM]
