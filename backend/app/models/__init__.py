"""Import every model here so SQLAlchemy knows about all tables."""

from app.models.music import Album, Artist, Track
from app.models.playlist import Favorite, Playlist, PlaylistTrack
from app.models.user import User

__all__ = [
    "Album",
    "Artist",
    "Favorite",
    "Playlist",
    "PlaylistTrack",
    "Track",
    "User",
]
