from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.auth import get_current_user
from app.database import get_db
from app.models import Playlist, PlaylistTrack, Track, User
from app.schemas.playlist import (
    PlaylistCreate,
    PlaylistDetail,
    PlaylistOut,
    TrackRef,
)

router = APIRouter(prefix="/playlists", tags=["Playlists"])


def get_own_playlist(db: Session, playlist_id: int, user: User) -> Playlist:
    """Find a playlist that belongs to the user, or answer 404."""
    playlist = db.get(Playlist, playlist_id)
    if playlist is None or playlist.owner_id != user.id:
        raise HTTPException(status_code=404, detail="Playlist not found")
    return playlist


def to_detail(playlist: Playlist) -> dict:
    return {
        "id": playlist.id,
        "name": playlist.name,
        "description": playlist.description,
        "tracks": [item.track for item in playlist.items],
    }


@router.get("", response_model=list[PlaylistOut])
def list_playlists(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    """List the playlists of the logged-in user."""
    playlists = db.scalars(
        select(Playlist).where(Playlist.owner_id == user.id).order_by(Playlist.id)
    ).all()
    return [
        {
            "id": p.id,
            "name": p.name,
            "description": p.description,
            "track_count": len(p.items),
        }
        for p in playlists
    ]


@router.post("", response_model=PlaylistDetail, status_code=201)
def create_playlist(
    data: PlaylistCreate,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Create a new playlist."""
    playlist = Playlist(name=data.name, description=data.description, owner_id=user.id)
    db.add(playlist)
    db.commit()
    db.refresh(playlist)
    return to_detail(playlist)


@router.get("/{playlist_id}", response_model=PlaylistDetail)
def get_playlist(
    playlist_id: int,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Get a playlist with its tracks."""
    return to_detail(get_own_playlist(db, playlist_id, user))


@router.delete("/{playlist_id}", status_code=204)
def delete_playlist(
    playlist_id: int,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Delete a playlist."""
    playlist = get_own_playlist(db, playlist_id, user)
    db.delete(playlist)
    db.commit()


@router.post("/{playlist_id}/tracks", response_model=PlaylistDetail, status_code=201)
def add_track(
    playlist_id: int,
    data: TrackRef,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Add a track to the end of a playlist."""
    playlist = get_own_playlist(db, playlist_id, user)
    if db.get(Track, data.track_id) is None:
        raise HTTPException(status_code=404, detail="Track not found")
    if any(item.track_id == data.track_id for item in playlist.items):
        raise HTTPException(status_code=409, detail="Track is already in this playlist")
    position = max((item.position for item in playlist.items), default=-1) + 1
    db.add(PlaylistTrack(playlist_id=playlist.id, track_id=data.track_id, position=position))
    db.commit()
    db.refresh(playlist)
    return to_detail(playlist)


@router.delete("/{playlist_id}/tracks/{track_id}", status_code=204)
def remove_track(
    playlist_id: int,
    track_id: int,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Remove a track from a playlist."""
    playlist = get_own_playlist(db, playlist_id, user)
    item = next((i for i in playlist.items if i.track_id == track_id), None)
    if item is None:
        raise HTTPException(status_code=404, detail="Track is not in this playlist")
    db.delete(item)
    db.commit()
