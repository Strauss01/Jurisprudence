from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.middleware.trustedhost import TrustedHostMiddleware
from contextlib import asynccontextmanager
import logging
import os

from app.config import settings
from app.database import create_tables
from app.api.v1.endpoints import auth, documents, analysis, copilot, litigation, dashboard

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s [%(levelname)s] %(name)s: %(message)s",
)
logger = logging.getLogger(__name__)


@asynccontextmanager
async def lifespan(app: FastAPI):
    logger.info("Starting Jurisprudence API...")
    os.makedirs("./data", exist_ok=True)
    create_tables()
    logger.info("Database tables initialized")
    yield
    logger.info("Shutting down Jurisprudence API")


app = FastAPI(
    title="Jurisprudence API",
    description="AI-powered Legal Intelligence Platform",
    version="1.0.0",
    lifespan=lifespan,
    docs_url="/api/docs",
    redoc_url="/api/redoc",
)

# CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.ALLOWED_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Routers
PREFIX = "/api/v1"
app.include_router(auth.router, prefix=PREFIX)
app.include_router(documents.router, prefix=PREFIX)
app.include_router(analysis.router, prefix=PREFIX)
app.include_router(copilot.router, prefix=PREFIX)
app.include_router(litigation.router, prefix=PREFIX)
app.include_router(dashboard.router, prefix=PREFIX)


@app.get("/")
def root():
    return {"name": "Jurisprudence", "version": "1.0.0", "status": "operational"}


@app.get("/health")
def health():
    return {"status": "healthy"}
