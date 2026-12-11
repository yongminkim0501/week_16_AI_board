from importlib import import_module
from unittest.mock import AsyncMock, MagicMock

import pytest
from fastapi.testclient import TestClient

from core.config import get_settings


@pytest.fixture
def app_resources(monkeypatch):
    for name, value in {
        "MARIADB_USERNAME": "boards",
        "MARIADB_PASSWORD": "test_password",
        "MARIADB_DATABASE": "boards",
        "MONGODB_USERNAME": "boards",
        "MONGODB_PASSWORD": "test_password",
        "MONGODB_DATABASE": "boards",
    }.items():
        monkeypatch.setenv(name, value)
    get_settings.cache_clear()
    main = import_module("main")
    engine = MagicMock()
    connection = AsyncMock()
    engine.connect.return_value.__aenter__ = AsyncMock(return_value=connection)
    engine.connect.return_value.__aexit__ = AsyncMock(return_value=False)
    engine.dispose = AsyncMock()
    mongo = MagicMock()
    mongo.admin.command = AsyncMock(return_value={"ok": 1})
    mongo.close = AsyncMock()
    monkeypatch.setattr(main, "create_mariadb_engine", lambda settings: engine)
    monkeypatch.setattr(main, "create_mongodb_client", lambda settings: mongo)
    yield main.app, engine, connection, mongo
    get_settings.cache_clear()


def test_startup_health_docs_and_shutdown(app_resources):
    app, engine, connection, mongo = app_resources
    with TestClient(app) as client:
        assert client.get("/health").json() == {"status": "ok"}
        assert client.get("/docs").status_code == 200
        connection.execute.assert_awaited_once()
        mongo.admin.command.assert_awaited_once_with("ping")
        engine.dispose.assert_not_awaited()
        mongo.close.assert_not_awaited()

    engine.dispose.assert_awaited_once()
    mongo.close.assert_awaited_once()


@pytest.mark.parametrize("failed_database", ["mariadb", "mongodb"])
def test_startup_failure_releases_both_clients(app_resources, failed_database):
    app, engine, connection, mongo = app_resources
    operation = connection.execute if failed_database == "mariadb" else mongo.admin.command
    operation.side_effect = RuntimeError("database unavailable")

    with pytest.raises(RuntimeError, match="database unavailable"):
        with TestClient(app):
            pytest.fail("Application must not start without both databases")

    engine.dispose.assert_awaited_once()
    mongo.close.assert_awaited_once()
