#!/bin/bash
# Runs every check of docs/coding-guidelines.md (T6): the shell scripts, format, lint, types, and
# the tests with their coverage (T4). Run it before every commit; CI runs the same script.
set -euo pipefail

cd "$(dirname "$0")/.."
# uv lives in ~/.local/bin on the Pi, which is not on every shell's PATH
uv="$(command -v uv || echo "${HOME}/.local/bin/uv")"
readonly uv
readonly MIN_COVERAGE=95 # T4: percent of the integration's Python code the tests run

shellcheck tools/*.sh
"${uv}" run --locked ruff format --check
"${uv}" run --locked ruff check
"${uv}" run --locked mypy
"${uv}" run --locked pytest -p no:cacheprovider --cov --cov-report=term-missing:skip-covered \
  --cov-fail-under="${MIN_COVERAGE}"
