"""The layers of docs/coding-guidelines.md (A2, A3), checked on the source; nothing is imported.

Each module of the integration belongs to a layer: `const.py` to "base"; `domain/`, `storage/` and
`runtime/` each to their own; everything else is a surface: `config_flow.py` together with `flows/`,
`api/`, and every other top-level module (`__init__.py`, the platforms, repairs, diagnostics) on its
own. A module imports only from its own layer and the layers below it; surfaces never import each
other, except that `__init__.py` wires `api/` (decisions.md, *`__init__.py` wires the frontend's
API*), and nobody imports another module's private (`_name`) names. `domain/` imports nothing from
Home Assistant and reads no clock (A3).
"""

import ast
from collections.abc import Iterator
from pathlib import Path

from .sources import INTEGRATION, python_files

BELOW = {  # the layers each lower layer may import, besides its own
    "base": set(),
    "domain": {"base"},
    "storage": {"domain", "base"},
    "runtime": {"storage", "domain", "base"},
}
SURFACE_BELOW = {"runtime", "storage", "domain", "base"}  # what every surface may import
GROUP = {"const": "base", "config_flow": "flows"}  # top-level modules that belong to another layer
WIRED = {("__init__", "api")}  # (surface, surface) pairs where the first sets the second up
CLOCK = {"now", "utcnow", "today", "time", "monotonic"}  # calls that read the clock (A3)


def layer(module: str) -> str:
    """The layer of a module, given as a dotted name below the integration ("domain.periods" ->
    "domain"); a top-level surface is its own layer."""
    first = module.partition(".")[0]
    return GROUP.get(first, first)


def is_allowed(importer: str, target: str) -> bool:
    """Whether a module of layer `importer` may import from layer `target`."""
    is_wired = (importer, target) in WIRED
    return is_wired or target == importer or target in BELOW.get(importer, SURFACE_BELOW)


def module_name(path: Path) -> str:
    """The dotted name of a module below the integration; "__init__" for the integration's own."""
    parts = path.relative_to(INTEGRATION).with_suffix("").parts
    return ".".join(parts).removesuffix(".__init__") or "__init__"


def relative_targets(node: ast.ImportFrom, package: tuple[str, ...]) -> list[tuple[str, list[str]]]:
    """(module, imported names) of a relative import made in `package`."""
    base = package[: len(package) - node.level + 1]
    target = ".".join((*base, *(node.module or "").split("."))).strip(".")
    names = [alias.name for alias in node.names]
    if node.module:
        return [(target, names)]
    return [(f"{target}.{name}".strip("."), []) for name in names]  # `from . import x`: modules


def internal_imports(path: Path, tree: ast.Module) -> Iterator[tuple[str, list[str]]]:
    """(module below the integration, imported names) of every import of the integration's own
    modules in one source file."""
    package = path.relative_to(INTEGRATION).with_suffix("").parts[:-1]
    for node in ast.walk(tree):
        if isinstance(node, ast.ImportFrom) and node.level:
            yield from relative_targets(node, package)
        elif isinstance(node, ast.ImportFrom) and (node.module or "").startswith(
            "custom_components"
        ):
            target = (
                node.module.removeprefix("custom_components.weekheat").strip(".")
                if node.module
                else ""
            )
            yield target or "__init__", [alias.name for alias in node.names]


def external_modules(tree: ast.Module) -> Iterator[str]:
    """Every absolute module a source file imports (for A3)."""
    for node in ast.walk(tree):
        if isinstance(node, ast.Import):
            yield from (alias.name for alias in node.names)
        elif isinstance(node, ast.ImportFrom) and not node.level and node.module:
            yield node.module


def clock_reads(tree: ast.Module) -> Iterator[int]:
    """The lines of calls that read the clock (`datetime.now()`, `time.time()`, ...)."""
    for node in ast.walk(tree):
        called = node.func if isinstance(node, ast.Call) else None
        if isinstance(called, ast.Attribute) and called.attr in CLOCK:
            yield node.lineno


def purity_violations(module: str, tree: ast.Module) -> set[str]:
    """A3 for one module of `domain/`: Home Assistant imports and clock reads."""
    found = {
        f"{module} imports {name}"
        for name in external_modules(tree)
        if name.startswith("homeassistant")
    }
    return found | {f"{module}:{line} reads the clock" for line in clock_reads(tree)}


def violations_in(path: Path, tree: ast.Module) -> set[str]:
    """Every layer rule one module of the integration breaks, as readable lines."""
    module = module_name(path)
    found = set()
    for target, names in internal_imports(path, tree):
        if not is_allowed(layer(module), layer(target)):
            found.add(f"{module} imports {target}")
        found |= {
            f"{module} imports private {target}.{name}" for name in names if name.startswith("_")
        }
    return found | (purity_violations(module, tree) if layer(module) == "domain" else set())


def violations(files: list[tuple[Path, str]]) -> set[str]:
    """Every layer rule broken in `files`, given as (path in the integration, source text)."""
    return set().union(*(violations_in(path, ast.parse(text)) for path, text in files))


def test_the_integration_keeps_its_layers() -> None:
    """No module of the integration breaks A2 or A3."""
    files = [(path, path.read_text(encoding="utf-8")) for path in python_files(INTEGRATION)]
    assert violations(files) == set()


def test_a_lower_layer_may_not_import_a_higher_one() -> None:
    """The check itself works: `domain/` importing from `runtime/` is reported."""
    found = violations([(INTEGRATION / "domain" / "days.py", "from ..runtime.entry import X\n")])
    assert found == {"domain.days imports runtime.entry"}


def test_surfaces_may_not_import_each_other() -> None:
    """The check itself works: a platform importing the config flow is reported."""
    found = violations([(INTEGRATION / "climate.py", "from .config_flow import TITLE\n")])
    assert found == {"climate imports config_flow"}


def test_only_init_may_wire_the_api() -> None:
    """`__init__.py` may import `api/`; a platform may not."""
    wired = violations([(INTEGRATION / "__init__.py", "from .api import async_setup_api\n")])
    assert wired == set()
    found = violations([(INTEGRATION / "sensor.py", "from .api import async_setup_api\n")])
    assert found == {"sensor imports api"}


def test_the_domain_stays_pure() -> None:
    """The check itself works: Home Assistant imports and clock reads in `domain/` are reported."""
    lines = [
        "from homeassistant.core import State",
        "from datetime import datetime",
        "NOW = datetime.now()",
    ]
    text = "\n".join(lines)
    found = violations([(INTEGRATION / "domain" / "days.py", text)])
    assert found == {"domain.days imports homeassistant.core", "domain.days:3 reads the clock"}
