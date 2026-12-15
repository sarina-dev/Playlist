import pytest
from sqlalchemy import create_engine, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.database import Base
from app.models import (
    Album,
    Artist,
    Favorite,
    Playlist,
    PlaylistTrack,
    Track,
    User,
)
from app.security import hash_password, verify_password
from app.seed import seed


@pytest.fixture()
def db():
    """A fresh in-memory database for every test."""
    engine = create_engine("sqlite://")
    Base.metadata.create_all(engine)
    with Session(engine) as session:
        yield session


def make_track(db):
    artist = Artist(name="Test Artist")
    db.add(artist)
    db.flush()
    album = Album(title="Test Album", year=2024, artist_id=artist.id)
    db.add(album)
    db.flush()
    track = Track(
        title="Test Song",
        duration_seconds=200,
        audio_url="http://example.com/a.mp3",
        artist_id=artist.id,
        album_id=album.id,
    )
    db.add(track)
    db.flush()
    return track


def make_user(db):
    user = User(username="sara", email="sara@example.com", hashed_password="x")
    db.add(user)
    db.flush()
    return user


def test_track_relationships(db):
    track = make_track(db)
    db.commit()
    assert track.artist.name == "Test Artist"
    assert track.album.title == "Test Album"
    assert track.album.artist.name == "Test Artist"


def test_playlist_keeps_track_order(db):
    user = make_user(db)
    track = make_track(db)
    playlist = Playlist(name="Mix", owner_id=user.id)
    db.add(playlist)
    db.flush()
    db.add(PlaylistTrack(playlist_id=playlist.id, track_id=track.id, position=0))
    db.commit()
    assert len(playlist.items) == 1
    assert playlist.items[0].track.title == "Test Song"


def test_same_track_cannot_be_favorited_twice(db):
    user = make_user(db)
    track = make_track(db)
    db.add(Favorite(user_id=user.id, track_id=track.id))
    db.commit()
    db.add(Favorite(user_id=user.id, track_id=track.id))
    with pytest.raises(IntegrityError):
        db.commit()


def test_username_must_be_unique(db):
    make_user(db)
    db.commit()
    db.add(User(username="sara", email="other@example.com", hashed_password="x"))
    with pytest.raises(IntegrityError):
        db.commit()


def test_seed_adds_data_once(db):
    assert seed(db) is True
    assert len(db.scalars(select(Track)).all()) > 0
    assert len(db.scalars(select(Artist)).all()) == 4
    assert seed(db) is False  # second run adds nothing


def test_password_hashing():
    stored = hash_password("secret123")
    assert stored != "secret123"
    assert verify_password("secret123", stored)
    assert not verify_password("wrong", stored)
