"""The icon in the integration's brand folder (decisions.md, round 9)."""

import importlib.util
from types import ModuleType

import pytest
from PIL import Image

from .sources import ROOT


def brand_tool() -> ModuleType:
    """`tools/brand.py`, which draws the icon."""
    spec = importlib.util.spec_from_file_location("brand", ROOT / "tools" / "brand.py")
    assert spec is not None
    assert spec.loader is not None
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


@pytest.mark.parametrize(("name", "size"), [("icon.png", 256), ("icon@2x.png", 512)])
def test_the_icon_is_what_the_tool_draws(name: str, size: int) -> None:
    """Each file has its size and is what `uv run tools/brand.py` draws now."""
    tool = brand_tool()
    with Image.open(tool.BRAND / name) as found:
        assert found.size == (size, size)
        assert found.convert("RGBA").tobytes() == tool.icon(size).tobytes()
