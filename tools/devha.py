"""Starts, stops and sets up the test instances of Home Assistant (decisions.md, start, point 5,
and round 11).

Usage: uv run tools/devha.py [dev | clean | demo] up | down | status | save | reset

There are three instances, never the live Home Assistant:

- `dev` (the default) at this machine's port 8124, its files in .devha/: the development
  instance, with Weekheat mounted from custom_components/weekheat/ and weekheat-card's rooms.
- `clean` at port 8125, its files in .cleanha/: a new Home Assistant where Weekheat is installed
  as anyone installs it, through Home Assistant's Marketplace (HACS's successor: built in by
  2026.12, not yet in 2026.10). The owner connects the Marketplace to GitHub in the browser,
  which custom repositories need; `save` then keeps that state as the base, and `reset` goes
  back to it.
- `demo` at port 8126, its files in .demoha/: English, Weekheat mounted like `dev`; the Playwright
  run (pnpm run e2e) gives it neutral, made-up data and takes the README's screenshots there
  (round 26).

`up` starts the instance's container and waits until Home Assistant answers. On the first start
it also finishes Home Assistant's onboarding: an administrator "dev" with a random password
(<files>/password, for logging in with a browser) and a refresh token for the tools
(<files>/refresh_token). The addresses are fixed to this machine, so this tool can never reach the
live Home Assistant. `down` stops the container and keeps the files; only `reset` replaces the
clean instance's configuration, with the saved base.
"""

import argparse
import json
import secrets
import subprocess
import time
import urllib.error
import urllib.parse
import urllib.request
from dataclasses import dataclass
from http import HTTPStatus
from pathlib import Path
from typing import Any

ROOT = Path(__file__).resolve().parent.parent  # the repository
USER = "dev"  # each test instance's only user, an administrator
START_TIMEOUT_SECONDS = 600  # a first start on the Pi prepares the frontend and takes a while
POLL_SECONDS = 3  # how often `up` asks whether Home Assistant answers
HTTP_TIMEOUT_SECONDS = 10  # one request to a test instance
SECRET_MODE = 0o600  # the credentials' files: readable by the owner only

# What a new Home Assistant writes beside its configuration.yaml, which includes them.
NEW_INSTALL_FILES = {"automations.yaml": "[]\n", "scripts.yaml": "", "scenes.yaml": ""}


@dataclass(frozen=True)
class Instance:
    """A test instance: its container's definition, its files and its address."""

    name: str  # how the command line names it
    compose: Path  # the container's definition
    state: Path  # its files (git-ignored): the config, the credentials, a saved base
    port: int  # its port on this machine
    language: str = "de"  # its user's language

    @property
    def url(self) -> str:
        """Where it answers; never the live Home Assistant."""
        return f"http://localhost:{self.port}"

    @property
    def config(self) -> Path:
        """Its Home Assistant configuration folder."""
        return self.state / "config"


INSTANCES = {  # the test instances by name; `dev` is the default
    "dev": Instance("dev", ROOT / "tools" / "devha" / "compose.yaml", ROOT / ".devha", 8124),
    "clean": Instance(
        "clean", ROOT / "tools" / "devha" / "clean" / "compose.yaml", ROOT / ".cleanha", 8125
    ),
    "demo": Instance(
        "demo", ROOT / "tools" / "devha" / "demo" / "compose.yaml", ROOT / ".demoha", 8126, "en"
    ),
}


def compose(instance: Instance, *arguments: str) -> None:
    """Run `docker compose` with the instance's definition; raises when it fails."""
    command = ["docker", "compose", "--file", str(instance.compose), *arguments]
    subprocess.run(command, check=True)  # noqa: S603 - a fixed command


def call(
    instance: Instance, path: str, data: bytes | None = None, headers: dict[str, str] | None = None
) -> Any:  # noqa: ANN401 - a JSON answer of any shape
    """Send a request to `path` of the instance (a POST when there is `data`); its decoded JSON
    answer."""
    request = urllib.request.Request(f"{instance.url}{path}", data=data, headers=headers or {})  # noqa: S310 - a fixed local test instance
    with urllib.request.urlopen(request, timeout=HTTP_TIMEOUT_SECONDS) as answer:  # noqa: S310 - a fixed local test instance
        return json.loads(answer.read().decode() or "null")


def post_json(
    instance: Instance, path: str, body: dict[str, Any], token: str | None = None
) -> dict[str, Any]:
    """POST `body` as JSON to `path` of the instance, with a bearer `token` if given."""
    headers = {"Content-Type": "application/json"}
    if token:
        headers["Authorization"] = f"Bearer {token}"
    return dict(call(instance, path, json.dumps(body).encode(), headers) or {})


def post_form(instance: Instance, path: str, fields: dict[str, str]) -> dict[str, Any]:
    """POST `fields` as a form to `path` of the instance (the OAuth token endpoint)."""
    return dict(call(instance, path, urllib.parse.urlencode(fields).encode()) or {})


def onboarding_steps(instance: Instance) -> dict[str, bool] | None:
    """Which onboarding steps are done, by name: empty once onboarding is finished (Home Assistant
    then drops its onboarding API), None while Home Assistant does not answer."""
    try:
        steps = call(instance, "/api/onboarding")
    except urllib.error.HTTPError as error:
        if error.code != HTTPStatus.NOT_FOUND:
            raise
        return {}
    except urllib.error.URLError, ConnectionError, TimeoutError:
        return None
    return {step["step"]: step["done"] for step in steps}


