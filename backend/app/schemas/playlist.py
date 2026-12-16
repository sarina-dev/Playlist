from pydantic import BaseModel, Field

from app.schemas.music import TrackOut


class PlaylistCreate(BaseModel):
    name: str = Field(min_length=1, max_length=100)
    description: str | None = Field(default=None, max_length=300)


class PlaylistOut(BaseModel):
    id: int
    name: str
    description: str | None = None
    track_count: int


class PlaylistDetail(BaseModel):
    id: int
    name: str
    description: str | None = None
    tracks: list[TrackOut]


class TrackRef(BaseModel):
    track_id: int
