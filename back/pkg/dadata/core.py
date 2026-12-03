from typing import Any, ClassVar, TypedDict

from dadata import DadataAsync


PRIMORSKY_REGION_KLADR = "25"
PRIMORSKY_KLADR_ID = "2500000000000"


class Organisation(TypedDict):
    title: str | None
    inn: str | None
    kpp: str | None
    orgn: str | None
    address: str | None
    phone: str | None


def _text(value: object) -> str | None:
    if value is None:
        return None
    text = str(value).strip()
    return text or None


def _organisation(suggestion: dict[str, Any]) -> Organisation:
    data = suggestion.get("data") or {}
    name = data.get("name") or {}
    address = data.get("address") or {}
    phones = data.get("phones") or []
    phone = None
    if isinstance(phones, list) and phones:
        first = phones[0] or {}
        phone = _text(first.get("value") or first.get("unrestricted_value"))
    return {
        "title": _text(name.get("short_with_opf") or suggestion.get("value")),
        "inn": _text(data.get("inn")),
        "kpp": _text(data.get("kpp")),
        "orgn": _text(data.get("ogrn")),
        "address": _text(address.get("unrestricted_value") or address.get("value")),
        "phone": phone,
    }


def _is_primorsky(suggestion: dict[str, Any]) -> bool:
    data = suggestion.get("data") or {}
    address = data.get("address") or {}
    address_data = address.get("data") or {}
    region_kladr = str(address_data.get("region_kladr_id") or "")
    if region_kladr.startswith(PRIMORSKY_REGION_KLADR):
        return True
    region = str(address_data.get("region") or "")
    return region.casefold() == "приморский"


class DadataClient:

    _token: ClassVar[str] = ""
    _secret: ClassVar[str] = ""
    _instance: ClassVar["DadataClient | None"] = None

    @classmethod
    def configure(cls, *, token: str, secret: str) -> None:
        cls._token = token.strip()
        cls._secret = secret.strip()

    def __init__(self) -> None:
        if not self._token:
            raise RuntimeError("Dadata is not configured. Call DadataClient.configure() on startup.")
        self._client = DadataAsync(self._token, self._secret or None)

    @staticmethod
    def _primorsky_parties(suggestions: list[dict[str, Any]]) -> list[Organisation]:
        return [_organisation(item) for item in suggestions if _is_primorsky(item)]

    async def get_organisation_by_inn(self, inn: str) -> list[Organisation]:
        """Организации с этим ИНН, зарегистрированные в Приморском крае."""
        query = inn.strip()
        if not query:
            return []
        suggestions = await self._client.find_by_id(
            "party",
            query,
            locations=[{"kladr_id": PRIMORSKY_KLADR_ID}],
        )
        return self._primorsky_parties(suggestions)

    async def get_organisation_by_name(self, name: str) -> list[Organisation]:
        """Организации с таким названием, зарегистрированные в Приморском крае."""
        query = name.strip()
        if not query:
            return []
        suggestions = await self._client.suggest(
            "party",
            query,
            locations=[{"kladr_id": PRIMORSKY_KLADR_ID}],
        )
        return self._primorsky_parties(suggestions)

    async def close(self) -> None:
        await self._client.close()

    @classmethod
    async def close_instance(cls) -> None:
        if cls._instance is not None:
            await cls._instance.close()
            cls._instance = None


def get_dadata() -> DadataClient:
    if not DadataClient._token:
        raise RuntimeError("Dadata is not configured. Call DadataClient.configure() on startup.")
    if DadataClient._instance is None:
        DadataClient._instance = DadataClient()
    return DadataClient._instance
