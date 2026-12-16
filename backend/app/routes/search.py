from fastapi import APIRouter, Depends, Query
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.database import get_db
from app.models import Album, Artist, Track
from app.schemas.music import SearchResults

router = APIRouter(prefix="/search", tags=["Search"])


@router.get("", response_model=SearchResults)
def search(q: str = Query(min_length=1, max_length=100), db: Session = Depends(get_db)):
    """Search tracks, artists and albums by name (not case sensitive)."""
    pattern = f"%{q}%"
    return {
        "tracks": db.scalars(
            select(Track).where(Track.title.ilike(pattern)).order_by(Track.id).limit(20)
        ).all(),
        "artists": db.scalars(
            select(Artist).where(Artist.name.ilike(pattern)).order_by(Artist.name).limit(20)
        ).all(),
        "albums": db.scalars(
            select(Album).where(Album.title.ilike(pattern)).order_by(Album.id).limit(20)
        ).all(),
    }
