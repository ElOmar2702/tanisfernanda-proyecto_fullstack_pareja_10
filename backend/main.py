from typing import Optional

from bson import ObjectId
from bson.errors import InvalidId
from database import equipos_collection
from fastapi import FastAPI, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware
from models import (
    DispositivoCreate,
    DispositivoResponse,
    DispositivoUpdateEstado,
    serializar_dispositivo,
)

app = FastAPI(title="ByteStore API - Equipos", version="1.0.0")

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
    except InvalidId:
        raise HTTPException(status_code=400, detail="ID de equipo no válido")


@app.get("/equipos", response_model=list[DispositivoResponse])
async def listar_equipos(en_vitrina: Optional[bool] = Query(default=None)):
    filtro = {} if en_vitrina is None else {"en_vitrina": en_vitrina}
    cursor = equipos_collection.find(filtro)
    equipos = [serializar_dispositivo(doc) async for doc in cursor]
    return equipos


@app.post("/equipos", response_model=DispositivoResponse, status_code=201)
async def crear_equipo(payload: DispositivoCreate):
    nuevo_doc = payload.model_dump()
    resultado = await equipos_collection.insert_one(nuevo_doc)
    creado = await equipos_collection.find_one({"_id": resultado.inserted_id})
    return serializar_dispositivo(creado)


@app.put("/equipos/{id}/estado", response_model=DispositivoResponse)
async def cambiar_estado_equipo(id: str, payload: DispositivoUpdateEstado):
    oid = validar_object_id(id)
    actualizado = await equipos_collection.find_one_and_update(
        {"_id": oid},
        {"$set": {"en_vitrina": payload.en_vitrina}},
        return_document=True,
    )
    if not actualizado:
        raise HTTPException(status_code=404, detail="Equipo no encontrado")
    return serializar_dispositivo(actualizado)


@app.delete("/equipos/{id}")
async def eliminar_equipo(id: str):
    oid = validar_object_id(id)
    resultado = await equipos_collection.delete_one({"_id": oid})
    if resultado.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Equipo no encontrado")
    return {"mensaje": "Equipo eliminado correctamente", "id": id}