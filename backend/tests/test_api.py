import os
import time
from pathlib import Path

import jwt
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
    """CA-1.2, CA-1.3"""
    assert client.get("/api/buildings").status_code == 401
    assert login(client, "admin@example.com", "mala").status_code == 401


def test_building_fields_are_required_and_limited(client):
    """CA-2.2, CA-2.3"""
    as_admin(client)
    for changes in ({"num_units": 31}, {"num_units": 0}, {"address": "   "}, {"contact_email": "x"}):
        assert client.post("/api/buildings", json={**BUILDING, **changes}).status_code == 422


def test_unit_rules(client):
    """CA-4.1, CA-4.3, CA-4.4, CA-4.5"""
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
    """CA-1.4, CA-5.1, CA-5.3"""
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


def test_login_returns_the_role_and_hides_which_field_failed(client):
    """CA-1.1, CA-1.2"""
    as_admin(client)
    client.post(f"/api/buildings/{new_building(client)}/units", json=OWNER)

    assert login(client, "admin@example.com", "admin-prueba-123").json()["role"] == "admin"
    assert login(client, "ANA@example.com", "propietario-123").json()["role"] == "propietario"
    assert client.get("/api/auth/me").json()["email"] == "ana@example.com"

    wrong_password = login(client, "ana@example.com", "incorrecta")
    unknown_email = login(client, "nadie@example.com", "propietario-123")
    assert wrong_password.status_code == unknown_email.status_code == 401
    assert wrong_password.json() == unknown_email.json()


def test_failed_login_takes_the_same_time_with_or_without_account(client):
    """CA-1.2"""

    def fastest(email):
        times = []
        for _ in range(3):
            start = time.perf_counter()
            assert login(client, email, "incorrecta").status_code == 401
            times.append(time.perf_counter() - start)
        return min(times)

    # Margen amplio: sin la comprobación del hash, la respuesta es decenas de veces más rápida.
    assert fastest("nadie@example.com") > fastest("admin@example.com") / 2


def test_session_expires_after_eight_hours(client):
    """CA-1.5"""
    as_admin(client)
    secret = os.environ["SECRET_KEY"]
    payload = jwt.decode(client.cookies["session"], secret, ["HS256"])
    assert payload["exp"] - time.time() == pytest.approx(8 * 3600, abs=60)

    def status(expires):
        client.cookies.clear()
        client.cookies.set("session", jwt.encode({**payload, "exp": expires}, secret, "HS256"))
        return client.get("/api/auth/me").status_code

    assert status(int(time.time()) + 60) == 200
    assert status(int(time.time()) - 60) == 401


def test_session_reports_its_remaining_time(client):
    """CA-1.5"""
    response = login(client, "admin@example.com", "admin-prueba-123")
    assert response.json()["expires_in"] == pytest.approx(8 * 3600, abs=60)

    # Al recargar la página cuenta lo que queda, no otras 8 horas.
    secret = os.environ["SECRET_KEY"]
    payload = jwt.decode(client.cookies["session"], secret, ["HS256"])
    client.cookies.clear()
    client.cookies.set("session", jwt.encode({**payload, "exp": int(time.time()) + 600}, secret, "HS256"))
    assert client.get("/api/auth/me").json()["expires_in"] == pytest.approx(600, abs=60)


def test_every_building_field_is_required(client):
    """CA-2.2"""
    as_admin(client)
    for field in BUILDING:
        missing = {k: v for k, v in BUILDING.items() if k != field}
        assert client.post("/api/buildings", json=missing).status_code == 422, field
    assert client.get("/api/buildings").json() == []


def test_building_limits_and_list(client):
    """CA-2.1, CA-2.3, CA-3.1"""
    as_admin(client)
    small = new_building(client, name="Torre Sol", num_units=1)
    new_building(client, name="Edificio Mar", num_units=30)
    client.post(f"/api/buildings/{small}/units", json=OWNER)

    data = client.get("/api/buildings").json()
    assert [(b["name"], b["units_created"], b["num_units"]) for b in data] == [
        ("Edificio Mar", 0, 30),
        ("Torre Sol", 1, 1),
    ]


def test_building_detail_shows_its_data_and_owners(client):
    """CA-3.2, CA-4.1"""
    as_admin(client)
    building = new_building(client)
    client.post(f"/api/buildings/{building}/units", json=OWNER)

    data = client.get(f"/api/buildings/{building}").json()
    assert {k: data[k] for k in BUILDING} == BUILDING
    [unit] = data["units"]
    assert unit["number"] == "101"
    assert unit["owner"] == {
        "id": unit["owner"]["id"],
        "full_name": "Ana Pérez",
        "email": "ana@example.com",
        "phone": "999888777",
    }
    assert client.get("/api/buildings/9999").status_code == 404


