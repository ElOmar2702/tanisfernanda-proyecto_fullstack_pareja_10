from typing import Optional
from pydantic import BaseModel, Field

FALLBACK_IMAGEN_URL = "https://via.placeholder.com/300x180?text=Sin+Imagen"


class DispositivoBase(BaseModel):
    equipo: str = Field(..., min_length=2, max_length=120)
    especificaciones: str = Field(..., min_length=2, max_length=400)
    precio: float = Field(..., gt=0)
    en_vitrina: bool = True
    imagen_url: str = Field(..., min_length=1, max_length=500)


class Dispositivo(DispositivoBase):
    pass


class DispositivoCreate(DispositivoBase):
    pass


class DispositivoUpdateEstado(BaseModel):
    en_vitrina: bool


class DispositivoResponse(BaseModel):
    id: str
    equipo: str = Field(..., min_length=2, max_length=120)
    especificaciones: str = Field(..., min_length=2, max_length=400)
    precio: float = Field(..., gt=0)
    en_vitrina: bool = True
    imagen_url: str = Field(..., max_length=500)


def serializar_dispositivo(doc: dict) -> dict:
    url_raw = str(doc.get("imagen_url") or "").strip()
    return {
        "id": str(doc["_id"]),
        "equipo": doc.get("equipo", ""),
        "especificaciones": doc.get("especificaciones", ""),
        "precio": doc.get("precio", 0),
        "en_vitrina": bool(doc.get("en_vitrina", True)),
        "imagen_url": url_raw if url_raw else FALLBACK_IMAGEN_URL,
    }