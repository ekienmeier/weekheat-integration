"""The logbook entry of each run that wrote (runtime/logbook.py), in English and German."""

from .home import WINDOW, A, Home


async def test_a_period_is_logged_with_its_plan(home: Home) -> None:
    """06:00: one entry for both thermostats, naming the plan and the period's start."""
    await home.start()
    home.logged.clear()
    await home.at("06:00")
    assert home.logged == ["Bad: 21 °C – Werktag, from 06:00"]


async def test_entries_are_in_home_assistants_language(home: Home) -> None:
    """German: "ab", and a decimal comma."""
    home.hass.config.language = "de"
    await home.start()
    await home.at("08:00")
    home.logged.clear()
    home.thermostat(A, 20.5)
    home.hass.states.async_set(WINDOW, "on")
    await home.at("08:01")
    home.hass.states.async_set(WINDOW, "off")
    await home.settle()
    assert home.logged == [
        "Bad: 5 °C – Fenster offen",
        "Bad: bad a 20,5 °C, bad b 17 °C – Fenster zu",
    ]


async def test_a_thermostat_that_did_not_report_is_named(home: Home) -> None:
    """A does not answer at 06:00: the entry says so."""
    await home.start()
    home.deaf.add(A)
    home.logged.clear()
    await home.at("06:01")
    assert home.logged == ["Bad: 21 °C – Werktag, from 06:00; not reported: bad a"]


async def test_a_run_that_writes_nothing_is_not_logged(home: Home) -> None:
    """The ticks between periods write nothing, so nothing is logged."""
    await home.start()
    await home.at("06:00")
    home.logged.clear()
    await home.at("06:50")
    assert home.logged == []
