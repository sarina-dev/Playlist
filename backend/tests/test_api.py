from tests.conftest import login_headers


# ----- music -----

def test_list_tracks(client):
    response = client.get("/tracks")
    assert response.status_code == 200
    tracks = response.json()
    assert len(tracks) == 14
    assert tracks[0]["artist"]["name"] == "Nova Waves"


def test_get_track_and_missing_track(client):
    assert client.get("/tracks/1").json()["title"] == "Ocean Drive"
    assert client.get("/tracks/9999").status_code == 404


def test_artist_detail_has_albums_and_tracks(client):
    artists = client.get("/artists").json()
    assert len(artists) == 4
    nova = next(a for a in artists if a["name"] == "Nova Waves")
    detail = client.get(f"/artists/{nova['id']}").json()
    assert len(detail["albums"]) == 2
    assert len(detail["tracks"]) == 5


def test_album_detail(client):
    detail = client.get("/albums/1").json()
    assert detail["title"] == "Starlight"
    assert detail["artist"]["name"] == "Nova Waves"
    assert len(detail["tracks"]) == 3


def test_search(client):
    result = client.get("/search", params={"q": "nova"}).json()
    assert [a["name"] for a in result["artists"]] == ["Nova Waves"]

    result = client.get("/search", params={"q": "OCEAN"}).json()
    assert [t["title"] for t in result["tracks"]] == ["Ocean Drive"]

    result = client.get("/search", params={"q": "paper"}).json()
    assert len(result["albums"]) == 1
    assert len(result["tracks"]) >= 1


def test_search_needs_a_query(client):
    assert client.get("/search").status_code == 422


# ----- authentication -----

def test_register_login_and_me(client):
    response = client.post(
        "/auth/register",
        json={"username": "sara", "email": "sara@example.com", "password": "secret1"},
    )
    assert response.status_code == 201
    assert "password" not in response.json()

    headers = login_headers(client, "sara", "secret1")
    me = client.get("/auth/me", headers=headers)
    assert me.status_code == 200
    assert me.json()["username"] == "sara"


def test_register_duplicate_username(client):
    response = client.post(
        "/auth/register",
        json={"username": "demo", "email": "new@example.com", "password": "secret1"},
    )
    assert response.status_code == 409


def test_login_with_wrong_password(client):
    response = client.post(
        "/auth/login", json={"username": "demo", "password": "wrong-password"}
    )
    assert response.status_code == 401


def test_fake_token_is_rejected(client):
    response = client.get("/auth/me", headers={"Authorization": "Bearer garbage"})
    assert response.status_code == 401


# ----- playlists -----

def test_playlists_require_login(client):
    assert client.get("/playlists").status_code == 401


def test_demo_user_sees_seeded_playlist(client, auth_headers):
    playlists = client.get("/playlists", headers=auth_headers).json()
    assert len(playlists) == 1
    assert playlists[0]["name"] == "My First Playlist"
    assert playlists[0]["track_count"] == 4


def test_create_playlist_add_and_remove_track(client, auth_headers):
    created = client.post("/playlists", json={"name": "Gym"}, headers=auth_headers)
    assert created.status_code == 201
    playlist_id = created.json()["id"]

    added = client.post(
        f"/playlists/{playlist_id}/tracks", json={"track_id": 2}, headers=auth_headers
    )
    assert added.status_code == 201
    assert [t["id"] for t in added.json()["tracks"]] == [2]

    again = client.post(
        f"/playlists/{playlist_id}/tracks", json={"track_id": 2}, headers=auth_headers
    )
    assert again.status_code == 409

    removed = client.delete(f"/playlists/{playlist_id}/tracks/2", headers=auth_headers)
    assert removed.status_code == 204
    detail = client.get(f"/playlists/{playlist_id}", headers=auth_headers).json()
    assert detail["tracks"] == []


def test_add_missing_track_to_playlist(client, auth_headers):
    response = client.post(
        "/playlists/1/tracks", json={"track_id": 9999}, headers=auth_headers
    )
    assert response.status_code == 404


def test_delete_playlist(client, auth_headers):
    assert client.delete("/playlists/1", headers=auth_headers).status_code == 204
    assert client.get("/playlists/1", headers=auth_headers).status_code == 404


def test_cannot_see_another_users_playlist(client):
    client.post(
        "/auth/register",
        json={"username": "other", "email": "other@example.com", "password": "secret1"},
    )
    headers = login_headers(client, "other", "secret1")
    assert client.get("/playlists/1", headers=headers).status_code == 404
    assert client.get("/playlists", headers=headers).json() == []


# ----- favorites -----

def test_favorites_add_list_remove(client, auth_headers):
    # the seed script already made track 1 a favorite
    assert [t["id"] for t in client.get("/favorites", headers=auth_headers).json()] == [1]

    assert client.post("/favorites/5", headers=auth_headers).status_code == 201
    # adding twice is harmless
    assert client.post("/favorites/5", headers=auth_headers).status_code == 201
    ids = [t["id"] for t in client.get("/favorites", headers=auth_headers).json()]
    assert ids == [1, 5]

    assert client.delete("/favorites/5", headers=auth_headers).status_code == 204
    assert client.delete("/favorites/5", headers=auth_headers).status_code == 404


def test_favorite_missing_track(client, auth_headers):
    assert client.post("/favorites/9999", headers=auth_headers).status_code == 404


def test_favorites_require_login(client):
    assert client.get("/favorites").status_code == 401
