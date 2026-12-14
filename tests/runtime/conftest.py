"""The test home as a fixture."""

from typing import Any

import pytest
from freezegun.api import FrozenDateTimeFactory
from homeassistant.core import HomeAssistant

from .home import Home


@pytest.fixture
async def home(
    hass: HomeAssistant, freezer: FrozenDateTimeFactory, hass_storage: dict[str, Any]
) -> Home:
    """The test home, prepared but without Weekheat."""
    prepared = Home(hass, freezer, hass_storage)
    await prepared.prepare()
    return prepared
