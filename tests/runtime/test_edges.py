"""The runtime where things go wrong or change (runtime/): failing actions, reloads, odd values."""

import pytest

from custom_components.weekheat.runtime.readings import number
from custom_components.weekheat.storage.codec import RoomRecord
from custom_components.weekheat.storage.settings import KEYWORD_RULES
from custom_components.weekheat.storage.store import STORE_KEY

from ..domain.room_sim import STARTER
from ..storage.old_store import old_room, old_storage
from .home import A, B, Home


async def test_an_off_thermostat_is_switched_to_heat_first(home: Home) -> None:
    """A is off at 06:00: it is set to heat, then to 21 °C."""
    await home.start()
    home.thermostat(A, 5, "off")
    await home.at("06:00")
    state = home.hass.states.get(A)
    assert state is not None
    assert (state.state, home.setpoint(A)) == ("heat", 21.0)


async def test_a_failing_action_leaves_the_other_thermostat_be(home: Home) -> None:
    """B's action fails: A still gets 21 °C, and the run goes on."""
    await home.start()
    home.take()
    home.failing.add(B)
    await home.at("06:00")
    assert home.take() == [(A, 21.0)]


async def test_without_workday_the_weekday_decides(home: Home) -> None:
    """workday.check_date is missing: Monday is a working day by the Workday sensor's days."""
    home.hass.services.async_remove("workday", "check_date")
    await home.start()
    await home.at("08:00")
    assert home.setpoint(A) == 17.0


async def test_new_options_restart_weekheat(home: Home) -> None:
    """Changed options reload the entry: a new runtime starts."""
    entry = await home.start()
    before = entry.runtime_data
    home.hass.config_entries.async_update_entry(entry, options={})
    await home.settle()
    assert entry.runtime_data is not before


async def test_a_room_without_a_record_gets_the_starter_plans(home: Home) -> None:
    """No stored plans for the room: it gets the starter plans, named in English, and runs."""
    entry = await home.start({})
    record = entry.runtime_data.store.record("bad")
    assert record is not None
    assert [plan.name for plan in record.plans.plans] == ["Working day", "Weekend"]
    await home.at("06:00")
    assert home.setpoint(A) == 21.0


async def test_a_record_prepared_by_a_flow_is_adopted(home: Home) -> None:
    """A flow stored the room under its unique id: the room gets that record; others are dropped."""
    paused = RoomRecord(STARTER, is_scheduled=False)
    entry = await home.start(
        {"room-key": paused, "gone": RoomRecord(STARTER)}, unique_id="room-key"
    )
    store = entry.runtime_data.store
    assert (store.room_ids(), store.record("bad")) == (["bad"], paused)


async def test_a_change_just_before_a_reload_is_kept(home: Home) -> None:
    """A run's memory, not yet written, is written on unload, so the reload reads it."""
    entry = await home.start()
    await home.at("06:00")
    await home.hass.config_entries.async_reload(entry.entry_id)
    await home.settle()
    record = entry.runtime_data.store.record("bad")
    assert record is not None
    assert record.memory.applied_c == {A: 21.0, B: 21.0}


async def test_removing_weekheat_deletes_its_store(home: Home) -> None:
    """Removing the config entry deletes `.storage/weekheat`."""
    entry = await home.start()
    await home.hass.config_entries.async_remove(entry.entry_id)
    await home.settle()
    assert STORE_KEY not in home.hass_storage


@pytest.mark.parametrize(
    ("value", "expected"), [(True, None), ("abc", None), ([], None), ("2.5", 2.5), (3, 3.0)]
)
def test_numbers_of_states(value: object, expected: float | None) -> None:
    """Only numbers and number texts are numbers."""
    assert number(value) == expected


async def test_keyword_rules_of_before_move_to_the_plans(home: Home) -> None:
    """Options of before round 12 with keyword rules: each keyword moves to the plan it names (to
    the holiday plan for a free day), and the rules leave the options."""
    rules = [{"keyword": "Urlaub", "plan": None}, {"keyword": "Homeoffice", "plan": "werktag"}]
    entry = await home.start(legacy={KEYWORD_RULES: rules})
    record = entry.runtime_data.store.record("bad")
    assert record is not None
    assert [plan.keywords for plan in record.plans.plans] == [
        ("Homeoffice",),
        ("schulfrei", "Urlaub"),
    ]
    assert KEYWORD_RULES not in entry.options


async def test_a_store_of_before_round_12_gets_the_week(home: Home) -> None:
    """A store 1.2: the home gets two day types named in English, the room its week in them."""
    rooms = {"bad": old_room(RoomRecord(STARTER))}
    home.hass_storage[STORE_KEY] = old_storage(2, {"rooms": rooms, "order": ["bad"]})
    entry = await home.start(rooms=None, keep_store=True)
    store = entry.runtime_data.store
    week = store.week()
    record = store.record("bad")
    assert week is not None
    assert record is not None
    assert [kind.name for kind in week.day_types] == ["Weekday", "Weekend"]
    assert dict(record.plans.week.plan_id_by_day_type) == {"weekday": "werktag", "weekend": "frei"}
    await home.at("08:00")
    assert home.setpoint(A) == 17.0
