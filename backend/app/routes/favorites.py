from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.auth import get_current_user
from app.database import get_db
from app.models import Favorite, Track, User
from app.schemas.music import TrackOut

router = APIRouter(prefix="/favorites", tags=["Favorites"])


def find_favorite(db: Session, user: User, track_id: int) -> Favorite | None:
    return db.scalars(
        select(Favorite).where(Favorite.user_id == user.id, Favorite.track_id == track_id)
    ).first()


@router.get("", response_model=list[TrackOut])
def list_favorites(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    """List the favorite tracks of the logged-in user."""
    rows = db.scalars(
        select(Favorite).where(Favorite.user_id == user.id).order_by(Favorite.id)
    ).all()
    return [row.track for row in rows]


@router.post("/{track_id}", response_model=TrackOut, status_code=201)
def add_favorite(
    track_id: int,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Mark a track as a favorite (does nothing if it already is one)."""
    track = db.get(Track, track_id)
    if track is None:
        raise HTTPException(status_code=404, detail="Track not found")
    if find_favorite(db, user, track_id) is None:
        db.add(Favorite(user_id=user.id, track_id=track_id))
        db.commit()
    return track


@router.delete("/{track_id}", status_code=204)
def remove_favorite(
    track_id: int,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Remove a track from the favorites."""
    favorite = find_favorite(db, user, track_id)
    if favorite is None:
        raise HTTPException(status_code=404, detail="Track is not a favorite")
    db.delete(favorite)
    db.commit()
