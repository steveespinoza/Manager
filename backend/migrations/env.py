from alembic import context

from app import models  # noqa: F401  (registra las tablas en Base.metadata)
from app.database import Base, get_engine

if context.is_offline_mode():
    raise SystemExit("Las migraciones necesitan conexión a la base de datos")

with get_engine().connect() as connection:
    context.configure(connection=connection, target_metadata=Base.metadata)
    with context.begin_transaction():
        context.run_migrations()
