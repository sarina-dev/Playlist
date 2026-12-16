"""Login tokens and the "who is the current user?" helper.

A token is a small signed piece of text that proves who the user is.
It contains the user id and an expiry time, plus a signature that only
the server can create. Uses only Python's standard library.
"""

import base64
import hashlib
import hmac
import json
import os
import time

from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from sqlalchemy.orm import Session

from app.database import get_db
from app.models import User

# In a real deployment, set the SECRET_KEY environment variable.
SECRET_KEY = os.getenv("SECRET_KEY", "dev-secret-change-me")
TOKEN_LIFETIME_SECONDS = 60 * 60 * 24 * 7  # 7 days

bearer_scheme = HTTPBearer(auto_error=False)


def _sign(data: str) -> str:
    return hmac.new(SECRET_KEY.encode(), data.encode(), hashlib.sha256).hexdigest()


def create_token(user_id: int) -> str:
    payload = {"uid": user_id, "exp": int(time.time()) + TOKEN_LIFETIME_SECONDS}
    data = base64.urlsafe_b64encode(json.dumps(payload).encode()).decode()
    return f"{data}.{_sign(data)}"


def read_token(token: str) -> int | None:
    """Return the user id inside a valid token, or None if it is invalid."""
    try:
        data, signature = token.split(".")
    except ValueError:
        return None
    if not hmac.compare_digest(_sign(data), signature):
        return None
    try:
        payload = json.loads(base64.urlsafe_b64decode(data.encode()))
    except ValueError:
        return None
    if payload.get("exp", 0) < time.time():
        return None
    return payload.get("uid")


def get_current_user(
    credentials: HTTPAuthorizationCredentials | None = Depends(bearer_scheme),
    db: Session = Depends(get_db),
) -> User:
    """Use this as a dependency in routes that need a logged-in user."""
    unauthorized = HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Not authenticated",
        headers={"WWW-Authenticate": "Bearer"},
    )
    if credentials is None:
        raise unauthorized
    user_id = read_token(credentials.credentials)
    user = db.get(User, user_id) if user_id else None
    if user is None:
        raise unauthorized
    return user
