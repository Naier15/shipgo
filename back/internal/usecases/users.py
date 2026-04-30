from internal.dto.user import PasswordU, UserR
from internal.core.errors import ForbiddenError, NotFoundError, UnauthorizedError, ValidationError
from internal.domain.users import validate_password_change
from internal.interfaces.auth import PasswordHasherInterface
from internal.interfaces.common import UnitOfWorkInterface
from internal.interfaces.users import UserRepoInterface


async def get_user(
    *,
    user_id: int,
    current_user_id: int,
    users: UserRepoInterface,
) -> UserR:
    if user_id != current_user_id:
        raise ForbiddenError("Access denied")

    user = await users.get(user_id)
    if user is None:
        raise NotFoundError("User not found")

    return UserR.model_validate(user)


async def change_password(
    *,
    payload: PasswordU,
    current_user_id: int,
    users: UserRepoInterface,
    hasher: PasswordHasherInterface,
    uow: UnitOfWorkInterface,
) -> None:
    try:
        validate_password_change(payload.new_password, payload.new_password_confirm)
    except ValueError as e:
        raise ValidationError(str(e)) from e

    user = await users.get(current_user_id)
    if user is None:
        raise NotFoundError("User not found")
    if not user.password or not hasher.verify_password(payload.current_password, user.password):
        raise UnauthorizedError("Current password is incorrect")

    await users.update(current_user_id, password=hasher.hash_password(payload.new_password))
    await uow.commit()
