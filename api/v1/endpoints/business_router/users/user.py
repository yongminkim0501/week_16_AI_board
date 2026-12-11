from pathlib import Path

from fastapi import APIRouter, Depends, HTTPException, status

from api.v1.depends import get_current_user, get_user_servic
from models import User
from schemas import (
    UserCreate,
    UserCreateResponse,
    UserDeleteResponse,
    UserRePassword,
    UserRePasswordRequest,
    UserUpdate,
    UserUpdateResponse
)
from service.user.user_service import UserService

router = APIRouter()

@router.get("/me", response_model = UserResponse)
async def get_user_data(
    user:User = Depends(get_current_user),
    user_service: UserService = Depends(get_user_service)
):
    return await user_service.get_user_data(user.user_id)

@router.post("/", response_model=UserCreateResponse, status_code=status.HTTP_201_CREATED)
async def create_user(
    user: UserCreate,
    user_crud: UserService = Depends(get_user_service)
):
    return await user_crud.create_user(user)

@router.patch("/me", response_model=UserUpdateResponse, status_code=status.HTTP_200_OK)
async def update_user(
    user: UserUpdate,
    user_crud: UserService = Depends(get_user_service),
    current_user: User = Depends(get_current_user)
):
    return await user_crud.update_user(user, current_user)

@router.delete("/me", response_model=UserDeleteResponse, status_code=status.HTTP_200_OK)
async def delete_user(
    user_crud: UserService = Depends(get_user_service),
    current_user: User = Depends(get_current_user)
):
    return await user_crud.delete_user(current_user)

@router.post("/re-password", response_model=UserRePassword, status_code=status.HTTP_200_OK)
async def re_password(
    re_form: UserRePasswordRequest,
    user_crud: UserService = Depends(get_user_service),
    mail_crud: MailCRUD = Depends(get_mail_crud),
):
    email = await mail_crud.verify_reset_token(re_form.reset_token)
    if not email:
        raise HTTPException(status_code=401, detail="유효하지 않거나 만료된 토큰입니다.")
    return await user_crud.register_re_password_by_email(email=email, user_pw=re_form.user_pw)