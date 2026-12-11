

Catálogo web de equipos tecnológicos y panel de gestión. El catálogo público permite consultar disponibilidad y servicios de un aliado; el modo de gestión permite administrar equipos, registrar operaciones y consultar indicadores.

- Frontend: HTML, CSS y JavaScript estáticos en `frontend/`, desplegables en Vercel.
- Backend:API REST con FastAPI, Pydantic y Motor en `backend/`.
- Base de datos: MongoDB Atlas mediante `MONGODB_URL`. Se usan las colecciones `equipos` y `ventas_equipos`.
- Integración externa: catálogo de la boutique Estilo Urbano, consultado por `fetch()` desde el frontend.


URL PROPIO:  https://bytestore-tau.vercel.app/
URL BACKEND PROPIO: https://bytestore-k82g.onrender.com/docs
Se requiere Python 3.10 o posterior y una URI de MongoDB Atlas.
URL FRONT ALIADOS (VERCEL):  https://trabajoarticulomoda.vercel.app/
URL BACK END ALIADOS (RENDER): https://trabajo-articulo-moda.onrender.com
URL GITHUB NOSOTROS: https://github.com/ElOmar2702/tanisfernanda-proyecto_fullstack_pareja_10


- `GET /equipos`, `POST /equipos`, `PUT /equipos/{id}`, `DELETE /equipos/{id}`
- `GET /ventas_equipos`, `POST /ventas_equipos`
- `GET /estadisticas`

Los registros de equipos requieren nombres y especificaciones de al menos dos caracteres, precio positivo y `imagen_url` con una dirección pública HTTPS. FastAPI devuelve errores de validación HTTP 422 para datos inválidos.

ya me ves omar ?
