import time
from contextlib import asynccontextmanager
from decimal import ROUND_HALF_UP, Decimal

from fastapi import Depends, FastAPI, HTTPException, Request, Response
from pydantic import EmailStr
from sqlalchemy import func, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session, contains_eager, selectinload

from . import schemas
from .config import get_settings
from .database import get_db, get_engine
from .models import ADMIN, OWNER, Building, Consumption, Service, Unit, User
from .security import (
    COOKIE,
    DUMMY_HASH,
    SESSION_HOURS,
    create_token,
    current_user,
    hash_password,
    require_admin,
    require_owner,
    verify_password,
)


def create_admin(db: Session) -> None:
    settings = get_settings()
    if db.scalar(select(User).where(User.role == ADMIN)):
        return
    if not settings.admin_email or len(settings.admin_password) < 8:
        raise RuntimeError("Define ADMIN_EMAIL y ADMIN_PASSWORD (mínimo 8 caracteres) en .env")
    db.add(
        User(
            full_name="Administrador",
            email=settings.admin_email.strip().lower(),
            password_hash=hash_password(settings.admin_password),
            phone="",
            role=ADMIN,
        )
    )
    db.commit()


@asynccontextmanager
async def lifespan(app: FastAPI):
    with Session(get_engine()) as db:
        create_admin(db)
    yield


app = FastAPI(title="Administración de Edificios", lifespan=lifespan)


# --- Sesión ---


def session_data(user: User, expires_in: int) -> dict:
    return {"full_name": user.full_name, "email": user.email, "role": user.role, "expires_in": expires_in}


@app.post("/api/auth/login", response_model=schemas.SessionOut)
def login(data: schemas.LoginIn, response: Response, db: Session = Depends(get_db)):
    user = db.scalar(select(User).where(User.email == data.email.lower()))
    valid = verify_password(data.password, user.password_hash if user else DUMMY_HASH)
    if user is None or not valid:
        raise HTTPException(401, "Correo o contraseña incorrectos")
    response.set_cookie(
        COOKIE,
        create_token(user),
        max_age=SESSION_HOURS * 3600,
        httponly=True,
        samesite="lax",
        secure=get_settings().cookie_secure,
    )
    return session_data(user, SESSION_HOURS * 3600)


@app.post("/api/auth/logout", status_code=204)
def logout(response: Response):
    response.delete_cookie(COOKIE)


@app.get("/api/auth/me", response_model=schemas.SessionOut)
def me(request: Request, user: User = Depends(current_user)):
    return session_data(user, int(request.state.session_expires - time.time()))


# --- Administrador ---


def building_data(building: Building) -> dict:
    fields = schemas.BuildingIn.model_fields
    return {
        **{name: getattr(building, name) for name in fields},
        "id": building.id,
        "units_created": len(building.units),
    }


@app.get("/api/buildings", response_model=list[schemas.BuildingOut], dependencies=[Depends(require_admin)])
def list_buildings(db: Session = Depends(get_db)):
    query = select(Building).options(selectinload(Building.units)).order_by(Building.name)
    return [building_data(b) for b in db.scalars(query)]


@app.post("/api/buildings", response_model=schemas.BuildingOut, status_code=201, dependencies=[Depends(require_admin)])
def create_building(data: schemas.BuildingIn, db: Session = Depends(get_db)):
    building = Building(**data.model_dump())
    db.add(building)
    db.commit()
    return building_data(building)


@app.get("/api/buildings/{building_id}", response_model=schemas.BuildingDetail, dependencies=[Depends(require_admin)])
def get_building(building_id: int, db: Session = Depends(get_db)):
    building = db.get(Building, building_id)
    if building is None:
        raise HTTPException(404, "Edificio no encontrado")
    return {**building_data(building), "units": building.units}


@app.get("/api/owners/lookup", response_model=schemas.OwnerOut | None, dependencies=[Depends(require_admin)])
def lookup_owner(email: EmailStr, db: Session = Depends(get_db)):
    return db.scalar(select(User).where(User.email == email.lower(), User.role == OWNER))


@app.put("/api/owners/{owner_id}/password", status_code=204, dependencies=[Depends(require_admin)])
def set_owner_password(owner_id: int, data: schemas.PasswordIn, db: Session = Depends(get_db)):
    owner = db.get(User, owner_id)
    if owner is None or owner.role != OWNER:
        raise HTTPException(404, "Propietario no encontrado")
    owner.password_hash = hash_password(data.password)
    owner.session_version = User.session_version + 1  # cierra sus sesiones abiertas
    db.commit()


