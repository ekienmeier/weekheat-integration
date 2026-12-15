"""The test home and WebSocket clients, for the API's tests."""

from collections.abc import Callable, Coroutine
from typing import Any

import pytest
from homeassistant.core import HomeAssistant
from pytest_homeassistant_custom_component.typing import WebSocketGenerator

from ..runtime.conftest import home
from .client import Client

__all__ = ["admin", "home", "user"]  # the fixtures this package uses

type ClientMaker = Callable[[], Coroutine[Any, Any, Client]]  # opens a client when called


@pytest.fixture
def admin(hass: HomeAssistant, hass_ws_client: WebSocketGenerator) -> ClientMaker:
    """Opens a client of an administrator."""

    async def make() -> Client:
        """A connected administrator."""
        return Client(await hass_ws_client(hass))

    return make


@pytest.fixture
def user(
    hass: HomeAssistant, hass_ws_client: WebSocketGenerator, hass_read_only_access_token: str
) -> ClientMaker:
    """Opens a client of a user who is no administrator."""

    async def make() -> Client:
        """A connected user."""
        return Client(await hass_ws_client(hass, hass_read_only_access_token))

    return make
