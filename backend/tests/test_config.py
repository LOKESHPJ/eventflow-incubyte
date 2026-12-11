import pytest

from app.config import _normalize_database_url


@pytest.mark.parametrize(
    ("raw", "expected"),
    [
        ("postgresql://user:pass@host:5432/eventflow", "postgresql+psycopg://user:pass@host:5432/eventflow"),
        ("postgres://user:pass@host:5432/eventflow", "postgresql+psycopg://user:pass@host:5432/eventflow"),
        ("postgresql+psycopg://user:pass@host/eventflow", "postgresql+psycopg://user:pass@host/eventflow"),
        ("sqlite:///./eventflow.db", "sqlite:///./eventflow.db"),
    ],
)
def test_database_url_uses_psycopg3_driver(raw: str, expected: str):
    assert _normalize_database_url(raw) == expected
