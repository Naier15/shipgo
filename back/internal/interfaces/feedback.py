from typing import Any, Protocol


class FeedbackRepoInterface(Protocol):
    async def create(self, **kwargs: Any) -> Any: ...
