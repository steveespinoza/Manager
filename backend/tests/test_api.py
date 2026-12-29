import os
from pathlib import Path

import pytest
from alembic import command
from alembic.config import Config
from fastapi.testclient import TestClient
from sqlalchemy import select, update
from sqlalchemy.orm import Session

# Por defecto usa SQLite. Para probar contra PostgreSQL, define TEST_DATABASE_URL
# apuntando a una base VACÍA y desechable (las pruebas borran sus tablas).
os.environ["DATABASE_URL"] = os.environ.get("TEST_DATABASE_URL", "sqlite:///./test.db")
os.environ["SECRET_KEY"] = "clave-solo-para-pruebas-0123456789abcdef"
os.environ["ADMIN_EMAIL"] = "admin@example.com"
os.environ["ADMIN_PASSWORD"] = "admin-prueba-123"

from app.database import get_engine  # noqa: E402
from app.main import app  # noqa: E402
from app.models import User  # noqa: E402

ALEMBIC = Config(Path(__file__).resolve().parent.parent / "alembic.ini")

BUILDING = {
    "name": "Condominio Las Palmas",
    "address": "Av. Principal 123",
    "num_units": 2,
    "bank": "BCP",
    "account_number": "191-000",
    "cci": "002-191-000",
    "account_holder": "Junta Las Palmas",
    "contact_email": "admin@example.com",
}
OWNER = {
    "number": "101",
    "owner_email": "Ana@example.com",
    "owner_name": "Ana Pérez",
    "owner_password": "propietario-123",
    "owner_phone": "999888777",
}


@pytest.fixture
def client():
    command.downgrade(ALEMBIC, "base")
    command.upgrade(ALEMBIC, "head")
    with TestClient(app) as test_client:
        yield test_client
    command.downgrade(ALEMBIC, "base")


def login(client, email, password):
    return client.post("/api/auth/login", json={"email": email, "password": password})


def as_admin(client):
    assert login(client, "admin@example.com", "admin-prueba-123").status_code == 200


def new_building(client, **changes):
    response = client.post("/api/buildings", json={**BUILDING, **changes})
    assert response.status_code == 201, response.text
    return response.json()["id"]


def test_requires_session_and_right_password(client):
    assert client.get("/api/buildings").status_code == 401
    assert login(client, "admin@example.com", "mala").status_code == 401


def test_building_fields_are_required_and_limited(client):
    as_admin(client)
    for changes in ({"num_units": 31}, {"num_units": 0}, {"address": "   "}, {"contact_email": "x"}):
        assert client.post("/api/buildings", json={**BUILDING, **changes}).status_code == 422


def test_unit_rules(client):
    as_admin(client)
    url = f"/api/buildings/{new_building(client)}/units"
    assert client.post(url, json={**OWNER, "owner_phone": None}).status_code == 422
    assert client.post(url, json=OWNER).status_code == 201
    assert client.post(url, json=OWNER).status_code == 409  # número repetido
    assert client.post(url, json={"number": "102", "owner_email": "admin@example.com"}).status_code == 409
    # Propietario existente: basta el correo
    assert client.post(url, json={"number": "102", "owner_email": "ana@example.com"}).status_code == 201
    assert client.post(url, json={**OWNER, "number": "103"}).status_code == 409  # máximo alcanzado


def test_owner_sees_only_own_units_across_buildings(client):
    as_admin(client)
    first = new_building(client)
    second = new_building(client, name="Torre Sol")
    client.post(f"/api/buildings/{first}/units", json=OWNER)
    client.post(f"/api/buildings/{first}/units", json={**OWNER, "number": "102", "owner_email": "luis@example.com"})
    client.post(f"/api/buildings/{second}/units", json={"number": "201", "owner_email": "ana@example.com"})

    assert login(client, "ana@example.com", "propietario-123").status_code == 200
    data = client.get("/api/my/buildings").json()
    assert [(b["name"], [u["number"] for u in b["units"]]) for b in data] == [
        ("Condominio Las Palmas", ["101"]),
        ("Torre Sol", ["201"]),
    ]
    assert client.get("/api/buildings").status_code == 403
    assert client.post("/api/buildings", json=BUILDING).status_code == 403

    assert client.post("/api/auth/logout").status_code == 204
    assert client.get("/api/my/buildings").status_code == 401


