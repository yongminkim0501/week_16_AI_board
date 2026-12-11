from collections.abc import AsyncIterator

from fastapi import Request
from sqlalchemy.ext.asyncio import AsyncEngine, AsyncSession, create_async_engine
from sqlalchemy.orm import DeclarativeBase

from core.config import Settings


class Base(DeclarativeBase):
    pass


def create_mariadb_engine(settings: Settings) -> AsyncEngine:
    return create_async_engine(
        settings.mariadb_url,
        pool_pre_ping=True,
        pool_recycle=1800,
        connect_args={"connect_timeout": 5},
    )


async def get_db(request: Request) -> AsyncIterator[AsyncSession]:
    # Services explicitly commit successful writes; uncommitted work is rolled back.
    async with request.app.state.mariadb_session() as session:
        yield session
