from pydantic import BaseModel, ConfigDict


class ArtistOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    name: str
    bio: str | None = None
    image_url: str | None = None


class AlbumOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    title: str
    year: int | None = None
    cover_url: str | None = None
    artist_id: int


class TrackOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    title: str
    duration_seconds: int
    audio_url: str
    cover_url: str | None = None
    artist: ArtistOut
    album: AlbumOut | None = None


class ArtistDetail(ArtistOut):
    albums: list[AlbumOut] = []
    tracks: list[TrackOut] = []


class AlbumDetail(AlbumOut):
    artist: ArtistOut
    tracks: list[TrackOut] = []


class SearchResults(BaseModel):
    tracks: list[TrackOut]
    artists: list[ArtistOut]
    albums: list[AlbumOut]
