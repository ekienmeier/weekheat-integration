"""The release tool, `tools/release.py` (decisions.md, round 10, point 5)."""

import importlib.util
import shutil
import tomllib
from pathlib import Path
from types import ModuleType

import pytest

from .sources import ROOT


def release_tool() -> ModuleType:
    """`tools/release.py`."""
    spec = importlib.util.spec_from_file_location("release", ROOT / "tools" / "release.py")
    assert spec is not None
    assert spec.loader is not None
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


def copy_of_versioned(tool: ModuleType, folder: Path) -> Path:
    """A copy of the files that name the version, in `folder`."""
    for path in (tool.MANIFEST, *tool.VERSIONED):
        (folder / path).parent.mkdir(parents=True, exist_ok=True)
        shutil.copy(ROOT / path, folder / path)
    return folder


def test_a_version_is_set_in_every_file(tmp_path: Path) -> None:
    """The manifest, pyproject.toml, uv.lock and version.js all name the new version."""
    tool = release_tool()
    root = copy_of_versioned(tool, tmp_path)
    changed = tool.set_versions(root, "0.1.0")
    assert len(changed) == 4
    assert '"version": "0.1.0"' in (root / tool.MANIFEST).read_text(encoding="utf-8")
    project = tomllib.loads((root / "pyproject.toml").read_text(encoding="utf-8"))
    assert project["project"]["version"] == "0.1.0"
    lock = tomllib.loads((root / "uv.lock").read_text(encoding="utf-8"))
    ours = [each for each in lock["package"] if each["name"] == "weekheat-integration"]
    assert ours[0]["version"] == "0.1.0"
    version_js = (root / "frontend" / "src" / "version.js").read_text(encoding="utf-8")
    assert "VERSION = '0.1.0'" in version_js


def test_only_plain_versions_and_short_subjects_are_taken() -> None:
    """X.Y.Z without a suffix; a summary, the subject at most 72 characters."""
    tool = release_tool()
    tool.check_version("1.20.3")
    for wrong in ("0.1", "v0.1.0", "0.1.0-alpha.1"):
        with pytest.raises(tool.ReleaseError, match="not a version"):
            tool.check_version(wrong)
    assert tool.subject("First release.", "0.1.0") == "First release (0.1.0)"
    for wrong in ("  ", "x" * 70):
        with pytest.raises(tool.ReleaseError, match="subject"):
            tool.subject(wrong, "0.1.0")


def test_a_file_without_its_version_is_refused() -> None:
    """A pattern that finds nothing stops the release instead of leaving a file behind."""
    tool = release_tool()
    with pytest.raises(tool.ReleaseError, match="no version found"):
        tool.replaced("nothing here", r"(VERSION = ')[^']+(')", "0.1.0")
