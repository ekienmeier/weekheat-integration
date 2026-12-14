"""The linter of docs/coding-guidelines.md (ruff, configured in pyproject.toml) finds nothing, and
every deliberate exception says why (C5): `# noqa: CODE - reason`.
"""

import io
import json
import re
import subprocess
import sys
import tokenize
from collections.abc import Iterator
from pathlib import Path

from .sources import ROOT, python_files, relative

# a noqa comment: its rule codes, and whatever follows them (the reason)
NOQA = re.compile(r"#\s*noqa(?::\s*(?P<codes>[A-Z]+[0-9]+(?:\s*,\s*[A-Z]+[0-9]+)*))?(?P<rest>.*)")


def findings() -> list[str]:
    """ "path:line: rule message" of everything ruff finds."""
    command = [sys.executable, "-m", "ruff", "check", "--output-format", "json", "--exit-zero"]
    result = subprocess.run(command, cwd=ROOT, capture_output=True, text=True, check=True)  # noqa: S603 - a fixed command
    return [
        f"{relative(Path(f['filename']))}:{f['location']['row']}: {f['code']} {f['message']}"
        for f in json.loads(result.stdout)
    ]


def test_the_linter_finds_nothing() -> None:
    """No finding at all; `uv run ruff check` shows them with explanations."""
    assert findings() == []


def comments(path: Path) -> Iterator[tuple[int, str]]:
    """(line number, text) of every comment in a source file; strings and docstrings are not
    comments, so a `noqa` mentioned in a docstring does not count."""
    source = io.StringIO(path.read_text(encoding="utf-8"))
    for token in tokenize.generate_tokens(source.readline):
        if token.type == tokenize.COMMENT:
            yield token.start[0], token.string


def test_every_exception_says_why() -> None:
    """Every `noqa` comment names its rules and gives a reason after them."""
    missing = [
        f"{relative(path)}:{number}"
        for path in python_files()
        for number, comment in comments(path)
        if (match := NOQA.search(comment)) and not (match["codes"] and match["rest"].strip(" -"))
    ]
    assert missing == []
