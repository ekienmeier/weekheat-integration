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

# The frontend (section 7 and T7 of the guidelines): format, lint, types, the tests with their
# coverage, and the bundle, which must be what the sources build (F15).
pnpm="$(command -v pnpm || echo "${HOME}/.local/bin/pnpm")"
readonly pnpm
"${pnpm}" run -s format:check
"${pnpm}" run -s lint
"${pnpm}" run -s types
"${pnpm}" run -s coverage:domain
"${pnpm}" run -s coverage:state
built="$(mktemp --suffix=.js)"
trap 'rm -f "${built}"' EXIT
"${pnpm}" run -s bundle --outfile="${built}" --log-level=warning
if ! cmp -s "${built}" custom_components/weekheat/frontend/weekheat.js; then
  echo "The bundle is not built from the current sources: run pnpm run build" >&2
  exit 1
fi
