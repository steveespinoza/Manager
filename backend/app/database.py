from functools import lru_cache

from sqlalchemy import create_engine
from sqlalchemy.orm import DeclarativeBase, Session

from .config import get_settings


class Base(DeclarativeBase):
    pass


@lru_cache
def get_engine():
    url = get_settings().database_url
    # Neon entrega "postgresql://"; SQLAlchemy necesita indicar el driver psycopg 3.
    if url.startswith("postgresql://"):
        url = url.replace("postgresql://", "postgresql+psycopg://", 1)
    # pool_pre_ping: Neon suspende la base si está inactiva y corta las conexiones.
    return create_engine(url, pool_pre_ping=True)


def get_db():
    with Session(get_engine()) as db:
        yield db
