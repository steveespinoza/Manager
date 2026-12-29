"""Tabla de servicios de cada edificio"""

import sqlalchemy as sa
from alembic import op

revision = "0002"
down_revision = "0001"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.create_table(
        "services",
        sa.Column("id", sa.Integer, primary_key=True),
        sa.Column("building_id", sa.Integer, sa.ForeignKey("buildings.id"), nullable=False),
        sa.Column("name", sa.String(100), nullable=False),
    )
    op.create_index("uq_service_name", "services", ["building_id", sa.text("lower(name)")], unique=True)


def downgrade() -> None:
    op.drop_table("services")
