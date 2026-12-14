"""Starts, stops and sets up the test instance of Home Assistant (decisions.md, start, point 5).

Usage: uv run tools/devha.py up | down | status

`up` starts the container of tools/devha/compose.yaml and waits until Home Assistant answers. On
the first start it also finishes Home Assistant's onboarding: an administrator "dev" with a random
password (in .devha/password, for logging in with a browser) and a refresh token for the tools
(.devha/refresh_token). The address is fixed to this machine's port 8124, so this tool can never
reach the live Home Assistant. It does not delete anything: `down` stops the container and keeps
.devha/.
"""

import argparse
import json
import secrets
import subprocess
import time
import urllib.error
import urllib.parse
import urllib.request
from http import HTTPStatus
from pathlib import Path
from typing import Any

ROOT = Path(__file__).resolve().parent.parent  # the repository
COMPOSE = ROOT / "tools" / "devha" / "compose.yaml"  # the container's definition
STATE = ROOT / ".devha"  # the instance's files (git-ignored): its config and the credentials
URL = "http://localhost:8124"  # the test instance; never the live one
CLIENT_ID = f"{URL}/"  # the OAuth client id of Home Assistant's own frontend at this address
USER = "dev"  # the test instance's only user, an administrator
START_TIMEOUT_SECONDS = 600  # a first start on the Pi prepares the frontend and takes a while
POLL_SECONDS = 3  # how often `up` asks whether Home Assistant answers
HTTP_TIMEOUT_SECONDS = 10  # one request to the test instance
SECRET_MODE = 0o600  # the credentials' files: readable by the owner only


def compose(*arguments: str) -> None:
    """Run `docker compose` with the test instance's definition; raises when it fails."""
    command = ["docker", "compose", "--file", str(COMPOSE), *arguments]
    subprocess.run(command, check=True)  # noqa: S603 - a fixed command


def call(path: str, data: bytes | None = None, headers: dict[str, str] | None = None) -> Any:  # noqa: ANN401 - a JSON answer of any shape
    """Send a request to `path` of the test instance (a POST when there is `data`); its decoded
    JSON answer."""
    request = urllib.request.Request(f"{URL}{path}", data=data, headers=headers or {})  # noqa: S310 - the fixed local test instance
    with urllib.request.urlopen(request, timeout=HTTP_TIMEOUT_SECONDS) as answer:  # noqa: S310 - the fixed local test instance
        return json.loads(answer.read().decode() or "null")


def post_json(path: str, body: dict[str, Any], token: str | None = None) -> dict[str, Any]:
    """POST `body` as JSON to `path` of the test instance, with a bearer `token` if given."""
    headers = {"Content-Type": "application/json"}
    if token:
        headers["Authorization"] = f"Bearer {token}"
    return dict(call(path, json.dumps(body).encode(), headers) or {})


def post_form(path: str, fields: dict[str, str]) -> dict[str, Any]:
    """POST `fields` as a form to `path` of the test instance (the OAuth token endpoint)."""
    return dict(call(path, urllib.parse.urlencode(fields).encode()) or {})


def onboarding_steps() -> dict[str, bool] | None:
    """Which onboarding steps are done, by name: empty once onboarding is finished (Home Assistant
    then drops its onboarding API), None while Home Assistant does not answer."""
    try:
        steps = call("/api/onboarding")
    except urllib.error.HTTPError as error:
        if error.code != HTTPStatus.NOT_FOUND:
            raise
        return {}
    except urllib.error.URLError, ConnectionError, TimeoutError:
        return None
    return {step["step"]: step["done"] for step in steps}


def wait_until_up() -> dict[str, bool]:
    """Wait until Home Assistant answers; its onboarding steps. Raises a TimeoutError after
    START_TIMEOUT_SECONDS."""
    deadline = time.monotonic() + START_TIMEOUT_SECONDS
    while time.monotonic() < deadline:
        if (steps := onboarding_steps()) is not None:
            return steps
        time.sleep(POLL_SECONDS)
    raise TimeoutError(f"Home Assistant did not answer at {URL} within {START_TIMEOUT_SECONDS} s")


def save_secret(name: str, value: str) -> None:
    """Write a credential to .devha/<name>, readable by the owner only."""
    path = STATE / name
    path.touch(mode=SECRET_MODE)
    path.chmod(SECRET_MODE)
    path.write_text(value + "\n", encoding="utf-8")


def create_user() -> str:
    """Onboarding's first step: create the administrator; the access token of its first login."""
    password = secrets.token_urlsafe(18)
    body = {"client_id": CLIENT_ID, "name": "Dev", "username": USER, "password": password}
    code = post_json("/api/onboarding/users", {**body, "language": "de"})["auth_code"]
    fields = {"grant_type": "authorization_code", "code": code, "client_id": CLIENT_ID}
    tokens = post_form("/auth/token", fields)
    save_secret("password", password)
    save_secret("refresh_token", tokens["refresh_token"])
    return str(tokens["access_token"])


def onboard(steps: dict[str, bool]) -> None:
    """Finish onboarding on a fresh instance: the user, then the remaining steps."""
    if not steps or steps.get("user"):
        return
    token = create_user()
    post_json("/api/onboarding/core_config", {}, token)
    post_json("/api/onboarding/analytics", {}, token)
    redirect = f"{URL}/?auth_callback=1"
    post_json(
        "/api/onboarding/integration", {"client_id": CLIENT_ID, "redirect_uri": redirect}, token
    )
    print(f"Onboarded: user {USER!r}, password in {STATE / 'password'}")


def up() -> None:
    """Start the test instance, wait for it, and onboard it on its first start."""
    (STATE / "config").mkdir(parents=True, exist_ok=True)
    compose("up", "--detach")
    onboard(wait_until_up())
    print(f"Running at {URL} (on the LAN at this machine's address, port 8124)")


def status() -> None:
    """Say whether the test instance answers and whether it is onboarded."""
    steps = onboarding_steps()
    if steps is None:
        print(f"Not answering at {URL}")
        return
    print(f"Answering at {URL}; onboarded: {all(steps.values())}")


def main() -> None:
    """Run the command given on the command line."""
    parser = argparse.ArgumentParser(
        description=__doc__, formatter_class=argparse.RawTextHelpFormatter
    )
    parser.add_argument("command", choices=["up", "down", "status"])
    command = parser.parse_args().command
    if command == "up":
        up()
    elif command == "down":
        compose("down")
    else:
        status()


if __name__ == "__main__":
    main()
