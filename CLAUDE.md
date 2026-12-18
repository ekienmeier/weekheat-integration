# Weekheat Integration

A Home Assistant custom integration (domain `weekheat`, shown as "Weekheat"), the successor of
weekheat-card (`~/dev/weekheat`, frozen: fixes only). Decisions and open questions:
`docs/decisions.md`; add each answer there right away. Behaviour to keep: weekheat-card's
`docs/design.md` and its blueprint tests (`tests/blueprints/`).

**Status:** skeleton, the domain logic (`domain/`, pure Python, ported from the card) the storage (`storage/`), the runtime (`runtime/`), the flows (`config_flow.py`, `flows/`) and the entities (`climate.py`, `sensor.py`, `binary_sensor.py`, `button.py`, `switch.py`, `calendar.py`, `diagnostics.py`) the frontend's API (`api/`) and the frontend page with the rooms' control the plan and week editors, the exceptions, the rooms' order, the room card with a dial or sliders, and day types with the home's week and keywords on plans (round 12), the days in pages and a settings section (round 14), sliders on the page and the chart's colours on the dial and sliders (round 15), Heizung and Zeitplan as tiles (round 16), Zurück zum Plan as a chip (round 17), the status as an icon (round 18), draggable lines in the day chart (rounds 22, 23), the week in two columns (round 24) (`frontend/`, bundled by `pnpm run build`), the release tool, the quality scale list, the Playwright run with the README's screenshots (round 26) and the README for 0.1.0. How it is built and the terms:
`docs/design.md`. Rules for every line: `docs/coding-guidelines.md` (adopted, strict, rule IDs); the Quality Scale's rules: `docs/quality-scale.md`.
Before every commit: `tools/check.sh` (format, lint, mypy, tests with ≥ 95 % coverage).

## Home Assistant instances

- The live Home Assistant (`~/.config/weekheat/{url,token}`) is the owner's real heating: read only.
  Never write to its thermostats, helpers, automations, blueprints or integrations without asking.
- Development and tests run against a second Home Assistant in Docker on this machine (decisions.md,
  *Test instance*): bridge network with one mapped port, no host network, simulated thermostats,
  nothing from the live system. `uv run tools/devha.py up | down | status`; its files live in
  `.devha/` (git-ignored): `config/` (owned by root, written by the container), `password` (user
  `dev`) and `refresh_token` for the tools. A second, clean instance (`uv run tools/devha.py clean
  up | down | status | save | reset`, port 8125, `.cleanha/`) gets Weekheat only through Home
  Assistant's Marketplace from GitHub, as any user (decisions.md, round 11). A third, `demo`
  (`uv run tools/devha.py demo up`, port 8126, `.demoha/`, English), is for the Playwright run
  (`pnpm run e2e`, `tools/e2e/`), which seeds it with made-up data and takes the README's
  screenshots (round 26). Details:
  `docs/design.md`, *Testing*.

## Tools

On the Pi: Python 3.14 (no pip, no headers yet), `uv`, `ruff` and `pnpm` in `~/.local/bin` (not on
PATH in every shell), Node 22, Docker, `gh` (logged in). Never install tools yourself: name what is
missing with exact install commands for the owner. Python dependencies go into the project's own
`.venv` via `uv`.