def test_existing_owner_keeps_their_data(client):
    """CA-4.2"""
    as_admin(client)
    building = new_building(client)
    url = f"/api/buildings/{building}/units"
    client.post(url, json=OWNER)
    other = {
        "number": "102",
        "owner_email": "ANA@example.com",
        "owner_name": "Otro Nombre",
        "owner_password": "otra-clave-456",
        "owner_phone": "111",
    }
    assert client.post(url, json=other).status_code == 201

    first, second = client.get(f"/api/buildings/{building}").json()["units"]
    assert first["owner"] == second["owner"]
    assert second["owner"]["full_name"] == "Ana Pérez"
    assert second["owner"]["phone"] == "999888777"
    assert login(client, "ana@example.com", "otra-clave-456").status_code == 401
    assert login(client, "ana@example.com", "propietario-123").status_code == 200


def test_unit_number_repeats_only_across_buildings(client):
    """CA-4.3"""
    as_admin(client)
    first = new_building(client)
    second = new_building(client, name="Torre Sol")

    assert client.post(f"/api/buildings/{first}/units", json={**OWNER, "number": "A1"}).status_code == 201
    assert client.post(f"/api/buildings/{first}/units", json={**OWNER, "number": "a1"}).status_code == 409
    assert client.post(f"/api/buildings/{second}/units", json={**OWNER, "number": "A1"}).status_code == 201
    assert client.get(f"/api/buildings/{first}").json()["units_created"] == 1


def test_new_owner_password_has_eight_characters_or_more(client):
    """CA-4.6"""
    as_admin(client)
    building = new_building(client)
    url = f"/api/buildings/{building}/units"

    assert client.post(url, json={**OWNER, "owner_password": "1234567"}).status_code == 422
    assert client.get(f"/api/buildings/{building}").json()["units"] == []
    assert login(client, "ana@example.com", "1234567").status_code == 401

    as_admin(client)
    assert client.post(url, json={**OWNER, "owner_password": "12345678"}).status_code == 201


def test_owner_sees_payment_instructions(client):
    """CA-5.2"""
    as_admin(client)
    client.post(f"/api/buildings/{new_building(client)}/units", json=OWNER)
    login(client, "ana@example.com", "propietario-123")

    [building] = client.get("/api/my/buildings").json()
    expected = {k: v for k, v in BUILDING.items() if k != "num_units"}
    assert {k: building[k] for k in expected} == expected


def test_services_belong_to_one_building(client):
    """CA-9.1, CA-9.2, CA-9.4"""
    as_admin(client)
    first = f"/api/buildings/{new_building(client)}/services"
    second = f"/api/buildings/{new_building(client, name='Torre Sol')}/services"

    created = client.post(first, json={"name": "  Limpieza "})
    assert created.status_code == 201
    assert created.json()["name"] == "Limpieza"
    assert client.post(first, json={"name": "Agua"}).status_code == 201
    assert [s["name"] for s in client.get(first).json()] == ["Agua", "Limpieza"]
    assert client.get(second).json() == []

    # Repetido en el mismo edificio, sin distinguir mayúsculas; en otro sí se permite.
    assert client.post(first, json={"name": "AGUA"}).status_code == 409
    assert len(client.get(first).json()) == 2
    assert client.post(second, json={"name": "Agua"}).status_code == 201


def test_service_name_is_required_and_limited(client):
    """CA-9.3"""
    as_admin(client)
    url = f"/api/buildings/{new_building(client)}/services"
    for data in ({}, {"name": "   "}, {"name": "x" * 101}):
        assert client.post(url, json=data).status_code == 422
    assert client.get(url).json() == []
    assert client.post(url, json={"name": "x" * 100}).status_code == 201
    assert client.get("/api/buildings/999/services").status_code == 404
    assert client.post("/api/buildings/999/services", json={"name": "Agua"}).status_code == 404


def test_services_are_only_for_the_admin(client):
    """CA-9.5"""
    as_admin(client)
    building = new_building(client)
    url = f"/api/buildings/{building}/services"
    assert client.post(f"/api/buildings/{building}/units", json=OWNER).status_code == 201

    client.post("/api/auth/logout")
    assert client.get(url).status_code == 401
    assert client.post(url, json={"name": "Agua"}).status_code == 401

    assert login(client, OWNER["owner_email"], OWNER["owner_password"]).status_code == 200
    assert client.get(url).status_code == 403
    assert client.post(url, json={"name": "Agua"}).status_code == 403


