import os

from dotenv import load_dotenv

load_dotenv()

DATABASE_URL = os.getenv("DATABASE_URL", "sqlite:///./eventflow.db")
JWT_SECRET = os.getenv("JWT_SECRET", "local-development-secret-change-me")
JWT_EXPIRE_MINUTES = int(os.getenv("JWT_EXPIRE_MINUTES", "60"))
CORS_ORIGINS = os.getenv("CORS_ORIGINS", "http://localhost:5173").split(",")
HOLD_MINUTES = int(os.getenv("HOLD_MINUTES", "10"))
MAX_TICKETS_PER_HOLD = int(os.getenv("MAX_TICKETS_PER_HOLD", "10"))
