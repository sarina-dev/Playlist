"""Fill the database with sample data.

Run from the backend folder:
    python -m app.seed

The sample audio comes from SoundHelix, a site that offers free
example songs for testing. All artist and album names are made up.
"""

from sqlalchemy import select
from sqlalchemy.orm import Session

from app import models
from app.database import Base, SessionLocal, engine
from app.models import (
    Album,
    Artist,
    Favorite,
    Playlist,
    PlaylistTrack,
    Track,
    User,
)
from app.security import hash_password

AUDIO_URL = "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-{n}.mp3"

# The real length is read by the music player from the audio file,
# so this is only a placeholder value.
PLACEHOLDER_DURATION = 300

CATALOG = [
    {
        "artist": "Nova Waves",
        "bio": "Dreamy electronic music made for late-night drives.",
        "albums": [
            {"title": "Starlight", "year": 2022, "tracks": ["Ocean Drive", "Neon Skies", "Midnight Glow"]},
            {"title": "Afterglow", "year": 2023, "tracks": ["Golden Hour", "Fading Lights"]},
        ],
    },
    {
        "artist": "Echo Harbor",
        "bio": "Calm acoustic songs inspired by the sea.",
        "albums": [
            {"title": "Tides", "year": 2021, "tracks": ["Salt and Wind", "Quiet Shore", "Lighthouse"]},
        ],
    },
    {
        "artist": "Luna Parade",
        "bio": "Upbeat indie pop with big choruses.",
        "albums": [
            {"title": "Paper Moons", "year": 2020, "tracks": ["Confetti", "Summer Rain", "Paper Planes"]},
        ],
    },
    {
        "artist": "Pixel Drift",
        "bio": "Retro game-inspired synth music.",
        "albums": [
            {"title": "Level One", "year": 2024, "tracks": ["Press Start", "Bonus Round", "Final Boss"]},
        ],
    },
]


def seed(db: Session) -> bool:
    """Add sample data. Returns False if the database already has data."""
    if db.scalars(select(Artist).limit(1)).first() is not None:
        return False

    track_number = 0
    all_tracks: list[Track] = []

    for entry in CATALOG:
        artist = Artist(name=entry["artist"], bio=entry["bio"])
        db.add(artist)
        db.flush()  # gives the artist an id

        for album_data in entry["albums"]:
            album = Album(
                title=album_data["title"],
                year=album_data["year"],
                artist_id=artist.id,
            )
            db.add(album)
            db.flush()

            for title in album_data["tracks"]:
                track_number += 1
                song = (track_number - 1) % 17 + 1
                track = Track(
                    title=title,
                    duration_seconds=PLACEHOLDER_DURATION,
                    audio_url=AUDIO_URL.format(n=song),
                    artist_id=artist.id,
                    album_id=album.id,
                )
                db.add(track)
                all_tracks.append(track)

    db.flush()

    user = User(
        username="demo",
        email="demo@playlist.local",
        hashed_password=hash_password("demo1234"),
    )
    db.add(user)
    db.flush()

    playlist = Playlist(
        name="My First Playlist",
        description="A few songs to get started.",
        owner_id=user.id,
    )
    db.add(playlist)
    db.flush()

    for position, track in enumerate(all_tracks[:4]):
        db.add(PlaylistTrack(playlist_id=playlist.id, track_id=track.id, position=position))

    db.add(Favorite(user_id=user.id, track_id=all_tracks[0].id))

    db.commit()
    return True


if __name__ == "__main__":
    Base.metadata.create_all(bind=engine)
    with SessionLocal() as session:
        if seed(session):
            print("Sample data added. Demo login: demo / demo1234")
        else:
            print("The database already has data. Nothing was added.")
