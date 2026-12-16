"""Entry point of the Playlist API."""

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app import models  # noqa: F401  (makes sure all models are loaded)
from app.database import Base, engine
from app.routes import albums, artists, auth, favorites, playlists, search, tracks

# Create the database tables if they do not exist yet.
Base.metadata.create_all(bind=engine)

app = FastAPI(
    title="Playlist API",
    description="Backend of Playlist, a simple music streaming platform.",
    version="0.3.0",
)

# Allow the website (running on another address) to call this API.
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth.router)
app.include_router(tracks.router)
app.include_router(artists.router)
app.include_router(albums.router)
app.include_router(search.router)
app.include_router(playlists.router)
app.include_router(favorites.router)


@app.get("/health", tags=["Health"])
def health_check():
    """Check that the server is running."""
    return {"status": "ok", "app": "Playlist"}
