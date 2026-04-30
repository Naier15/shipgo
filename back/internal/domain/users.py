def validate_password_change(new_password: str, new_password_confirm: str) -> None:
    if len(new_password) < 8:
        raise ValueError("Новый пароль должен содержать минимум 8 символов")
    if new_password != new_password_confirm:
        raise ValueError("Passwords are different")
