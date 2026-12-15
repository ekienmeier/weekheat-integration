"""The sidebar page and the bundle on every page (api/panel.py; decisions.md, round 7, point 1)."""

from homeassistant.components.frontend import DATA_EXTRA_MODULE_URL, DATA_PANELS, UrlManager

from custom_components.weekheat.api.panel import PANEL_ICON, PANEL_PATH

from ..runtime.home import Home

URL = "/weekheat_static/weekheat.js?v=0.0.0"  # the bundle's URL at the test's version


def with_frontend(home: Home) -> UrlManager:
    """Pretend Home Assistant's frontend is set up (its files are not in the test harness);
    the URLs every page loads."""
    home.hass.config.components.add("frontend")
    urls = UrlManager(lambda _change, _url: None, [])
    home.hass.data[DATA_EXTRA_MODULE_URL] = urls
    return urls


async def test_the_page_is_in_the_sidebar_for_everyone(home: Home) -> None:
    """While Weekheat runs: /weekheat with the radiator, for every user, from the bundle."""
    urls = with_frontend(home)
    await home.start()
    panel = home.hass.data[DATA_PANELS][PANEL_PATH]
    assert (panel.sidebar_title, panel.sidebar_icon, panel.require_admin) == (
        "Weekheat",
        PANEL_ICON,
        False,
    )
    assert panel.config is not None
    assert panel.config["_panel_custom"]["module_url"] == URL
    assert URL in urls.urls


async def test_unloading_removes_the_page(home: Home) -> None:
    """Unloaded: no page, and the bundle is no longer loaded on every page."""
    urls = with_frontend(home)
    entry = await home.start()
    assert await home.hass.config_entries.async_unload(entry.entry_id)
    assert PANEL_PATH not in home.hass.data[DATA_PANELS]
    assert URL not in urls.urls


async def test_without_the_frontend_there_is_no_page(home: Home) -> None:
    """A Home Assistant without its frontend: Weekheat runs, without a page."""
    await home.start()
    assert PANEL_PATH not in home.hass.data.get(DATA_PANELS, {})
