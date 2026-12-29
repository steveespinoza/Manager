from datetime import datetime, timedelta, timezone

import bcrypt
import jwt
from fastapi import Depends, HTTPException, Request
from sqlalchemy.orm import Session

from .config import get_settings
from .database import get_db
from .models import ADMIN, OWNER, User

COOKIE = "session"
SESSION_HOURS = 8


def hash_password(password: str) -> str:
    return bcrypt.hashpw(password.encode(), bcrypt.gensalt()).decode()


# Se compara cuando el correo no existe, para que el login tarde lo mismo y no lo revele.
DUMMY_HASH = hash_password("")


def verify_password(password: str, password_hash: str) -> bool:
    data = password.encode()
    return len(data) <= 72 and bcrypt.checkpw(data, password_hash.encode())


def create_token(user: User) -> str:
    expires = datetime.now(timezone.utc) + timedelta(hours=SESSION_HOURS)
    payload = {"sub": str(user.id), "ver": user.session_version, "exp": expires}
    return jwt.encode(payload, get_settings().secret_key, "HS256")


def current_user(request: Request, db: Session = Depends(get_db)) -> User:
    try:
        payload = jwt.decode(request.cookies.get(COOKIE, ""), get_settings().secret_key, ["HS256"])
        user = db.get(User, int(payload["sub"]))
        # Una versión anterior significa que la contraseña cambió después de iniciar esta sesión.
        if user and payload["ver"] != user.session_version:
            user = None
    except (jwt.PyJWTError, KeyError, ValueError):
        user = None
    if user is None:
        raise HTTPException(401, "Inicia sesión para continuar")
    request.state.session_expires = payload["exp"]
    return user


def require_role(role: str):
    def check(user: User = Depends(current_user)) -> User:
        if user.role != role:
            raise HTTPException(403, "No tienes permiso para esta acción")
        return user

    return check


require_admin = require_role(ADMIN)
require_owner = require_role(OWNER)
