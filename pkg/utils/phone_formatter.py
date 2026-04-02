import re

import phonenumbers
from phonenumbers import NumberParseException, PhoneNumberFormat


def format_phone(
    raw: str | None,
    *,
    default_region: str = "RU",
) -> str | None:
    """
    Приводит номер к виду E.164 (+<код><цифры>), например +79991234567.

    Понимает ввод с пробелами, скобками, дефисами, ведущим 8 для РФ и т.п.
    Для номеров без кода страны используется default_region (по умолчанию RU).

    :param raw: строка с номером или None
    :param default_region: ISO 3166-1 alpha-2, если в строке нет кода страны
    :return: E.164 или None, если передана пустая строка / None
    :raises ValueError: если номер распарсить нельзя или он невалиден
    """
    if raw is None:
        return None
    s = raw.strip()
    if not s:
        return None

    s = re.sub(r"[\s().\-]", "", s)

    try:
        num = phonenumbers.parse(s, default_region)
    except NumberParseException as e:
        raise ValueError(f"Cannot parse phone number: {raw!r}") from e

    if not phonenumbers.is_valid_number(num):
        raise ValueError(f"Invalid phone number: {raw!r}")

    return phonenumbers.format_number(num, PhoneNumberFormat.E164)
