"""Fixtures for the domain tests: they run without Home Assistant."""

import pytest


@pytest.fixture(autouse=True)
def auto_enable_custom_integrations() -> None:
    """Replace the fixture of tests/conftest.py: the domain needs no Home Assistant to start."""
