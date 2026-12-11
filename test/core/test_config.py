from urllib.parse import unquote_plus, urlsplit

from core.config import Settings


def test_database_passwords_with_reserved_characters():
    password = "p@ss:/?#%+ word"
    settings = Settings(
        _env_file=None,
        MARIADB_USERNAME="boards",
        MARIADB_PASSWORD=password,
        MARIADB_DATABASE="boards",
        MONGODB_USERNAME="boards",
        MONGODB_PASSWORD=password,
        MONGODB_DATABASE="boards",
    )

    assert settings.mariadb_url.password == password
    assert settings.mariadb_url.drivername == "mysql+asyncmy"
    assert unquote_plus(urlsplit(settings.mongodb_uri).password) == password
    assert password not in repr(settings)
