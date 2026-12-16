from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.database import get_db
from app.models import Track
from app.schemas.music import TrackOut

router = APIRouter(prefix="/tracks", tags=["Tracks"])


@router.get("", response_model=list[TrackOut])
def list_tracks(
    skip: int = Query(0, ge=0),
    limit: int = Query(50, ge=1, le=100),
    db: Session = Depends(get_db),
):
    """List tracks."""
    return db.scalars(select(Track).order_by(Track.id).offset(skip).limit(limit)).all()


@router.get("/{track_id}", response_model=TrackOut)
def get_track(track_id: int, db: Session = Depends(get_db)):
    """Get one track."""
    track = db.get(Track, track_id)
    if track is None:
        raise HTTPException(status_code=404, detail="Track not found")
    return track
