from datetime import datetime
from urllib.parse import urlsplit

from pydantic import BaseModel, Field, field_validator, model_validator

FALLBACK_IMAGEN_URL = "https://via.placeholder.com/300x180?text=Sin+Imagen"


def validar_imagen_publica(url: str) -> str:
    url = url.strip()
    parsed = urlsplit(url)
    if (
        parsed.scheme != "https"
        or not parsed.hostname
        or any(character.isspace() for character in parsed.hostname)
        or parsed.username
        or parsed.password
    ):
        raise ValueError("imagen_url debe ser un enlace público HTTPS válido")
    return url


class DispositivoBase(BaseModel):
    equipo: str = Field(..., min_length=2, max_length=120)
    especificaciones: str = Field(..., min_length=2, max_length=400)
    precio: float = Field(..., gt=0)
    en_vitrina: bool = True
    imagen_url: str = Field(..., min_length=1, max_length=500)

    @field_validator("imagen_url")
    @classmethod
    def validar_url_imagen(cls, value: str) -> str:
        return validar_imagen_publica(value)


class DispositivoCreate(DispositivoBase):
    pass


class DispositivoUpdate(BaseModel):
    equipo: str | None = Field(default=None, min_length=2, max_length=120)
    especificaciones: str | None = Field(default=None, min_length=2, max_length=400)
    precio: float | None = Field(default=None, gt=0)
    en_vitrina: bool | None = None
    imagen_url: str | None = Field(default=None, min_length=1, max_length=500)

    @field_validator("imagen_url")
    @classmethod
    def validar_url_imagen(cls, value: str | None) -> str | None:
        return validar_imagen_publica(value) if value is not None else value

    @model_validator(mode="after")
    def validar_cambios(self):
        if not self.model_fields_set:
            raise ValueError("Debe enviar al menos un campo para actualizar")
        if any(getattr(self, field) is None for field in self.model_fields_set):
            raise ValueError("Los campos enviados no pueden ser nulos")
        return self


class DispositivoResponse(BaseModel):
    id: str
    equipo: str = Field(..., min_length=2, max_length=120)
    especificaciones: str = Field(..., min_length=2, max_length=400)
    precio: float = Field(..., gt=0)
    en_vitrina: bool = True
    imagen_url: str = Field(..., min_length=1, max_length=500)

    @field_validator("imagen_url")
    @classmethod
    def validar_url_imagen(cls, value: str) -> str:
        return validar_imagen_publica(value)


class VentaEquipoCreate(BaseModel):
    dispositivo_id: str = Field(..., min_length=24, max_length=24)
    comprador: str = Field(..., min_length=2, max_length=120)
    garantia_meses: int = Field(..., gt=0)

    @field_validator("dispositivo_id", "comprador", mode="before")
    @classmethod
    def limpiar_texto(cls, value):
        return value.strip() if isinstance(value, str) else value


class VentaEquipoResponse(BaseModel):
    id: str
    dispositivo_id: str
    comprador: str = Field(..., min_length=2, max_length=120)
    garantia_meses: int = Field(..., gt=0)
    fecha: datetime


def serializar_dispositivo(doc: dict) -> dict:
    url = str(doc.get("imagen_url") or FALLBACK_IMAGEN_URL).strip()
    return {
        "id": str(doc["_id"]),
        "equipo": doc.get("equipo", ""),
        "especificaciones": doc.get("especificaciones", ""),
        "precio": doc.get("precio", 0),
        "en_vitrina": bool(doc.get("en_vitrina", True)),
        "imagen_url": url,
    }


def serializar_venta(doc: dict) -> dict:
    return {
        "id": str(doc["_id"]),
        "dispositivo_id": str(doc["dispositivo_id"]),
        "comprador": doc["comprador"],
        "garantia_meses": doc["garantia_meses"],
        "fecha": doc["fecha"],
    }