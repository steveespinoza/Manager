"""Tablas iniciales: users, buildings y units"""

import sqlalchemy as sa
from alembic import op

revision = "0001"
down_revision = None
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.create_table(
        "users",
        sa.Column("id", sa.Integer, primary_key=True),
        sa.Column("full_name", sa.String(150), nullable=False),
        sa.Column("email", sa.String(254), nullable=False, unique=True),
        sa.Column("password_hash", sa.String(100), nullable=False),
        sa.Column("phone", sa.String(30), nullable=False),
        sa.Column("role", sa.String(20), nullable=False),
        sa.Column("session_version", sa.Integer, nullable=False),
    )
    op.create_table(
        "buildings",
        sa.Column("id", sa.Integer, primary_key=True),
        sa.Column("name", sa.String(150), nullable=False),
        sa.Column("address", sa.String(250), nullable=False),
        sa.Column("num_units", sa.Integer, nullable=False),
        sa.Column("bank", sa.String(100), nullable=False),
        sa.Column("account_number", sa.String(40), nullable=False),
        sa.Column("cci", sa.String(40), nullable=False),
        sa.Column("account_holder", sa.String(150), nullable=False),
        sa.Column("contact_email", sa.String(254), nullable=False),
    )
    op.create_table(
        "units",
        sa.Column("id", sa.Integer, primary_key=True),
        sa.Column("building_id", sa.Integer, sa.ForeignKey("buildings.id"), nullable=False),
        sa.Column("owner_id", sa.Integer, sa.ForeignKey("users.id"), nullable=False),
        sa.Column("number", sa.String(50), nullable=False),
    )
    op.create_index("ix_units_building_id", "units", ["building_id"])
    op.create_index("ix_units_owner_id", "units", ["owner_id"])
    op.create_index("uq_unit_number", "units", ["building_id", sa.text("lower(number)")], unique=True)


def downgrade() -> None:
    op.drop_table("units")
    op.drop_table("buildings")
    op.drop_table("users")
