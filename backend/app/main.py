"""Entry point of the Playlist API."""

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

app = FastAPI(
    title="Playlist API",
    description="Backend of Playlist, a simple music streaming platform.",
    version="0.1.0",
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
