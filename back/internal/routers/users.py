from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession

from internal.adapters.user import User
from internal.auth.domain import hash_password, verify_password
from internal.dto.user import PasswordU, UserR
from internal.middleware.auth import require_current_user_id
from pkg.postgres import get_session


router_v1 = APIRouter(
    prefix="/v1/users",
    tags=["Users"],
)


@router_v1.get("/{user_id}", response_model=UserR, status_code=status.HTTP_200_OK)
async def get_user_(
    user_id: int,
    current_user_id: int = Depends(require_current_user_id),
    session: AsyncSession = Depends(get_session),
) -> UserR:
    if user_id != current_user_id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Access denied",
        )

    user = await User(session).get(user_id)
    if user is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="User not found",
        )

    return UserR.model_validate(user)


@router_v1.put("/password", status_code=status.HTTP_204_NO_CONTENT)
async def change_password_(
    payload: PasswordU,
    current_user_id: int = Depends(require_current_user_id),
    session: AsyncSession = Depends(get_session),
) -> None:
    if len(payload.new_password) < 8:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="Новый пароль должен содержать минимум 8 символов",
        )
    if payload.new_password != payload.new_password_confirm:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="Passwords are different",
        )

    user_repo = User(session)
    user = await user_repo.get(current_user_id)
    if user is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="User not found",
        )
    if not user.password or not verify_password(payload.current_password, user.password):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Current password is incorrect",
        )

    await user_repo.update(current_user_id, password=hash_password(payload.new_password))
    await session.commit()
