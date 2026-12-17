# Playlist 🎵

A simple music streaming website inspired by Spotify's user experience.
University course project.

## Features
- Browse tracks, albums and artists
- Search for music
- Create playlists
- Save favorite tracks
- Music player (planned: play, pause, next, previous, seek bar)

## Tech stack
- **Backend:** Python, FastAPI, SQLite, SQLAlchemy
- **Web:** HTML, CSS, JavaScript

## Project structure
```
Playlist/
├── backend/    # REST API and database
├── web/        # website (HTML, CSS, JavaScript)
├── docs/       # documentation and development log
└── README.md
```

## Run the backend
```bash
cd backend
python -m venv .venv
.venv\Scripts\activate        # Windows
# source .venv/bin/activate   # Mac / Linux
pip install -r requirements.txt
python -m app.seed            # adds sample data (run once)
uvicorn app.main:app --reload
```
Then open http://127.0.0.1:8000/docs to see and try the API.

Demo login created by the seed script: `demo` / `demo1234`.

## API overview

| Method | Path | What it does | Login needed |
|---|---|---|---|
| POST | `/auth/register` | Create an account | no |
| POST | `/auth/login` | Get an access token | no |
| GET | `/auth/me` | Show the current user | yes |
| GET | `/tracks`, `/tracks/{id}` | List / get tracks | no |
| GET | `/artists`, `/artists/{id}` | List / get artists | no |
| GET | `/albums`, `/albums/{id}` | List / get albums | no |
| GET | `/search?q=...` | Search tracks, artists, albums | no |
| GET, POST | `/playlists` | List / create my playlists | yes |
| GET, DELETE | `/playlists/{id}` | Get / delete a playlist | yes |
| POST | `/playlists/{id}/tracks` | Add a track to a playlist | yes |
| DELETE | `/playlists/{id}/tracks/{track_id}` | Remove a track | yes |
| GET | `/favorites` | List my favorite tracks | yes |
| POST, DELETE | `/favorites/{track_id}` | Add / remove a favorite | yes |

To use the endpoints that need a login in the `/docs` page: call
`/auth/login`, copy the `access_token`, click **Authorize** and paste it.

## Run the website
The website is plain HTML, CSS and JavaScript, so nothing needs to be installed.
1. Start the backend (see above).
2. Open `web/index.html` in your browser.

## Run the tests
```bash
cd backend
pytest
```

## Status
See [docs/development-log.md](docs/development-log.md).
