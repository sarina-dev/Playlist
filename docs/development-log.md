# Development Log

## Day 1
- Created the project structure.
- Set up the FastAPI backend with a `/health` endpoint.
- Configured the SQLite database connection.
- Added the first automated test.

## Day 2
- Created the database models: users, artists, albums, tracks,
  playlists, playlist tracks and favorites.
- Added constraints so a track cannot be added twice to the same
  playlist or favorited twice by the same user.
- Added password hashing helpers.
- Added a seed script with sample artists, albums and tracks.
- Added tests for the models and the seed script.

## Day 3
- Added the REST API: tracks, artists, albums, search, playlists
  and favorites.
- Added registration, login and token-based authentication.
- Playlists and favorites belong to a user and need a login token.
- Added API tests that run on a temporary in-memory database.
