"""Setting Weekheat up through Settings → Devices & services (config_flow.py)."""

from homeassistant.config_entries import SOURCE_USER
from homeassistant.core import HomeAssistant
from homeassistant.data_entry_flow import FlowResultType
from pytest_homeassistant_custom_component.common import MockConfigEntry

from custom_components.weekheat.const import DOMAIN


async def test_confirming_the_setup_creates_weekheat(hass: HomeAssistant) -> None:
    """The first step only asks to confirm; without weekheat-card the day settings follow."""
    result = await hass.config_entries.flow.async_init(DOMAIN, context={"source": SOURCE_USER})
    assert result["type"] is FlowResultType.FORM
    result = await hass.config_entries.flow.async_configure(result["flow_id"], {})
    result = await hass.config_entries.flow.async_configure(result["flow_id"], {})
    assert result["type"] is FlowResultType.CREATE_ENTRY
    assert result["title"] == "Weekheat"


async def test_weekheat_is_set_up_only_once(hass: HomeAssistant) -> None:
    """A second setup ends at once: there is one Weekheat per home."""
    MockConfigEntry(domain=DOMAIN).add_to_hass(hass)
    result = await hass.config_entries.flow.async_init(DOMAIN, context={"source": SOURCE_USER})
    assert result["type"] is FlowResultType.ABORT
    assert result["reason"] == "single_instance_allowed"
