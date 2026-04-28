from sqlalchemy.ext.asyncio import AsyncSession

from internal.adapters.user import User
from internal.auth.domain import hash_password, verify_password
from internal.dto.user import PasswordU, UserR
from internal.core.errors import ForbiddenError, NotFoundError, UnauthorizedError, ValidationError


async def get_user(
    *,
    user_id: int,
    current_user_id: int,
    session: AsyncSession,
) -> UserR:
    if user_id != current_user_id:
        raise ForbiddenError("Access denied")

    user = await User(session).get(user_id)
    if user is None:
        raise NotFoundError("User not found")

    return UserR.model_validate(user)


async def change_password(
    *,
    payload: PasswordU,
    current_user_id: int,
    session: AsyncSession,
) -> None:
    if len(payload.new_password) < 8:
        raise ValidationError("Новый пароль должен содержать минимум 8 символов")
    if payload.new_password != payload.new_password_confirm:
        raise ValidationError("Passwords are different")

    user_repo = User(session)
    user = await user_repo.get(current_user_id)
    if user is None:
        raise NotFoundError("User not found")
    if not user.password or not verify_password(payload.current_password, user.password):
        raise UnauthorizedError("Current password is incorrect")

    await user_repo.update(current_user_id, password=hash_password(payload.new_password))
    await session.commit()
