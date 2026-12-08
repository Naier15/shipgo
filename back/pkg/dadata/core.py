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


def to_str(value: object) -> str | None:
    if value is None:
        return None
    text = str(value).strip()
    return text or None


def to_organisation(suggestion: dict[str, Any]) -> Organisation:
    data = suggestion.get("data") or {}
    name = data.get("name") or {}
    address = data.get("address") or {}
    phones = data.get("phones") or []
    phone = None
    if isinstance(phones, list) and phones:
        first = phones[0] or {}
        phone = to_str(first.get("value") or first.get("unrestricted_value"))
    return {
        "title": to_str(name.get("short_with_opf") or suggestion.get("value")),
        "inn": to_str(data.get("inn")),
        "kpp": to_str(data.get("kpp")),
        "orgn": to_str(data.get("ogrn")),
        "address": to_str(address.get("unrestricted_value") or address.get("value")),
        "phone": phone,
    }


def is_primorsky(suggestion: dict[str, Any]) -> bool:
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
        self._client = DadataAsync(self._token, self._secret or None)

    @staticmethod
    def primorsky_parties(suggestions: list[dict[str, Any]]) -> list[Organisation]:
        return [to_organisation(item) for item in suggestions if is_primorsky(item)]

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
        return self.primorsky_parties(suggestions)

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
        return self.primorsky_parties(suggestions)

    async def geolocate(
        self,
        lat: float,
        lon: float,
        radius_meters: int = 100,
    ) -> list[dict[str, Any]]:
        """Ближайшие адреса по координатам."""
        return await self._client.geolocate(
            name="address",
            lat=lat,
            lon=lon,
            radius_meters=radius_meters,
        )

    async def clean_address(self, source: str) -> dict[str, Any] | None:
        """Стандартизованный адрес по свободной строке."""
        query = source.strip()
        if not query:
            return None
        return await self._client.clean("address", query)

    async def get_address(self, query: str) -> list[dict[str, Any]]:
        """Подсказки адресов по части строки."""
        text = query.strip()
        if not text:
            return []
        return await self._client.suggest("address", text)

    async def close(self) -> None:
        await self._client.close()
        DadataClient._instance = None


def get_dadata(token: str | None = None, secret: str | None = None) -> DadataClient:
    if not (DadataClient._token and DadataClient._secret):
        if not token:
            raise RuntimeError("Dadata is not configured. token parameter is required.")
        if not secret:
            raise RuntimeError("Dadata is not configured. secret parameter is required.")
        DadataClient.configure(token=token, secret=secret)
    if DadataClient._instance is None:
        DadataClient._instance = DadataClient()
    return DadataClient._instance
