from typing import Protocol


class UserEntityInterface(Protocol):
    id: int
    password: str | None


class UserRepoInterface(Protocol):
    async def get(self, id: int) -> UserEntityInterface | None: ...
    async def update(self, id: int, **kwargs) -> UserEntityInterface: ...
