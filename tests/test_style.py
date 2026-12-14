"""The size and comment rules of docs/coding-guidelines.md, checked on the source of every module.

- S1: a function has at most MAX_FUNCTION_LINES lines of code;
- S2, S3: a class and a module have at most MAX_CLASS_LINES and MAX_MODULE_LINES;
- C1: every module, class and function has a docstring;
- C2: every module-level variable has a comment (on its line, the line above, or a string below
  it);
- C3: every attribute is explained: a class attribute or dataclass field, and every `self.x` set in
  `__init__`, has a comment, a string below it, or is named in the class's or `__init__`'s
  docstring.

Lines of code leave out docstrings, blank lines and comment-only lines; a nested function counts
towards the one it is in.
"""

import ast
import io
import re
import tokenize
from collections.abc import Iterator
from dataclasses import dataclass
from pathlib import Path

import pytest

from .sources import python_files, relative

FUNCTIONS = (ast.FunctionDef, ast.AsyncFunctionDef)  # what S1 limits
DOCUMENTED = (ast.Module, ast.ClassDef, *FUNCTIONS)  # what may have a docstring
VARIABLES = (ast.Assign, ast.AnnAssign, ast.TypeAlias)  # module-level statements C2 asks about
ATTRIBUTES = (ast.Assign, ast.AnnAssign)  # statements in a class that set attributes (C3)
MAX_FUNCTION_LINES = 15  # S1
MAX_CLASS_LINES = 400  # S2
MAX_MODULE_LINES = 400  # S3


@dataclass(frozen=True)
class Source:
    """One module, read once."""

    name: str  # its path relative to the repository, for messages
    tree: ast.Module  # its syntax tree
    lines: list[str]  # its lines; line n is at index n - 1
    comments: set[int]  # the numbers of its comment-only lines

    @classmethod
    def read(cls, path: Path) -> Source:
        """Read and parse the module at `path`."""
        text = path.read_text(encoding="utf-8")
        tokens = tokenize.generate_tokens(io.StringIO(text).readline)
        comments = {
            token.start[0]
            for token in tokens
            if token.type == tokenize.COMMENT and not token.line[: token.start[1]].strip()
        }
        return cls(relative(path), ast.parse(text), text.splitlines(), comments)


def docstring_lines(node: ast.AST) -> set[int]:
    """The line numbers of every docstring in `node`, its own included."""
    found: set[int] = set()
    for inner in ast.walk(node):
        if isinstance(inner, DOCUMENTED) and ast.get_docstring(inner) is not None:
            first = inner.body[0]
            found |= set(range(first.lineno, (first.end_lineno or first.lineno) + 1))
    return found


def code_lines(node: ast.AST, source: Source) -> int:
    """How many lines of code `node` (a module, class or function) has."""
    skip = docstring_lines(node) | source.comments
    first = getattr(node, "lineno", 1)
    last = getattr(node, "end_lineno", None) or len(source.lines)
    numbers = range(first, last + 1)
    return sum(1 for n in numbers if n not in skip and source.lines[n - 1].strip())


def is_commented(statement: ast.stmt, body: list[ast.stmt], source: Source) -> bool:
    """Whether an assignment is explained: a comment on its line or the line above, or a string
    right after it in `body`, the block it stands in (an attribute docstring)."""
    above = source.lines[statement.lineno - 2] if statement.lineno > 1 else ""
    if "#" in source.lines[statement.lineno - 1] or above.strip().startswith("#"):
        return True
    index = body.index(statement) if statement in body else len(body)
    following = body[index + 1] if index + 1 < len(body) else None
    return isinstance(following, ast.Expr) and isinstance(following.value, ast.Constant)


def assigned_names(statement: ast.Assign | ast.AnnAssign, *, self_only: bool) -> list[str]:
    """The names an assignment sets: plain names (unless `self_only`), and `self.x` as "x"."""
    targets = statement.targets if isinstance(statement, ast.Assign) else [statement.target]
    found = []
    for node in (inner for target in targets for inner in ast.walk(target)):
        if isinstance(node, ast.Name) and isinstance(node.ctx, ast.Store) and not self_only:
            found.append(node.id)
        elif isinstance(node, ast.Attribute) and getattr(node.value, "id", None) == "self":
            found.append(node.attr)
    return found


def attribute_assignments(
    cls: ast.ClassDef, init: ast.FunctionDef | None
) -> Iterator[tuple[ast.stmt, list[ast.stmt], list[str]]]:
    """Every assignment that sets an attribute of `cls`, in its body or in `__init__`: (the
    statement, the block it stands in, the names it sets)."""
    for statement in cls.body:
        if isinstance(statement, ATTRIBUTES):
            yield statement, cls.body, assigned_names(statement, self_only=False)
    for statement in ast.walk(init) if init else ():
        if init and isinstance(statement, ATTRIBUTES):
            yield statement, init.body, assigned_names(statement, self_only=True)


def unexplained_attributes(cls: ast.ClassDef, source: Source) -> list[str]:
    """C3 for one class: its attributes that nothing explains."""
    init = next(
        (n for n in cls.body if isinstance(n, ast.FunctionDef) and n.name == "__init__"), None
    )
    docs = " ".join(ast.get_docstring(node) or "" for node in (cls, init) if node)
    found = []
    for statement, body, names in attribute_assignments(cls, init):
        if not is_commented(statement, body, source):
            found += [name for name in names if not re.search(rf"\b{re.escape(name)}\b", docs)]
    return [f"{source.name}:{cls.lineno} C3 {cls.name}.{name} is not explained" for name in found]


def definition_problems(node: ast.AST, source: Source) -> list[str]:
    """The rules one class or function breaks (C1, S1, S2, C3)."""
    if not isinstance(node, (ast.ClassDef, *FUNCTIONS)):
        return []
    where = f"{source.name}:{node.lineno} {node.name}"
    found = [] if ast.get_docstring(node) else [f"{where}: C1 no docstring"]
    is_class = isinstance(node, ast.ClassDef)
    limit = MAX_CLASS_LINES if is_class else MAX_FUNCTION_LINES
    if (lines := code_lines(node, source)) > limit:
        found.append(f"{where}: {'S2' if is_class else 'S1'} {lines} lines of code")
    return found + (unexplained_attributes(node, source) if is_class else [])


def module_problems(source: Source) -> list[str]:
    """Every size and comment rule one module breaks, as "path:line rule what"."""
    found = [] if ast.get_docstring(source.tree) else [f"{source.name}: C1 no docstring"]
    if (lines := code_lines(source.tree, source)) > MAX_MODULE_LINES:
        found.append(f"{source.name}: S3 {lines} lines of code")
    body = source.tree.body
    found += [
        f"{source.name}:{statement.lineno} C2 module variable without comment"
        for statement in body
        if isinstance(statement, VARIABLES) and not is_commented(statement, body, source)
    ]
    for node in ast.walk(source.tree):
        found += definition_problems(node, source)
    return found


@pytest.mark.parametrize("path", python_files(), ids=relative)
def test_the_size_and_comment_rules_hold(path: Path) -> None:
    """No module breaks S1–S3 or C1–C3."""
    assert module_problems(Source.read(path)) == []
