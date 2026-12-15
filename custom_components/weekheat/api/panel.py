"""The frontend's bundle, the sidebar page and the room card (decisions.md, round 7, point 1).

One bundle, `frontend/weekheat.js` in the integration's folder, is served under `STATIC_URL`
with the integration's version in its URL (guideline F10). While Weekheat runs, it is the sidebar
page `/weekheat` (for every user, round 1, point 7) and is loaded on every page, so the room card
exists on dashboards without a resource of its own. Without Home Assistant's frontend (a minimal
installation, or the tests) there is no page; the WebSocket commands work all the same.
"""

from pathlib import Path
from typing import Final

from homeassistant.components import frontend, panel_custom
from homeassistant.components.http.server import StaticPathConfig
from homeassistant.core import CALLBACK_TYPE, HomeAssistant
from homeassistant.loader import async_get_integration

from ..const import DOMAIN

STATIC_URL: Final = "/weekheat_static"  # where the integration's frontend folder is served
FOLDER: Final = Path(__file__).parent.parent / "frontend"  # the folder with the bundle
BUNDLE: Final = "weekheat.js"  # the bundle's file name
PANEL_PATH: Final = "weekheat"  # the page's address: /weekheat
PANEL_ELEMENT: Final = "weekheat-panel"  # the page's element, defined by the bundle
PANEL_TITLE: Final = "Weekheat"  # the sidebar's entry; the integration's name in every language
PANEL_ICON: Final = "mdi:radiator"  # the sidebar's icon (round 9, point 2)


async def async_version(hass: HomeAssistant) -> str:
    """The integration's version, from its manifest."""
    return str((await async_get_integration(hass, DOMAIN)).version)


def bundle_url(version: str) -> str:
    """The bundle's URL; the version makes a new one bypass every cache (F10)."""
    return f"{STATIC_URL}/{BUNDLE}?v={version}"


async def async_serve_bundle(hass: HomeAssistant) -> None:
    """Serve the frontend folder (once, when Home Assistant loads Weekheat).

    Without cache headers: the browser asks again and gets "not modified", so a bundle rebuilt
    without a new version (the test instance) is never stale.
    """
    path = StaticPathConfig(STATIC_URL, str(FOLDER), cache_headers=False)
    await hass.http.async_register_static_paths([path])


async def async_show_frontend(hass: HomeAssistant, version: str) -> CALLBACK_TYPE:
    """Add the page and load the bundle on every page; what removes both again."""
    if "frontend" not in hass.config.components:
        return lambda: None
    url = bundle_url(version)
    await async_add_page(hass, url)
    frontend.add_extra_js_url(hass, url)

    def hide() -> None:
        """Remove the page and stop loading the bundle."""
        frontend.async_remove_panel(hass, PANEL_PATH, warn_if_unknown=False)
        frontend.remove_extra_js_url(hass, url)

    return hide


async def async_add_page(hass: HomeAssistant, url: str) -> None:
    """The sidebar page, for every user, its element from the bundle at `url`."""
    await panel_custom.async_register_panel(
        hass,
        frontend_url_path=PANEL_PATH,
        webcomponent_name=PANEL_ELEMENT,
        sidebar_title=PANEL_TITLE,
        sidebar_icon=PANEL_ICON,
        module_url=url,
        require_admin=False,
    )
