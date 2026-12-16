from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.auth import create_token, get_current_user
from app.database import get_db
from app.models import User
from app.schemas.user import LoginRequest, Token, UserCreate, UserOut
from app.security import hash_password, verify_password

router = APIRouter(prefix="/auth", tags=["Authentication"])


@router.post("/register", response_model=UserOut, status_code=201)
def register(data: UserCreate, db: Session = Depends(get_db)):
    """Create a new account."""
    exists = db.scalars(
        select(User).where((User.username == data.username) | (User.email == data.email))
    ).first()
    if exists:
        raise HTTPException(status_code=409, detail="Username or email already in use")
    user = User(
        username=data.username,
        email=data.email,
        hashed_password=hash_password(data.password),
    )
    db.add(user)
    db.commit()
    db.refresh(user)
    return user


@router.post("/login", response_model=Token)
def login(data: LoginRequest, db: Session = Depends(get_db)):
    """Log in and get an access token."""
    user = db.scalars(select(User).where(User.username == data.username)).first()
    if user is None or not verify_password(data.password, user.hashed_password):
        raise HTTPException(status_code=401, detail="Incorrect username or password")
    return Token(access_token=create_token(user.id))


@router.get("/me", response_model=UserOut)
def me(user: User = Depends(get_current_user)):
    """Show the logged-in user."""
    return user
