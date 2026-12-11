from fastapi import Request
from pymongo import AsyncMongoClient
from pymongo.asynchronous.database import AsyncDatabase

from core.config import Settings


def create_mongodb_client(settings: Settings) -> AsyncMongoClient:
    return AsyncMongoClient(
        settings.mongodb_uri,
        serverSelectionTimeoutMS=5000,
        connectTimeoutMS=5000,
        timeoutMS=5000,
        tz_aware=True,
    )


async def get_mongodb(request: Request) -> AsyncDatabase:
    return request.app.state.mongodb
