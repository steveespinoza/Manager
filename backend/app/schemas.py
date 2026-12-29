from typing import Annotated

from pydantic import BaseModel, ConfigDict, EmailStr, Field, StringConstraints, field_validator


def text(max_length: int):
    return Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=max_length)]


class LoginIn(BaseModel):
    email: EmailStr
    password: str = Field(min_length=1)


class UserOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    full_name: str
    email: str
    role: str


class BuildingIn(BaseModel):
    name: text(150)
    address: text(250)
    num_units: int = Field(ge=1, le=30)
    bank: text(100)
    account_number: text(40)
    cci: text(40)
    account_holder: text(150)
    contact_email: EmailStr


class BuildingOut(BuildingIn):
    model_config = ConfigDict(from_attributes=True)

    id: int
    units_created: int


class OwnerOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    full_name: str
    email: str
    phone: str


class UnitIn(BaseModel):
    number: text(50)
    owner_email: EmailStr
    # Obligatorios solo para un propietario nuevo; si el correo ya existe se ignoran.
    owner_name: text(150) | None = None
    owner_password: str | None = Field(default=None, min_length=8)
    owner_phone: text(30) | None = None

    @field_validator("owner_password")
    @classmethod
    def bcrypt_limit(cls, value):
        if value and len(value.encode()) > 72:
            raise ValueError("La contraseña es demasiado larga (máximo 72 bytes)")
        return value


class UnitOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    number: str
    owner: OwnerOut


class BuildingDetail(BuildingOut):
    units: list[UnitOut]


class OwnerUnit(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    number: str


class OwnerBuilding(BaseModel):
    name: str
    address: str
    bank: str
    account_number: str
    cci: str
    account_holder: str
    contact_email: str
    units: list[OwnerUnit]
