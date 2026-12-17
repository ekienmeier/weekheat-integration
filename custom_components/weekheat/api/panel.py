"""The frontend's bundle, the sidebar page and the room card (decisions.md, round 7, point 1).

One bundle, `frontend/weekheat.js` in the integration's folder, is served under `STATIC_URL`
with the integration's version and a hash of its content in its URL (guideline F10): an install
from a commit keeps the version, and a browser would keep the old bundle at the same URL. While
Weekheat runs, it is the sidebar page `/weekheat` (for every user, round 1, point 7) and is
loaded on every page, so the room card exists on dashboards without a resource of its own.
Without Home Assistant's frontend (a minimal installation, or the tests) there is no page; the
WebSocket commands work all the same.
"""

import hashlib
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
TAG_LENGTH: Final = 12  # the hex digits of the bundle's hash in its URL


async def async_version(hass: HomeAssistant) -> str:
    """The integration's version, from its manifest."""
    return str((await async_get_integration(hass, DOMAIN)).version)


async def async_bundle_tag(hass: HomeAssistant) -> str:
    """The integration's version and a short hash of the bundle, read in the executor."""
    content = await hass.async_add_executor_job((FOLDER / BUNDLE).read_bytes)
    digest = hashlib.sha256(content).hexdigest()[:TAG_LENGTH]
    return f"{await async_version(hass)}-{digest}"


def bundle_url(tag: str) -> str:
    """The bundle's URL; a new version or a rebuilt bundle bypasses every cache (F10)."""
    return f"{STATIC_URL}/{BUNDLE}?v={tag}"


async def async_serve_bundle(hass: HomeAssistant) -> None:
    """Serve the frontend folder (once, when Home Assistant loads Weekheat).

    Without long cache headers; a rebuilt bundle gets a new URL (`async_bundle_tag`).
    """
    path = StaticPathConfig(STATIC_URL, str(FOLDER), cache_headers=False)
    await hass.http.async_register_static_paths([path])


async def async_show_frontend(hass: HomeAssistant) -> CALLBACK_TYPE:
    """Add the page and load the bundle on every page; what removes both again."""
    if "frontend" not in hass.config.components:
        return lambda: None
    url = bundle_url(await async_bundle_tag(hass))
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
