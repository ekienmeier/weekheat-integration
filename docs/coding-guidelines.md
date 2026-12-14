# Coding guidelines

Status: adopted 2026-12-14 (decisions.md, round 2, point 11). They bind every new and changed line.

The stack: a Home Assistant custom integration in Python (`custom_components/weekheat/`, asyncio,
Home Assistant 2026.10 or newer), its frontend in JavaScript (Lit, bundled with esbuild, served by the
integration), tests with pytest and `pytest-homeassistant-custom-component` (Python) and the Node test
runner (JavaScript), development tools in Python and Node (Playwright).

The rules are based on hue-scp's code rules (the rule IDs and the strictness) and weekheat-card's
guidelines (the frontend, the comments, Home Assistant), plus Home Assistant's own rules for
integrations ([developer docs](https://developers.home-assistant.io/docs/creating_component_index),
[Integration Quality Scale](https://developers.home-assistant.io/docs/core/integration-quality-scale/)).
The owner does not write the code, so the rules lean towards code that reads like prose: short
pieces, plain names, everything explained, and checks that catch what a reader would miss.

**Strict:** new and changed code follows every rule. A deviation needs the owner's approval and is
written down where it happens, never silently: `# noqa: CODE - reason` for a linter rule,
`# guideline-exception: S1 - reason` (Python) or `// guideline-exception: S1 - reason` (JavaScript)
for any other. Every review lists each deviation it finds, by rule ID.

Each rule says how it is checked:
- **[test]** a test fails when the rule is broken (`uv run pytest`, `pnpm test`);
- **[lint]** a linter reports it (ruff, mypy, ESLint, Prettier, tsc);
- **[review]** only a person or a review can judge it.

When rules conflict: the safety of the heating first, then correctness, then readability, then size.

## 1 · Size

| ID | Rule | Checked |
|----|------|---------|
| S1 | A function or method has **at most 15 lines of code**; aim for 12. Counted after formatting, without blank lines, comment-only lines and the docstring; a nested function counts towards the one it is in. JavaScript render functions count their template lines. | [test] `test_style.py`; [lint] ESLint `max-lines-per-function` |
| S2 | A class has **at most 400 lines of code**; one class per JavaScript module. | [test]; [lint] `max-classes-per-file` |
| S3 | A module has **at most 400 lines of code**. Past that it does more than one thing: split it into a package or folder. Text tables of one language may only be split by topic. | [test]; [lint] `max-lines` |
| S4 | Python: at most 5 parameters (`self` not counted); JavaScript: at most 3 positional ones. More belong together: a dataclass or an options object. | [lint] PLR0913, PLR0917; `max-params` |
| S5 | At most 8 branches per Python function (10 in JavaScript); nesting deeper than 3 levels means a helper is missing. | [lint] C901, `complexity`, `max-depth` |
| S6 | Lines have at most **100 characters**, in Python and JavaScript alike (the frontend comes from weekheat-card, which uses 100). | [lint] E501, Prettier |

## 2 · Duplication

| ID | Rule | Checked |
|----|------|---------|
| D1 | **The rule of three.** The same code may exist twice. Before it is written a third time, the copies become one shared function, in its own step. | [test] `test_duplication.py` |
| D2 | The same *idea* written differently counts as duplication too. | [review] |
| D3 | **Every rule exists once, in Python.** The day decision, the current period, a room's status and what to write to a thermostat are computed by the integration only. The frontend shows what the integration sends and never computes it again. | [review] |
| D4 | Shared code lives in the lowest layer all its users may import (A2), never copied into a second layer. | [test] `test_layers.py`; [review] |
| D5 | Fixed values of the heating (5 °C for Off, the 5 to 30 °C range, the write tolerance) are named once in `domain/constants.py`; the frontend gets them from the integration. | [review] |

## 3 · Comments and documentation

| ID | Rule | Checked |
|----|------|---------|
| C1 | Every module, class and function (nested ones too) has a docstring (Python) or JSDoc (JavaScript): what it is for, what its inputs mean, what it returns, its side effects and units, and what it raises if that matters to a caller. A module's docstring also says what it does **not** do. | [test] `test_style.py`; [lint] `eslint-plugin-jsdoc` |
| C2 | Every module-level constant and variable has a comment, with its unit. | [test] |
| C3 | Every attribute is explained: dataclass fields, class attributes, every `self.x` set in `__init__`, and every JSDoc `@property`. | [test]; [lint] |
| C4 | Comments say **why** (a reason, a device quirk, a decision), not what the next line does. A workaround names its evidence (device, integration, Home Assistant version, date). | [review] |
| C5 | Every deliberate exception to a linter rule is a `noqa` (or `eslint-disable-next-line`) with the rule and a reason on that line. | [test] `test_lint.py` |
| C6 | No commented-out code: delete it, git keeps it. | [lint] ERA |
| C7 | Code, comments, docs and commit messages are in **English**. Everything a user sees is in the translation files, in **German and English** (`strings.json`, `translations/`, the frontend's `i18n/`). | [test] same keys in every language, no unused key; [review] |
| C8 | A change in behaviour updates `README.md` and `docs/design.md` in the same commit; a decision goes into `docs/decisions.md`. | [review] |

## 4 · Names

| ID | Rule | Checked |
|----|------|---------|
| N1 | Python: `snake_case` for modules, functions and variables, `CapWords` for classes, `UPPER_SNAKE` for constants, a leading `_` for what is private; exceptions end in `Error`. JavaScript: `camelCase`, `PascalCase` for classes, `UPPER_SNAKE` constants, files `kebab-case.js`. | [lint] N, N818; ESLint |
| N2 | A name says what something **is** or **does**, in full words: `room_status`, not `rs`; one letter only for a loop index, coordinates or a one-line lambda. The texts in JavaScript are `text`, never `t` (which reads as a temperature here). | [review]; [lint] `id-length` |
| N3 | Functions that act are verbs (`apply_period`, `load_rooms`); functions that answer read like the answer (`current_period()`); booleans read as a question (`is_open`, `has_sensor`). | [review] |
| N4 | A number with a unit has it in its name or comment: `delay_seconds`, `margin_c`. | [review] |
| N5 | Collections are plural; a dict is named after what it maps (`plan_by_name`). | [review] |
| N6 | No vague names (`data`, `info`, `obj`, `tmp`, `handle`, `process`, `manager`, `util`) outside a scope of a few lines. Home Assistant's own names are fine: `hass`, `entry`, `subentry`, `coordinator`. | [review] |
| N7 | **One word per thing, in Python and JavaScript alike**, taken from weekheat-card's design: room, thermostat, plan, period, week, free-day plan, working day, free day, exception, keyword rule, manual change, heating switch, window, room sensor, margin, valve exercise. A new term is added to `docs/design.md` first. | [review] |
| N8 | No shadowing of built-in names (`id`, `type`, `next`, `list`). | [lint] A |
| N9 | Test names are sentences that say what must hold: `test_a_manual_setpoint_holds_until_the_next_period`. | [review] |

## 5 · Structure and design

| ID | Rule | Checked |
|----|------|---------|
| A1 | **One purpose** per package, module, class and function. If its docstring needs an "and", it probably does two things. | [review] |
| A2 | **Python layers**, each importing only from its own and lower ones: `const.py` (names all layers share) ← `domain` (pure logic and the dataclasses of rooms, plans, days) ← `storage` (Weekheat's stored data, the import from the blueprints) ← `runtime` (the running rooms and day decision: listening, timers, writing thermostats) ← the surfaces (`__init__.py`, the platform modules such as `climate.py`, `flows/` with `config_flow.py`, `api/` for the frontend, repairs, diagnostics). Surfaces do not import each other. | [test] `test_layers.py` |
| A3 | **Pure domain.** `domain/` imports nothing from Home Assistant, reads no clock and no files: the current time and every state come in as arguments. | [test] `test_layers.py` |
| A4 | **Dependencies are passed in.** Nothing reaches for a global `hass`; the runtime gets what it uses, tests pass fakes. | [lint] PLW0603; [review] |
| A5 | **Data with a fixed shape is a dataclass** (frozen where it can be) with typed, commented fields; plain dicts only at the edges (stored JSON, WebSocket messages), converted in one place. | [review] |
| A6 | **Type hints everywhere**, checked by `mypy --strict`. JavaScript has JSDoc types, checked by `tsc --checkJs`. | [lint] ANN, mypy, tsc |
| A7 | No unnamed numbers or strings with a meaning in conditions (0, 1 and -1 are fine). | [lint] PLR2004; [review] |
| A8 | No boolean switches as positional parameters: keyword-only (Python), an options object (JavaScript), or two functions. | [lint] FBT; [review] |
| A9 | **Errors:** raise specific exceptions; catch only what you expect. Catching everything is allowed only where one failure must not stop the rest (one room of several), with a `noqa` and a reason, and the error is logged. Never build or store data from a read that failed. | [lint] BLE, TRY; [review] |
| A10 | **Return early**: special cases first, so the main path is not nested. Command–query separation: a function returns a value or changes something, not both. | [review] |
| A11 | **Explicit over clever**: no tricks to save a line; comprehensions only while they stay readable; `pathlib`; time-zone-aware datetimes only. | [lint] SIM, C4, PTH, DTZ, RUF; [review] |
| A12 | **No `print()`**: Home Assistant's logger, with lazy arguments (`_LOGGER.debug("Room %s", name)`, never an f-string). | [lint] T20, G, LOG |
| A13 | **Frontend layers** as in weekheat-card: shell (the elements) ← ui (pure views) ← state (store and actions) ← api (the only code that talks to Home Assistant) ← domain (display logic only, see D3) and i18n. Views are pure; they never write state. | [test] import check; [review] |

## 6 · Home Assistant

| ID | Rule | Checked |
|----|------|---------|
| H1 | **Never block the event loop.** Everything is `async`; file or network access that blocks goes to the executor. | [test] Home Assistant's own check in the test harness; [review] |
| H2 | The running integration lives in `entry.runtime_data` with a typed entry (`type WeekheatConfigEntry = ConfigEntry[Runtime]`); no data in `hass.data`. | [review] |
| H3 | **Unloading leaves nothing behind.** Every listener, timer and subscription is registered through `entry.async_on_unload` (or cancelled there); a test reloads the entry and checks it. | [test] |
| H4 | **Entities:** `_attr_has_entity_name = True`, names from `translation_key`, a stable `unique_id` built from the room's sub-entry id and a fixed key, one device per room and one for the home, `entity_category` for configuration and diagnostic entities. Data with its own entity is not repeated as a state attribute. | [test]; [review] |
| H5 | **Messages the user sees** (flows, errors, repairs) come from the translation files; errors raised in actions are `ServiceValidationError` or `HomeAssistantError` with a `translation_key`. | [test] translations complete; [review] |
| H6 | **Writing to devices** happens only in `runtime/`, only through Home Assistant's actions (`climate.set_temperature`), only on entities configured in that room, and only when weekheat-card's design says so (when the scheduled temperature changes, see its *Core rule*). | [test]; [review] |
| H7 | **Heating safety:** Off is 5 °C, never HVAC off. An optional part (a calendar, the room sensor) that is missing or fails never stops the heating, and the steps that matter for comfort and safety (open windows, the heating switch) never depend on optional ones. | [test] |
| H8 | **Rights:** every WebSocket command and action states whether it needs an administrator (default: yes). What every user may do is a short explicit list (decisions.md, round 1, point 7), and a test calls each command as a non-administrator. | [test] |
| H9 | **Stored data has a version** (the store's and the config entry's `version`) and a tested migration for every change of its shape. | [test] |
| H10 | **Time:** the runtime takes "now" from Home Assistant (`dt_util.now()`), in the home's time zone, and passes it into `domain/`. Days with 23 and 25 hours (the switch to and from summer time) are tested. | [test] |
| H11 | The rules of Home Assistant's Integration Quality Scale up to **Gold** apply where they make sense for a custom integration; `docs/quality-scale.md` lists each rule as done, exempt (with the reason) or open. | [review] |

## 7 · Frontend

| ID | Rule | Checked |
|----|------|---------|
| F1 | Prettier formats all JavaScript (100 columns, 2 spaces, single quotes, semicolons, trailing commas); one statement per line; no nested ternaries. | [lint] Prettier, ESLint |
| F2 | ES2022 modules; `const` unless reassigned, never `var`; `===` (`== null` only for null-or-undefined); every promise awaited or returned, or given a `.catch` with a comment. | [lint] ESLint |
| F3 | **Markup only through Lit's `html` tag**; no `innerHTML`; values in CSS selectors through `CSS.escape`. Everything from Home Assistant (names, ids, calendar titles) is untrusted data. | [lint] `eslint-plugin-no-unsanitized`; [review] |
| F4 | Every subscription and timer stops when the element leaves the page and starts again when it returns; `set hass` stays cheap (render again only when something shown changed). | [review] |
| F5 | Colours from Home Assistant's theme variables (fixed colours only as fallbacks); the native look of Home Assistant where it has one. | [review] |
| F6 | **Accessibility** to [WCAG 2.2](https://www.w3.org/TR/WCAG22/) AA: everything clickable is a `<button>` or a form control, icon-only controls have an `aria-label`, the dial follows the [WAI-ARIA slider pattern](https://www.w3.org/WAI/ARIA/apg/patterns/slider/), colour is never the only sign of a state, touch targets at least 24 × 24 px (44 preferred). | [review] |
| F7 | Texts go through one lookup with placeholders (`{margin}`), never `.replace()` on a translated sentence; numbers, dates and times through one helper with the user's Home Assistant settings. | [review] |
| F8 | **Dependencies through pnpm**, never npm or npx: exact versions, a release must be a week old (`minimumReleaseAge`), install scripts only where `allowBuilds` names them. The built bundle is committed, and a check fails when it is not up to date. | [test] build check |

## 8 · Tests

| ID | Rule | Checked |
|----|------|---------|
| T1 | Every change comes with tests that fail without it; a bug fix with a test that shows the bug. | [review] |
| T2 | Tests never touch the live Home Assistant, a real device or the internet: `pytest-homeassistant-custom-component` with fake thermostats, time moved by the test (`freezer`). | [review] |
| T3 | **The behaviour of weekheat-card is the specification:** every scenario of its blueprint tests (`tests/blueprints/`) has a matching test here before the switch-over. | [review], a list in `docs/design.md` |
| T4 | Coverage: at least **95 %** of the Python code (the Quality Scale's level), every flow (setup, options, rooms) at 100 %; the frontend's `domain/` at least 90 %. | [test] |
| T5 | Checks against a running Home Assistant use the **test instance** in Docker. The live one is only read; any write to it needs the owner's OK first. Manual tests are listed in `docs/design.md` with their date and result. | [review] |
| T6 | `tools/check.sh` passes before every commit; CI runs the same, plus hassfest and HACS's validation. | [test] |

## 9 · Git and releases

Commit messages follow [How to Write a Git Commit Message](https://cbeams.com/commits/): subject in the
imperative, capitalised, no final period, at most 72 characters; a body saying what changed and why.
One topic per commit. Versions and releases as in weekheat-card's README (*Versioning*): a release
sets the version in `manifest.json`, uses a commit titled `… (x.y.z)`, a tag `vx.y.z` and a GitHub
release named exactly like the tag, with short notes.

## Reviews

Every review (`/code-review`, an adversarial review, or reading a change before it is committed)
does this besides looking for bugs:

1. Run `tools/check.sh`: anything it reports is a finding.
2. Go through sections 1 to 8 for the changed code and report every deviation from a **[review]**
   rule by its ID (e.g. "N2: `cfg` should be `config`"), small ones too.
3. Check that every new `noqa`, `eslint-disable` and `guideline-exception` has a convincing reason.
4. Look for duplication the test cannot see (D2, D3) and for code that should have used an existing
   helper.

## Tools

- `tools/check.sh` runs everything: `uv run ruff format --check`, `uv run ruff check`,
  `uv run mypy`, `uv run pytest` (with the rule tests `test_style.py`, `test_duplication.py`,
  `test_layers.py`, `test_lint.py` and coverage), `pnpm exec prettier --check`, `pnpm exec eslint`,
  `pnpm exec tsc`, `pnpm test`, and the build check.
- Python's tools and test packages are pinned in `pyproject.toml` (`[dependency-groups] dev`) and
  live in the project's `.venv` (`uv sync`); JavaScript's in `package.json` (`pnpm install`).
- Shell scripts (`tools/*.sh`) follow the [Google Shell Style Guide](https://google.github.io/styleguide/shellguide.html):
  `set -euo pipefail`, every expansion quoted, checked by ShellCheck (in `tools/check.sh`) and
  formatted with `shfmt -i 2 -ci -bn`. More than glue goes into Python.
- YAML (CI, the test instance's configuration) follows Home Assistant's
  [YAML style guide](https://developers.home-assistant.io/docs/documenting/yaml-style-guide/): 2
  spaces, block style only, strings in double quotes, a comment at the top of every file.
- `uv run ruff check --fix` applies the safe fixes. Never with only some rules selected
  (`--select`): it then removes the `noqa` comments of all other rules.
