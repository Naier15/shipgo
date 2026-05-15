from fastapi import APIRouter, Depends, status
from sqlalchemy.ext.asyncio import AsyncSession

from internal.core.di import get_password_hasher, get_user_repo
from internal.interfaces.auth import PasswordHasherInterface
from internal.interfaces.users import UserRepoInterface
from internal.dto.user import PasswordU, UserR
from internal.middleware.auth import require_current_user_id
from internal.usecases.users import change_password, get_user
from pkg.postgres import get_session


router_v1 = APIRouter(
    prefix="/v1/users",
    tags=["Users"],
)


@router_v1.get("/{user_id}", response_model=UserR, status_code=status.HTTP_200_OK)
async def get_user_(
    user_id: int,
    current_user_id: int = Depends(require_current_user_id),
    users: UserRepoInterface = Depends(get_user_repo),
) -> UserR:
    return await get_user(user_id=user_id, current_user_id=current_user_id, users=users)


@router_v1.put("/password", status_code=status.HTTP_204_NO_CONTENT)
async def change_password_(
    payload: PasswordU,
    current_user_id: int = Depends(require_current_user_id),
    users: UserRepoInterface = Depends(get_user_repo),
    hasher: PasswordHasherInterface = Depends(get_password_hasher),
    session: AsyncSession = Depends(get_session),
) -> None:
    await change_password(
        payload=payload,
        current_user_id=current_user_id,
        users=users,
        hasher=hasher,
        uow=session,
    )
