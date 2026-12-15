# Playlist 🎵

A simple music streaming website inspired by Spotify's user experience.
University course project.

## Features (planned)
- Browse tracks, albums and artists
- Search for music
- Create playlists
- Save favorite tracks
- Music player (play, pause, next, previous, seek bar)

## Tech stack
- **Backend:** Python, FastAPI, SQLite, SQLAlchemy
- **Web:** HTML, CSS, JavaScript

## Project structure
```
Playlist/
├── backend/    # REST API and database
├── web/        # website (coming soon)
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
Then open http://127.0.0.1:8000/docs to see the API documentation.

Demo login created by the seed script: `demo` / `demo1234`.

## Run the tests
```bash
cd backend
pytest
```

## Status
See [docs/development-log.md](docs/development-log.md).
