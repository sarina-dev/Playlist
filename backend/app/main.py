"""Entry point of the Playlist API."""

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app import models  # noqa: F401  (makes sure all models are loaded)
from app.database import Base, engine

# Create the database tables if they do not exist yet.
Base.metadata.create_all(bind=engine)

app = FastAPI(
    title="Playlist API",
    description="Backend of Playlist, a simple music streaming platform.",
    version="0.2.0",
)

# Allow the website (running on another address) to call this API.
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/health", tags=["Health"])
def health_check():
    """Check that the server is running."""
    return {"status": "ok", "app": "Playlist"}
