from datetime import date
from decimal import Decimal

from sqlalchemy import ForeignKey, Index, Numeric, String, UniqueConstraint, func
from sqlalchemy.orm import Mapped, mapped_column, relationship

from .database import Base

ADMIN = "admin"
OWNER = "propietario"


class User(Base):
    __tablename__ = "users"

    id: Mapped[int] = mapped_column(primary_key=True)
    full_name: Mapped[str] = mapped_column(String(150))
    email: Mapped[str] = mapped_column(String(254), unique=True)
    password_hash: Mapped[str] = mapped_column(String(100))
    phone: Mapped[str] = mapped_column(String(30))
    role: Mapped[str] = mapped_column(String(20))
    # Aumenta al cambiar la contraseña, lo que cierra las sesiones abiertas.
    session_version: Mapped[int] = mapped_column(default=1)


class Building(Base):
    __tablename__ = "buildings"

    id: Mapped[int] = mapped_column(primary_key=True)
    name: Mapped[str] = mapped_column(String(150))
    address: Mapped[str] = mapped_column(String(250))
    num_units: Mapped[int]
    bank: Mapped[str] = mapped_column(String(100))
    account_number: Mapped[str] = mapped_column(String(40))
    cci: Mapped[str] = mapped_column(String(40))
    account_holder: Mapped[str] = mapped_column(String(150))
    contact_email: Mapped[str] = mapped_column(String(254))

    units: Mapped[list["Unit"]] = relationship(back_populates="building", order_by="Unit.id")


class Unit(Base):
    __tablename__ = "units"

    id: Mapped[int] = mapped_column(primary_key=True)
    building_id: Mapped[int] = mapped_column(ForeignKey("buildings.id"), index=True)
    owner_id: Mapped[int] = mapped_column(ForeignKey("users.id"), index=True)
    number: Mapped[str] = mapped_column(String(50))

    building: Mapped[Building] = relationship(back_populates="units")
    owner: Mapped[User] = relationship()


# Un número de unidad no se repite dentro del mismo edificio (sin distinguir mayúsculas).
Index("uq_unit_number", Unit.building_id, func.lower(Unit.number), unique=True)


class Service(Base):
    __tablename__ = "services"

    id: Mapped[int] = mapped_column(primary_key=True)
    building_id: Mapped[int] = mapped_column(ForeignKey("buildings.id"))
    name: Mapped[str] = mapped_column(String(100))


# Un servicio no se repite dentro del mismo edificio (sin distinguir mayúsculas).
Index("uq_service_name", Service.building_id, func.lower(Service.name), unique=True)


class Consumption(Base):
    __tablename__ = "consumptions"
    # Un servicio se cobra una sola vez por mes.
    __table_args__ = (UniqueConstraint("service_id", "year", "month", name="uq_consumption_period"),)

    id: Mapped[int] = mapped_column(primary_key=True)
    service_id: Mapped[int] = mapped_column(ForeignKey("services.id"))
    amount: Mapped[Decimal] = mapped_column(Numeric(10, 2))
    year: Mapped[int]
    month: Mapped[int]
    issue_date: Mapped[date]
    due_date: Mapped[date]

    service: Mapped[Service] = relationship()
