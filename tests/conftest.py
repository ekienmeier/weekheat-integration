"""Fixtures for every test: Home Assistant may load the integration from this repository."""

import pytest


@pytest.fixture(autouse=True)
def auto_enable_custom_integrations(enable_custom_integrations: None) -> None:
    """Let Home Assistant load custom integrations, which its test harness refuses by default."""