def wait_until_up(instance: Instance) -> dict[str, bool]:
    """Wait until Home Assistant answers; its onboarding steps. Raises a TimeoutError after
    START_TIMEOUT_SECONDS."""
    deadline = time.monotonic() + START_TIMEOUT_SECONDS
    while time.monotonic() < deadline:
        if (steps := onboarding_steps(instance)) is not None:
            return steps
        time.sleep(POLL_SECONDS)
    message = f"Home Assistant did not answer at {instance.url} within {START_TIMEOUT_SECONDS} s"
    raise TimeoutError(message)


def save_secret(instance: Instance, name: str, value: str) -> None:
    """Write a credential to <files>/<name>, readable by the owner only."""
    path = instance.state / name
    path.touch(mode=SECRET_MODE)
    path.chmod(SECRET_MODE)
    path.write_text(value + "\n", encoding="utf-8")


def create_user(instance: Instance) -> str:
    """Onboarding's first step: create the administrator; the access token of its first login."""
    password = secrets.token_urlsafe(18)
    client_id = f"{instance.url}/"  # Home Assistant's own frontend at this address
    body = {"client_id": client_id, "name": "Dev", "username": USER, "password": password}
    body["language"] = instance.language
    code = post_json(instance, "/api/onboarding/users", body)["auth_code"]
    fields = {"grant_type": "authorization_code", "code": code, "client_id": client_id}
    tokens = post_form(instance, "/auth/token", fields)
    save_secret(instance, "password", password)
    save_secret(instance, "refresh_token", tokens["refresh_token"])
    return str(tokens["access_token"])


def onboard(instance: Instance, steps: dict[str, bool]) -> None:
    """Finish onboarding on a fresh instance: the user, then the remaining steps."""
    if not steps or steps.get("user"):
        return
    token = create_user(instance)
    post_json(instance, "/api/onboarding/core_config", {}, token)
    post_json(instance, "/api/onboarding/analytics", {}, token)
    client = {"client_id": f"{instance.url}/", "redirect_uri": f"{instance.url}/?auth_callback=1"}
    post_json(instance, "/api/onboarding/integration", client, token)
    print(f"Onboarded: user {USER!r}, password in {instance.state / 'password'}")


def prepare_clean(instance: Instance) -> None:
    """Before the clean instance's first start: the files a new installation has."""
    for name, content in NEW_INSTALL_FILES.items():
        if not (path := instance.config / name).exists():
            path.write_text(content, encoding="utf-8")
    (instance.config / "themes").mkdir(exist_ok=True)


def up(instance: Instance) -> None:
    """Start the instance, wait for it, and onboard it on its first start."""
    instance.config.mkdir(parents=True, exist_ok=True)
    if instance.name == "clean":
        prepare_clean(instance)
    compose(instance, "up", "--detach")
    onboard(instance, wait_until_up(instance))
    print(f"Running at {instance.url} (on the LAN at this machine's address, same port)")


def status(instance: Instance) -> None:
    """Say whether the instance answers and whether it is onboarded."""
    steps = onboarding_steps(instance)
    if steps is None:
        print(f"Not answering at {instance.url}")
        return
    print(f"Answering at {instance.url}; onboarded: {all(steps.values())}")


def image_of(instance: Instance) -> str:
    """The image of the instance's container, as its definition names it."""
    command = ["docker", "compose", "--file", str(instance.compose), "config", "--images"]
    found = subprocess.run(command, check=True, capture_output=True, text=True)  # noqa: S603 - fixed
    return found.stdout.split()[0]


def copy_folder(instance: Instance, source: str, target: str) -> None:
    """Replace <files>/<target> with a copy of <files>/<source>. Home Assistant's files belong to
    the container's root, so the copy runs in a container of the same image; a plain one, since
    the service's own mounts of configuration.yaml and the simulation into the folder would keep
    those files busy."""
    script = f"rm -rf /state/{target} && cp -a /state/{source} /state/{target}"
    volume = f"{instance.state}:/state"
    command = ["docker", "run", "--rm", "--volume", volume, "--entrypoint", "sh"]
    subprocess.run([*command, image_of(instance), "-c", script], check=True)  # noqa: S603 - fixed


def save(instance: Instance) -> None:
    """Keep the clean instance's configuration as its base: stopped, copied, started again."""
    compose(instance, "stop")
    copy_folder(instance, "config", "base")
    up(instance)
    print(f"Saved as the base ({instance.state / 'base'}); `reset` goes back to it")


def reset(instance: Instance) -> None:
    """Replace the clean instance's configuration with its saved base and start it."""
    if not (instance.state / "base").is_dir():
        raise SystemExit("No base saved yet: connect the Marketplace to GitHub, then run `save`")
    compose(instance, "down")
    copy_folder(instance, "base", "config")
    up(instance)


def down(instance: Instance) -> None:
    """Stop the instance's container; its files stay."""
    compose(instance, "down")


# What each command does, by its name on the command line.
COMMANDS = {"up": up, "down": down, "status": status, "save": save, "reset": reset}


def main() -> None:
    """Run the command given on the command line."""
    parser = argparse.ArgumentParser(
        description=__doc__, formatter_class=argparse.RawTextHelpFormatter
    )
    parser.add_argument("instance", nargs="?", choices=sorted(INSTANCES), default="dev")
    parser.add_argument("command", choices=list(COMMANDS))
    arguments = parser.parse_args()
    instance = INSTANCES[arguments.instance]
    if arguments.command in {"save", "reset"} and instance.name != "clean":
        parser.error("save and reset are for the clean instance only")
    COMMANDS[arguments.command](instance)


if __name__ == "__main__":
    main()