def test_new_session_version_closes_only_that_users_sessions(client):
    """DT-2"""
    as_admin(client)
    url = f"/api/buildings/{new_building(client)}/units"
    client.post(url, json=OWNER)
    client.post(url, json={**OWNER, "number": "102", "owner_email": "luis@example.com"})
    sessions = {}
    for email in ("ana@example.com", "luis@example.com"):
        assert login(client, email, "propietario-123").status_code == 200
        sessions[email] = client.cookies["session"]

    def status(email):
        client.cookies.clear()
        client.cookies.set("session", sessions[email])
        return client.get("/api/my/buildings").status_code

    assert status("ana@example.com") == 200

    with Session(get_engine()) as db:
        db.execute(
            update(User)
            .where(User.email == "ana@example.com")
            .values(session_version=User.session_version + 1)
        )
        db.commit()

    assert status("ana@example.com") == 401
    assert status("luis@example.com") == 200

    client.cookies.clear()
    assert login(client, "ana@example.com", "propietario-123").status_code == 200
    assert client.get("/api/my/buildings").status_code == 200


def owner_id(client, building_id, email="ana@example.com"):
    units = client.get(f"/api/buildings/{building_id}").json()["units"]
    return next(u["owner"]["id"] for u in units if u["owner"]["email"] == email)


def test_admin_sets_new_owner_password(client):
    """CA-6.1, DT-2"""
    as_admin(client)
    building = new_building(client)
    client.post(f"/api/buildings/{building}/units", json=OWNER)
    url = f"/api/owners/{owner_id(client, building)}/password"

    login(client, "ana@example.com", "propietario-123")
    old_session = client.cookies["session"]

    as_admin(client)
    assert client.put(url, json={"password": "nueva-clave-456"}).status_code == 204
    assert client.get("/api/buildings").status_code == 200  # la sesión del admin sigue abierta

    client.cookies.clear()
    client.cookies.set("session", old_session)
    assert client.get("/api/my/buildings").status_code == 401

    client.cookies.clear()
    assert login(client, "ana@example.com", "propietario-123").status_code == 401
    assert login(client, "ana@example.com", "nueva-clave-456").status_code == 200


def test_invalid_new_password_keeps_the_previous_one(client):
    """CA-6.2"""
    as_admin(client)
    building = new_building(client)
    client.post(f"/api/buildings/{building}/units", json=OWNER)
    url = f"/api/owners/{owner_id(client, building)}/password"

    for body in ({"password": "1234567"}, {"password": "x" * 73}, {}):
        assert client.put(url, json=body).status_code == 422
    assert login(client, "ana@example.com", "propietario-123").status_code == 200

    as_admin(client)
    assert client.put(url, json={"password": "12345678"}).status_code == 204


def test_only_admin_sets_passwords_and_only_for_owners(client):
    """CA-6.3"""
    as_admin(client)
    building = new_building(client)
    client.post(f"/api/buildings/{building}/units", json=OWNER)
    url = f"/api/owners/{owner_id(client, building)}/password"
    body = {"password": "nueva-clave-456"}

    with Session(get_engine()) as db:
        admin_id = db.scalar(select(User.id).where(User.email == "admin@example.com"))
    assert client.put(f"/api/owners/{admin_id}/password", json=body).status_code == 404
    assert client.put("/api/owners/9999/password", json=body).status_code == 404
    as_admin(client)  # la contraseña del admin no cambió

    login(client, "ana@example.com", "propietario-123")
    assert client.put(url, json=body).status_code == 403
    client.cookies.clear()
    assert client.put(url, json=body).status_code == 401
    assert login(client, "ana@example.com", "propietario-123").status_code == 200
