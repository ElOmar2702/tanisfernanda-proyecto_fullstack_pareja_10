import os

from dotenv import load_dotenv
from motor.motor_asyncio import AsyncIOMotorClient

load_dotenv()

MONGODB_URL = os.getenv("MONGODB_URL")
if not MONGODB_URL:
    raise RuntimeError("La variable de entorno MONGODB_URL es obligatoria")

DATABASE_NAME = os.getenv("DATABASE_NAME", "bytestore")

client = AsyncIOMotorClient(MONGODB_URL)
db = client[DATABASE_NAME]
equipos_collection = db["equipos"]
ventas_equipos_collection = db["ventas_equipos"]
