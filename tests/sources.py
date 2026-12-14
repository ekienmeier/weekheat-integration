"""The source files the rule tests check: the integration, the tools and the tests."""

from pathlib import Path

ROOT = Path(__file__).parent.parent  # the repository
INTEGRATION = ROOT / "custom_components" / "weekheat"  # the integration's package
CHECKED = (INTEGRATION, ROOT / "tools", ROOT / "tests")  # every folder the rules apply to


def python_files(*folders: Path) -> list[Path]:
    """Every Python file below `folders` (by default every CHECKED folder), sorted."""
    return sorted(path for folder in folders or CHECKED for path in folder.rglob("*.py"))


def relative(path: Path) -> str:
    """`path` relative to the repository, for messages and test ids."""
    return str(path.relative_to(ROOT))
