from collections.abc import AsyncIterator
from contextlib import AsyncExitStack, asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy import text
from sqlalchemy.ext.asyncio import async_sessionmaker

from api.v1.api import router as router_v1
from core.config import get_settings
from database.mariadb_session import create_mariadb_engine
from database.mongodb_session import create_mongodb_client


@asynccontextmanager
async def lifespan(app: FastAPI) -> AsyncIterator[None]:
    settings = get_settings()
    async with AsyncExitStack() as stack:
        engine = create_mariadb_engine(settings)
        stack.push_async_callback(engine.dispose)
        mongo_client = create_mongodb_client(settings)
        stack.push_async_callback(mongo_client.close)

        async with engine.connect() as connection:
            await connection.execute(text("SELECT 1"))
        await mongo_client.admin.command("ping")

        app.state.mariadb_session = async_sessionmaker(engine, expire_on_commit=False)
        app.state.mongodb = mongo_client[settings.MONGODB_DATABASE]
        yield


settings = get_settings()
app = FastAPI(title=settings.APP_NAME, lifespan=lifespan)
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)
app.include_router(router_v1, prefix=settings.API_V1_STR)


@app.get("/health", tags=["health"])
async def health() -> dict[str, str]:
    """Process liveness; database connectivity is checked during startup."""
    return {"status": "ok"}