@app.post(
    "/api/buildings/{building_id}/units",
    response_model=schemas.UnitOut,
    status_code=201,
    dependencies=[Depends(require_admin)],
)
def create_unit(building_id: int, data: schemas.UnitIn, db: Session = Depends(get_db)):
    # Bloquea el edificio para que dos altas simultáneas no superen el máximo.
    building = db.get(Building, building_id, with_for_update=True)
    if building is None:
        raise HTTPException(404, "Edificio no encontrado")

    created = db.scalar(select(func.count()).select_from(Unit).where(Unit.building_id == building_id))
    if created >= building.num_units:
        raise HTTPException(409, f"El edificio ya tiene sus {building.num_units} departamentos registrados")

    repeated = db.scalar(
        select(Unit.id).where(
            Unit.building_id == building_id, func.lower(Unit.number) == func.lower(data.number)
        )
    )
    if repeated:
        raise HTTPException(409, f"La unidad «{data.number}» ya existe en este edificio")

    email = data.owner_email.lower()
    owner = db.scalar(select(User).where(User.email == email))
    if owner is None:
        if not (data.owner_name and data.owner_password and data.owner_phone):
            raise HTTPException(422, "Completa nombre, contraseña y celular del propietario")
        owner = User(
            full_name=data.owner_name,
            email=email,
            password_hash=hash_password(data.owner_password),
            phone=data.owner_phone,
            role=OWNER,
        )
    elif owner.role != OWNER:
        raise HTTPException(409, "Ese correo pertenece al administrador")

    unit = Unit(building_id=building_id, number=data.number, owner=owner)
    db.add(unit)
    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        raise HTTPException(409, "La unidad o el correo ya fueron registrados. Vuelve a intentarlo")
    return unit


@app.get(
    "/api/buildings/{building_id}/services",
    response_model=list[schemas.ServiceOut],
    dependencies=[Depends(require_admin)],
)
def list_services(building_id: int, db: Session = Depends(get_db)):
    if db.get(Building, building_id) is None:
        raise HTTPException(404, "Edificio no encontrado")
    return db.scalars(select(Service).where(Service.building_id == building_id).order_by(func.lower(Service.name))).all()


@app.post(
    "/api/buildings/{building_id}/services",
    response_model=schemas.ServiceOut,
    status_code=201,
    dependencies=[Depends(require_admin)],
)
def create_service(building_id: int, data: schemas.ServiceIn, db: Session = Depends(get_db)):
    if db.get(Building, building_id) is None:
        raise HTTPException(404, "Edificio no encontrado")
    service = Service(building_id=building_id, name=data.name)
    db.add(service)
    try:
        db.commit()
    except IntegrityError:  # uq_service_name
        db.rollback()
        raise HTTPException(409, f"El servicio «{data.name}» ya existe en este edificio")
    return service


def consumption_data(consumption: Consumption, building: Building) -> dict:
    # Se divide entre todos los departamentos del edificio, aunque falte registrar alguno (D-6).
    per_unit = (consumption.amount / building.num_units).quantize(Decimal("0.01"), ROUND_HALF_UP)
    return {
        "id": consumption.id,
        "service_name": consumption.service.name,
        "amount": consumption.amount,
        "amount_per_unit": per_unit,
        "month": consumption.month,
        "year": consumption.year,
        "issue_date": consumption.issue_date,
        "due_date": consumption.due_date,
    }


@app.get(
    "/api/buildings/{building_id}/consumptions",
    response_model=list[schemas.ConsumptionOut],
    dependencies=[Depends(require_admin)],
)
def list_consumptions(building_id: int, db: Session = Depends(get_db)):
    building = db.get(Building, building_id)
    if building is None:
        raise HTTPException(404, "Edificio no encontrado")
    query = (
        select(Consumption)
        .join(Consumption.service)
        .options(contains_eager(Consumption.service))
        .where(Service.building_id == building_id)
        .order_by(Consumption.year.desc(), Consumption.month.desc(), func.lower(Service.name))
    )
    return [consumption_data(c, building) for c in db.scalars(query)]


@app.post(
    "/api/buildings/{building_id}/consumptions",
    response_model=schemas.ConsumptionOut,
    status_code=201,
    dependencies=[Depends(require_admin)],
)
def create_consumption(building_id: int, data: schemas.ConsumptionIn, db: Session = Depends(get_db)):
    building = db.get(Building, building_id)
    if building is None:
        raise HTTPException(404, "Edificio no encontrado")
    service = db.get(Service, data.service_id)
    if service is None or service.building_id != building_id:
        raise HTTPException(404, "Servicio no encontrado en este edificio")
    consumption = Consumption(**data.model_dump())
    db.add(consumption)
    try:
        db.commit()
    except IntegrityError:  # uq_consumption_period
        db.rollback()
        raise HTTPException(409, "Ese servicio ya tiene un consumo registrado en ese mes y año")
    return consumption_data(consumption, building)


# --- Propietario ---


@app.get("/api/my/buildings", response_model=list[schemas.OwnerBuilding])
def my_buildings(owner: User = Depends(require_owner), db: Session = Depends(get_db)):
    query = (
        select(Unit)
        .join(Unit.building)
        .where(Unit.owner_id == owner.id)
        .order_by(Building.name, Building.id, Unit.number)
    )
    grouped: dict[int, dict] = {}
    for unit in db.scalars(query):
        b = unit.building
        entry = grouped.setdefault(
            b.id,
            {
                "name": b.name,
                "address": b.address,
                "bank": b.bank,
                "account_number": b.account_number,
                "cci": b.cci,
                "account_holder": b.account_holder,
                "contact_email": b.contact_email,
                "units": [],
            },
        )
        entry["units"].append(unit)
    return list(grouped.values())
