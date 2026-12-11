from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from secops_soar.api.routes import router
from secops_soar.config import get_settings
from secops_soar.infrastructure.database import create_schema, dispose_database
from secops_soar.infrastructure.redis import close_redis


@asynccontextmanager
async def lifespan(_: FastAPI):
    await create_schema()
    yield
    await close_redis()
    await dispose_database()


settings = get_settings()
app = FastAPI(title=settings.app_name, version="1.0.0", lifespan=lifespan)
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:8080", "http://127.0.0.1:8080", "http://localhost:5173", "http://localhost:8000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)
app.include_router(router)
