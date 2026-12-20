import re

import phonenumbers
from phonenumbers import NumberParseException, PhoneNumberFormat


class User:
    def __init__(self, *, user_id: int, admin: bool = False) -> None:
        self.user_id = user_id
        self.admin = admin

    def is_admin(self) -> bool:
        """Источник: internal/usecases/auth.py, signin, refresh_tokens, refresh_tokens_by_user_id
        (в токен кладётся bool(user.admin)); internal/middleware/auth.py, is_admin.
        """
        return bool(self.admin)

    def can_read(self, user_id: int) -> bool:
        """Источник: internal/usecases/users.py, get_user.
        Профиль доступен только самому пользователю.
        """
        return self.user_id == user_id

    @staticmethod
    def normalize_phone(raw: str | None, *, default_region: str = "RU") -> str | None:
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


    @staticmethod
    def validate_password_change(new_password: str, new_password_confirm: str) -> None:
        """Источник: internal/domain/users.py, validate_password_change."""
        if len(new_password) < 8:
            raise ValueError("Новый пароль должен содержать минимум 8 символов")
        if new_password != new_password_confirm:
            raise ValueError("Пароли не совпадают")

    @staticmethod
    def registration_conflict(*, email_taken: bool, phone_taken: bool) -> str | None:
        """Источник: internal/usecases/auth.py, signup.
        Сначала проверяется email, затем телефон. None — регистрация не конфликтует.
        """
        if email_taken:
            return "Email already registered"
        if phone_taken:
            return "Phone already registered"
        return None
