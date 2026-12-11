from sqlalchemy.ext.asyncio import AsyncSession
from fastapi import Depends, Cookie, HTTPException, Header

from board.service import BoardService
from board.repo import BoardRepo
from incorrect.repo import InCorrectRepo
from incorrect.service import InCorrectService

import os
if os.getenv("ENV", "local") == "production":
    from database.mariadb_session import get_db

async def get_board_repo(db: AsyncSession = Depends(get_db)) -> BoardRepo:
    return BoardRepo(db = db)

async def get_board_service(repo = Depends(get_board_repo)) -> BoardService:
    return BoardService(repo=repo)

async def get_incorrect_repo(db: AsyncSession = Depends(get_db))->InCorrectRepo:
    return InCorrectRepo(db = db)

async def get_incorrect_service(repo = Depends(get_incorrect_repo))->InCorrectService:
    return InCorrectService(repo=repo)