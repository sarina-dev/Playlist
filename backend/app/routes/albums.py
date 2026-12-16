from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.database import get_db
from app.models import Album
from app.schemas.music import AlbumDetail, AlbumOut

router = APIRouter(prefix="/albums", tags=["Albums"])


@router.get("", response_model=list[AlbumOut])
def list_albums(db: Session = Depends(get_db)):
    """List all albums."""
    return db.scalars(select(Album).order_by(Album.id)).all()


@router.get("/{album_id}", response_model=AlbumDetail)
def get_album(album_id: int, db: Session = Depends(get_db)):
    """Get one album with its artist and tracks."""
    album = db.get(Album, album_id)
    if album is None:
        raise HTTPException(status_code=404, detail="Album not found")
    return album
