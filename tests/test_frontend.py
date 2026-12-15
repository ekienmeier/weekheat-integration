"""The frontend's bundle as the integration ships and serves it (guidelines F10, F15)."""

import json
import re

from custom_components.weekheat.api.panel import BUNDLE, FOLDER

from .sources import ROOT

MAX_BYTES = 300 * 1024  # F15: the bundle stays under 300 kB


def test_the_bundle_belongs_to_this_version() -> None:
    """frontend/src/version.js names the manifest's version, so a snapshot of another version
    means the browser has an old bundle (F10)."""
    manifest = json.loads((FOLDER.parent / "manifest.json").read_text(encoding="utf-8"))
    source = (ROOT / "frontend" / "src" / "version.js").read_text(encoding="utf-8")
    found = re.search(r"VERSION = '([^']+)'", source)
    assert found is not None
    assert found.group(1) == manifest["version"]


def test_the_bundle_is_small_enough() -> None:
    """Under 300 kB, not minified (it names its modules)."""
    bundle = (FOLDER / BUNDLE).read_text(encoding="utf-8")
    assert len(bundle.encode()) < MAX_BYTES
    assert "frontend/src/elements/panel.js" in bundle
