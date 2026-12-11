from datetime import datetime, timezone
from typing import Optional

from bson import ObjectId
from bson.errors import InvalidId
from database import equipos_collection, ventas_equipos_collection
from fastapi import FastAPI, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware
from models import (
    DispositivoCreate,
    DispositivoResponse,
    DispositivoUpdate,
    VentaEquipoCreate,
    VentaEquipoResponse,
    serializar_dispositivo,
    serializar_venta,
)
from pymongo import ReturnDocument

app = FastAPI(title="ByteStore API - Equipos", version="2.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
)


def validar_object_id(id_str: str) -> ObjectId:
    try:
        return ObjectId(id_str)
    except (InvalidId, TypeError):
        raise HTTPException(status_code=400, detail="ID de equipo no válido")


@app.get("/equipos", response_model=list[DispositivoResponse])
async def listar_equipos(en_vitrina: Optional[bool] = Query(default=None)):
    filtro = {} if en_vitrina is None else {"en_vitrina": en_vitrina}
    cursor = equipos_collection.find(filtro)
    return [serializar_dispositivo(doc) async for doc in cursor]


@app.post("/equipos", response_model=DispositivoResponse, status_code=201)
async def crear_equipo(payload: DispositivoCreate):
    resultado = await equipos_collection.insert_one(payload.model_dump())
    creado = await equipos_collection.find_one({"_id": resultado.inserted_id})
    return serializar_dispositivo(creado)


@app.put("/equipos/{id}", response_model=DispositivoResponse)
async def actualizar_equipo(id: str, payload: DispositivoUpdate):
    actualizado = await equipos_collection.find_one_and_update(
        {"_id": validar_object_id(id)},
        {"$set": payload.model_dump(exclude_unset=True)},
        return_document=ReturnDocument.AFTER,
    )
    if actualizado is None:
        raise HTTPException(status_code=404, detail="Equipo no encontrado")
    return serializar_dispositivo(actualizado)


@app.delete("/equipos/{id}")
async def eliminar_equipo(id: str):
    resultado = await equipos_collection.delete_one({"_id": validar_object_id(id)})
    if resultado.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Equipo no encontrado")
    return {"mensaje": "Equipo eliminado correctamente", "id": id}


@app.get(
    "/ventas_equipos",
    response_model=list[VentaEquipoResponse],
    summary="Listar movimientos de ventas_equipos",
    description="Retorna todos los movimientos registrados en la colección ventas_equipos ordenados por fecha descendente.",
)
async def listar_ventas_equipos():
    cursor = ventas_equipos_collection.find().sort("fecha", -1)
    return [serializar_venta(doc) async for doc in cursor]


@app.post(
    "/ventas_equipos",
    response_model=VentaEquipoResponse,
    status_code=201,
    summary="Registrar venta en ventas_equipos",
    description="Valida que exista el equipo referenciado en la colección equipos (HTTP 404 si no existe) y registra el movimiento.",
)
async def registrar_venta_equipo(payload: VentaEquipoCreate):
    dispositivo_id = validar_object_id(payload.dispositivo_id)
    dispositivo = await equipos_collection.find_one({"_id": dispositivo_id})
    if dispositivo is None:
        raise HTTPException(status_code=404, detail="Equipo no encontrado")

    venta = payload.model_dump()
    venta["fecha"] = datetime.now(timezone.utc)
    resultado = await ventas_equipos_collection.insert_one(venta)
    creada = await ventas_equipos_collection.find_one({"_id": resultado.inserted_id})
    return serializar_venta(creada)


@app.delete(
    "/ventas_equipos/{id}",
    summary="Eliminar movimiento de ventas_equipos",
    description="Valida el ObjectId y elimina un movimiento registrado en ventas_equipos (HTTP 404 si no existe).",
)
async def eliminar_venta_equipo(id: str):
    resultado = await ventas_equipos_collection.delete_one(
        {"_id": validar_object_id(id)}
    )
    if resultado.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Venta no encontrada")
    return {"mensaje": "Venta eliminada correctamente", "id": id}


@app.get("/estadisticas")
async def obtener_estadisticas():
    total_catalogo = await equipos_collection.count_documents({})
    activos_disponibles = await equipos_collection.count_documents(
        {"en_vitrina": True}
    )
    inactivos_agotados = await equipos_collection.count_documents(
        {"en_vitrina": False}
    )
    total_operaciones = await ventas_equipos_collection.count_documents({})
    return {
        "total_catalogo": total_catalogo,
        "activos_disponibles": activos_disponibles,
        "inactivos_agotados": inactivos_agotados,
        "total_operaciones": total_operaciones,
    }