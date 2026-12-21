from __future__ import annotations

import hashlib
from typing import Self
from passlib.context import CryptContext

from internal.interfaces import IHasher


class Hasher(IHasher):
    def __init__(self) -> Self:
        self.crypto = CryptContext(schemes=["sha256_crypt"], deprecated="auto")

    def hash(self, password: str) -> str:
        return self.crypto.hash(password)

    def verify(self, password: str, password_hash: str) -> bool:
        return self.crypto.verify(password, password_hash)

    def encode(self, token: str) -> str:
        # Refresh token hash must be deterministic for DB lookup.
        return hashlib.sha256(token.encode("utf-8")).hexdigest()