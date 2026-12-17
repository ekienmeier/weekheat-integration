"""The sidebar page and the bundle on every page (api/panel.py; decisions.md, round 7, point 1)."""

import hashlib

from homeassistant.components.frontend import DATA_EXTRA_MODULE_URL, DATA_PANELS, UrlManager
from pytest_homeassistant_custom_component.typing import ClientSessionGenerator

from custom_components.weekheat.api.panel import BUNDLE, FOLDER, PANEL_ICON, PANEL_PATH, STATIC_URL

from ..runtime.home import Home

TAG = hashlib.sha256((FOLDER / BUNDLE).read_bytes()).hexdigest()[:12]  # the bundle's hash
URL = f"/weekheat_static/weekheat.js?v=0.0.0-{TAG}"  # its URL at the test's version


def with_frontend(home: Home) -> UrlManager:
    """Pretend Home Assistant's frontend is set up (its files are not in the test harness);
    the URLs every page loads."""
    home.hass.config.components.add("frontend")
    urls = UrlManager(lambda _change, _url: None, [])
    home.hass.data[DATA_EXTRA_MODULE_URL] = urls
    return urls


async def test_the_page_is_in_the_sidebar_for_everyone(home: Home) -> None:
    """While Weekheat runs: /weekheat with the radiator, for every user, from the bundle at a URL
    with the version and the bundle's hash, so a rebuilt bundle is never taken from a cache."""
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


async def test_the_bundle_is_served(home: Home, hass_client: ClientSessionGenerator) -> None:
    """Home Assistant serves the bundle under /weekheat_static, without caching it for long."""
    await home.start()
    response = await (await hass_client()).get(f"{STATIC_URL}/{BUNDLE}?v=0.0.0")
    assert response.status == 200
    assert "weekheat-panel" in await response.text()
    assert "max-age=31" not in response.headers.get("Cache-Control", "")
