"""Prepares a release of Weekheat (decisions.md, round 10, point 5, and guideline section 9).

Usage: uv run tools/release.py X.Y.Z "What the release brings" [--co-author "Name <address>"]

It sets the version in custom_components/weekheat/manifest.json, pyproject.toml (and uv.lock,
which repeats it) and frontend/src/version.js, rebuilds the bundle, runs tools/check.sh and makes
the release commit "What the release brings (X.Y.Z)". It starts only on a clean `main`. It does
not tag, push or create the GitHub release: those publish the release and wait for the owner's
go-ahead (`git tag vX.Y.Z`, `git push origin main vX.Y.Z`, `gh release create vX.Y.Z`).
"""

import argparse
import json
import re
import subprocess
from pathlib import Path
from typing import Final

ROOT: Final = Path(__file__).resolve().parent.parent  # the repository
MANIFEST: Final = Path("custom_components/weekheat/manifest.json")  # Home Assistant's version
# The other files that name the version, each with the pattern that finds it (group 1 before the
# version, group 2 after): the development project's, uv's lock file, which repeats it, and the
# bundle's (F10).
VERSIONED: Final = {
    Path("pyproject.toml"): r'(^\[project\]\nname = "[^"]+"\nversion = ")[^"]+(")',
    Path("uv.lock"): r'(^name = "weekheat-integration"\nversion = ")[^"]+(")',
    Path("frontend/src/version.js"): r"(VERSION = ')[^']+(')",
}
BUNDLE: Final = Path("custom_components/weekheat/frontend/weekheat.js")  # rebuilt with it
SEMVER: Final = re.compile(r"\d+\.\d+\.\d+")  # X.Y.Z, no pre-release suffix (round 10, point 2)
BRANCH: Final = "main"  # releases are made from it
SUBJECT_MAX: Final = 72  # guideline section 9: the commit subject's length at most


class ReleaseError(Exception):
    """The release cannot be prepared; the message says why."""


def check_version(version: str) -> None:
    """Refuse anything but X.Y.Z."""
    if not SEMVER.fullmatch(version):
        msg = f"{version!r} is not a version X.Y.Z"
        raise ReleaseError(msg)


def replaced(text: str, pattern: str, version: str) -> str:
    """`text` with the one version that `pattern` (its group 1 before, 2 after) finds replaced."""
    new, count = re.subn(pattern, rf"\g<1>{version}\g<2>", text, count=1, flags=re.MULTILINE)
    if count != 1:
        msg = f"no version found by {pattern!r}"
        raise ReleaseError(msg)
    return new


def set_versions(root: Path, version: str) -> list[Path]:
    """Write the version into every file that names it; the files changed, relative to `root`."""
    manifest = json.loads((root / MANIFEST).read_text(encoding="utf-8"))
    manifest["version"] = version
    (root / MANIFEST).write_text(json.dumps(manifest, indent=2) + "\n", encoding="utf-8")
    for path, pattern in VERSIONED.items():
        text = (root / path).read_text(encoding="utf-8")
        (root / path).write_text(replaced(text, pattern, version), encoding="utf-8")
    return [MANIFEST, *VERSIONED]


def subject(summary: str, version: str) -> str:
    """The release commit's subject: the summary and the version in brackets."""
    line = f"{summary.strip().rstrip('.')} ({version})"
    if not summary.strip() or len(line) > SUBJECT_MAX:
        msg = f"the subject must have a summary and at most {SUBJECT_MAX} characters: {line!r}"
        raise ReleaseError(msg)
    return line


def run(*command: str) -> str:
    """Run a command in the repository; its output, or a ReleaseError if it fails."""
    # The commands are this tool's own, with a checked version and the owner's summary.
    done = subprocess.run(command, cwd=ROOT, capture_output=True, text=True, check=False)  # noqa: S603 - fixed
    if done.returncode != 0:
        msg = f"{' '.join(command)} failed:\n{done.stdout}{done.stderr}"
        raise ReleaseError(msg)
    return done.stdout


def check_clean_main() -> None:
    """Refuse a branch other than `main`, or changes not committed."""
    if run("git", "branch", "--show-current").strip() != BRANCH:
        msg = f"releases are made from {BRANCH}"
        raise ReleaseError(msg)
    if run("git", "status", "--porcelain").strip():
        msg = "commit or remove the changes first"
        raise ReleaseError(msg)


def release(version: str, summary: str, co_author: str | None) -> None:
    """Set the version, build, check and commit (with a Co-Authored-By trailer if given)."""
    check_version(version)
    line = subject(summary, version)
    check_clean_main()
    changed = set_versions(ROOT, version)
    run("pnpm", "run", "build")
    run("tools/check.sh")
    run("git", "add", *map(str, [*changed, BUNDLE]))
    trailer = f"\n\nCo-Authored-By: {co_author}" if co_author else ""
    run("git", "commit", "-m", f"{line}{trailer}")
    print(f"Committed {line!r}. Next, with the owner's go-ahead: tag v{version}, push, release.")


def main() -> None:
    """Read the arguments and prepare the release."""
    parser = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    parser.add_argument("version", help="the new version, X.Y.Z")
    parser.add_argument("summary", help="what the release brings, the commit subject's start")
    parser.add_argument("--co-author", help="a Co-Authored-By trailer for the commit")
    arguments = parser.parse_args()
    try:
        release(arguments.version, arguments.summary, arguments.co_author)
    except ReleaseError as error:
        raise SystemExit(str(error)) from error


if __name__ == "__main__":
    main()
