"""The rule of three (docs/coding-guidelines.md, D1), checked on the source.

The same code may appear twice; before it is written a third time, it becomes one shared function.
Every run of 1 to MAX_RUN consecutive statements that is big enough to matter (MIN_NODES syntax
nodes) is compared with names and constants left out, so code that only differs in its names or
values counts as the same. A review still looks for duplication this cannot see (D2, D3).
"""

import ast
from collections import defaultdict
from collections.abc import Iterator

from .sources import INTEGRATION, ROOT, python_files, relative

MAX_COPIES = 2  # the rule of three: a third copy is one too many
MAX_RUN = 3  # the longest run of statements compared (longer copies contain shorter ones)
MIN_NODES = 25  # smaller runs (a call, a return) repeat naturally and are not counted
CHECKED = (INTEGRATION, ROOT / "tools")  # tests repeat their set-ups on purpose and are left out


class Normalized(ast.NodeTransformer):
    """A syntax tree with every name, parameter and constant replaced by a placeholder."""

    def visit_Name(self, node: ast.Name) -> ast.AST:
        """A variable: only that it is one counts."""
        return ast.copy_location(ast.Name("_", node.ctx), node)

    def visit_arg(self, node: ast.arg) -> ast.AST:
        """A parameter: likewise."""
        return ast.copy_location(ast.arg("_"), node)

    def visit_Constant(self, node: ast.Constant) -> ast.AST:
        """A value: only its type counts."""
        return ast.copy_location(ast.Constant(type(node.value).__name__), node)


def is_docstring(statement: ast.stmt) -> bool:
    """Whether a statement is a bare string (a docstring)."""
    return isinstance(statement, ast.Expr) and isinstance(statement.value, ast.Constant)


def statement_blocks(tree: ast.AST) -> Iterator[list[ast.stmt]]:
    """Every list of statements in a module (the bodies of functions, loops, ifs, ...), without
    docstrings and without the fields of classes (dataclass fields look alike by design)."""
    for node in ast.walk(tree):
        for field in ("body", "orelse", "finalbody"):
            body = getattr(node, field, None)
            if not (isinstance(body, list) and body and isinstance(body[0], ast.stmt)):
                continue
            in_class = isinstance(node, ast.ClassDef)
            yield [
                statement
                for statement in body
                if not is_docstring(statement)
                and not (in_class and isinstance(statement, (ast.AnnAssign, ast.Assign)))
            ]


def runs(block: list[ast.stmt]) -> Iterator[tuple[int, int, str]]:
    """(first line, size, normalized code) of every run of 1 to MAX_RUN statements in `block` that
    is big enough to count."""
    for size in range(1, MAX_RUN + 1):
        for start in range(len(block) - size + 1):
            run = block[start : start + size]
            if sum(1 for statement in run for _ in ast.walk(statement)) < MIN_NODES:
                continue
            normalized = [Normalized().visit(ast.parse(ast.unparse(s)).body[0]) for s in run]
            yield run[0].lineno, size, ast.dump(ast.Module(normalized, []))


def copies() -> dict[tuple[int, str], set[tuple[str, int]]]:
    """Where each piece of code appears: {(size, normalized code): {(module, line)}}."""
    found: dict[tuple[int, str], set[tuple[str, int]]] = defaultdict(set)
    for path in python_files(*CHECKED):
        for block in statement_blocks(ast.parse(path.read_text(encoding="utf-8"))):
            for line, size, code in runs(block):
                found[(size, code)].add((relative(path), line))
    return found


def test_no_code_appears_more_than_twice() -> None:
    """Every piece of code that appears three times or more, as "module:line, module:line, ..."."""
    too_many = sorted(
        ", ".join(f"{module}:{line}" for module, line in sorted(places))
        for places in copies().values()
        if len(places) > MAX_COPIES
    )
    assert too_many == []
