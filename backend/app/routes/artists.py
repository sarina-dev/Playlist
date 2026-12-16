from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.database import get_db
from app.models import Artist
from app.schemas.music import ArtistDetail, ArtistOut

router = APIRouter(prefix="/artists", tags=["Artists"])


@router.get("", response_model=list[ArtistOut])
def list_artists(db: Session = Depends(get_db)):
    """List all artists."""
    return db.scalars(select(Artist).order_by(Artist.name)).all()


@router.get("/{artist_id}", response_model=ArtistDetail)
def get_artist(artist_id: int, db: Session = Depends(get_db)):
    """Get one artist with their albums and tracks."""
    artist = db.get(Artist, artist_id)
    if artist is None:
        raise HTTPException(status_code=404, detail="Artist not found")
    return artist
