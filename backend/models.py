from typing import Optional
from pydantic import BaseModel, Field


class DispositivoBase(BaseModel):
    equipo: str = Field(..., min_length=2, max_length=120)
    especificaciones: str = Field(..., min_length=2, max_length=400)
    precio: float = Field(..., gt=0)
    en_vitrina: bool = True


class DispositivoCreate(DispositivoBase):
    pass


class DispositivoUpdateEstado(BaseModel):
    en_vitrina: bool


class DispositivoResponse(DispositivoBase):
    id: str


def serializar_dispositivo(doc: dict) -> dict:
    return {
        "id": str(doc["_id"]),
        "equipo": doc.get("equipo", ""),
        "especificaciones": doc.get("especificaciones", ""),
        "precio": doc.get("precio", 0),
        "en_vitrina": bool(doc.get("en_vitrina", True)),
    }