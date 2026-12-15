"""A WebSocket client as the frontend uses one, for the API's tests."""

from dataclasses import dataclass
from typing import Any

from pytest_homeassistant_custom_component.typing import MockHAClientWebSocket


@dataclass
class Client:
    """A connected frontend."""

    ws: MockHAClientWebSocket  # its WebSocket connection
    subscription: int | None = None  # the id of its subscription, once subscribed

    async def call(self, command: str, **data: Any) -> dict[str, Any]:  # noqa: ANN401 - JSON
        """Send a command; its answer (`success`, `result` or `error`)."""
        await self.ws.send_json_auto_id({"type": command, **data})
        answer: dict[str, Any] = await self.ws.receive_json()
        return answer

    async def result(self, command: str, **data: Any) -> Any:  # noqa: ANN401 - JSON
        """Send a command that must succeed; its result."""
        answer = await self.call(command, **data)
        assert answer["success"], answer
        return answer["result"]

    async def error(self, command: str, **data: Any) -> str:  # noqa: ANN401 - JSON
        """Send a command that must fail; its error code."""
        answer = await self.call(command, **data)
        assert not answer["success"], answer
        code: str = answer["error"]["code"]
        return code

    async def subscribe(self) -> dict[str, Any]:
        """Subscribe; the first snapshot."""
        answer = await self.call("weekheat/subscribe")
        assert answer["success"], answer
        self.subscription = answer["id"]
        return await self.snapshot()

    async def snapshot(self) -> dict[str, Any]:
        """The next snapshot sent."""
        message = await self.ws.receive_json()
        assert message["type"] == "event", message
        snapshot: dict[str, Any] = message["event"]["snapshot"]
        return snapshot