CONSUMPTION = {
    "amount": "1200.50",
    "month": 12,
    "year": 2026,
    "issue_date": "2026-12-01",
    "due_date": "2026-12-31",
}


def new_service(client, building, name="Agua"):
    response = client.post(f"/api/buildings/{building}/services", json={"name": name})
    assert response.status_code == 201, response.text
    return response.json()["id"]


def test_consumption_is_divided_by_every_unit_of_the_building(client):
    """CA-10.2, CA-10.3"""
    as_admin(client)
    building = new_building(client, num_units=30)  # sin departamentos registrados
    url = f"/api/buildings/{building}/consumptions"
    data = {**CONSUMPTION, "service_id": new_service(client, building)}

    created = client.post(url, json=data)
    assert created.status_code == 201, created.text
    assert created.json()["service_name"] == "Agua"
    assert (created.json()["amount"], created.json()["amount_per_unit"]) == ("1200.50", "40.02")
    assert (created.json()["issue_date"], created.json()["due_date"]) == ("2026-12-01", "2026-12-31")

    assert client.post(url, json={**data, "month": 1, "year": 2027}).status_code == 201
    assert [(c["month"], c["year"]) for c in client.get(url).json()] == [(1, 2027), (12, 2026)]
    # Los consumos de un edificio no aparecen en otro.
    other = new_building(client, name="Torre Sol")
    assert client.get(f"/api/buildings/{other}/consumptions").json() == []


def test_consumption_data_is_validated(client):
    """CA-10.4, CA-10.5"""
    as_admin(client)
    building = new_building(client)
    url = f"/api/buildings/{building}/consumptions"
    data = {**CONSUMPTION, "service_id": new_service(client, building)}
    for field in data:
        assert client.post(url, json={k: v for k, v in data.items() if k != field}).status_code == 422
    for changes in (
        {"amount": "0"},
        {"amount": "-5"},
        {"amount": "10.555"},
        {"amount": "100000000"},
        {"month": 0},
        {"month": 13},
        {"year": 2025},
        {"year": 2030},
        {"issue_date": "2026-02-30"},
        {"due_date": "2026-11-30"},  # vence antes de la emisión
    ):
        assert client.post(url, json={**data, **changes}).status_code == 422, changes
    assert client.get(url).json() == []

    limits = {"amount": "0.01", "month": 1, "year": 2029, "due_date": data["issue_date"]}
    assert client.post(url, json={**data, **limits}).status_code == 201


def test_consumption_is_not_repeated_for_a_service_and_period(client):
    """CA-10.6"""
    as_admin(client)
    building = new_building(client)
    url = f"/api/buildings/{building}/consumptions"
    data = {**CONSUMPTION, "service_id": new_service(client, building)}
    assert client.post(url, json=data).status_code == 201
    assert client.post(url, json={**data, "amount": "50"}).status_code == 409
    assert len(client.get(url).json()) == 1
    assert client.post(url, json={**data, "service_id": new_service(client, building, "Luz")}).status_code == 201


def test_consumption_uses_a_service_of_its_building(client):
    """CA-10.1"""
    as_admin(client)
    building = new_building(client)
    other = new_building(client, name="Torre Sol")
    data = {**CONSUMPTION, "service_id": new_service(client, other)}
    assert client.post(f"/api/buildings/{building}/consumptions", json=data).status_code == 404
    assert client.post("/api/buildings/999/consumptions", json=data).status_code == 404
    assert client.get("/api/buildings/999/consumptions").status_code == 404
    assert client.get(f"/api/buildings/{other}/consumptions").json() == []


def test_consumptions_are_only_for_the_admin(client):
    """CA-10.7"""
    as_admin(client)
    building = new_building(client)
    url = f"/api/buildings/{building}/consumptions"
    data = {**CONSUMPTION, "service_id": new_service(client, building)}
    client.post(f"/api/buildings/{building}/units", json=OWNER)

    client.post("/api/auth/logout")
    assert client.get(url).status_code == 401
    assert client.post(url, json=data).status_code == 401
    assert login(client, OWNER["owner_email"], OWNER["owner_password"]).status_code == 200
    assert client.get(url).status_code == 403
    assert client.post(url, json=data).status_code == 403
