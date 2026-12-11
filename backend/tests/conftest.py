import os
os.environ["DATABASE_URL"] = "sqlite:///./test_eventflow.db"
os.environ["JWT_SECRET"] = "test-secret"
os.environ["SERVE_STATIC"] = "0"
import pytest
from fastapi.testclient import TestClient
from app.database import Base, engine
from app.main import app

@pytest.fixture()
def client():
    Base.metadata.drop_all(bind=engine)
    Base.metadata.create_all(bind=engine)
    with TestClient(app) as test_client:
        yield test_client
    Base.metadata.drop_all(bind=engine)
