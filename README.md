# Sistema de turnos y reservas

Backend en Node.js (ESM) para un sistema de turnos y reservas. En esta etapa (Pre-entrega 2) expone una API REST con Express para gestionar el recurso `services`. Las rutas usan la clase `ServiceManager`, que guarda los servicios en un archivo JSON. Por ahora no hay base de datos ni vistas.

## Requisitos

- Node.js 20 o superior

## Instalación

```bash
git clone https://github.com/AGCondori95/sistema-reservas.git
cd sistema-reservas
npm install
cp .env.example .env
```

Después completa los valores en `.env` (ver [Variables de entorno](#variables-de-entorno)).

## Ejecución

```bash
npm start
```

o bien:

```bash
node src/server.js
```

El servidor escucha en el `PORT` del `.env`:

```
Servidor escuchando en http://localhost:8080 (development)
```

## Variables de entorno

| Variable   | Descripción          | Ejemplo       |
| ---------- | -------------------- | ------------- |
| `PORT`     | Puerto del servidor  | `8080`        |
| `NODE_ENV` | Entorno de ejecución | `development` |

`src/config/env.config.js` las valida al iniciar. Si falta alguna, la app termina con un mensaje que nombra la variable faltante:

```
Error de configuración: faltan variables de entorno requeridas: PORT. Revisa tu archivo .env (usa .env.example como guía).
```

## Estructura

```
src/
  config/env.config.js         # carga y valida las variables de entorno
  managers/ServiceManager.js   # CRUD de servicios sobre el JSON
  routes/services.router.js    # endpoints de /api/services
  data/services.json           # persistencia de los servicios
  app.js                       # app de Express: middlewares y routers
  server.js                    # levanta la app en el PORT del .env
```

## Recurso `services`

Cada servicio tiene esta forma:

```js
{
  id: 1,                      // number, generado internamente
  name: "Corte de cabello",   // string
  description: "Corte clásico para dama o caballero", // string
  duration: 30,               // number, en minutos
  price: 3500,                // number
  category: "Peluquería",     // string
  available: true             // boolean
}
```

- El `id` se genera internamente (el mayor existente + 1). Si el body trae un `id`, se ignora.
- `name`, `description`, `duration`, `price`, `category` y `available` son obligatorios al crear. Se valida que estén presentes, así que `price: 0` y `available: false` son válidos.

## Endpoints

| Método | Ruta                 | Éxito | Errores                                                       |
| ------ | -------------------- | ----- | ------------------------------------------------------------- |
| GET    | `/api/services`      | 200   |                                                               |
| GET    | `/api/services/:sid` | 200   | 404 si no existe                                              |
| POST   | `/api/services`      | 201   | 400 si faltan campos                                          |
| PUT    | `/api/services/:sid` | 200   | 400 si el body no trae campos actualizables, 404 si no existe |
| DELETE | `/api/services/:sid` | 200   | 404 si no existe                                              |

Los errores responden con la forma `{ "error": "mensaje" }`.

### `GET /api/services`

Devuelve todos los servicios. Acepta filtros por query, combinables:

- `category`: compara sin distinguir mayúsculas (`estética` coincide con `Estética`).
- `available`: `true` o `false`.

```bash
curl localhost:8080/api/services
curl "localhost:8080/api/services?available=true"
curl -G localhost:8080/api/services --data-urlencode "category=estética"
```

Respuesta `200`:

```json
[
  {
    "id": 2,
    "name": "Manicura completa",
    "description": "Limado, esmaltado y cuidado de cutículas",
    "duration": 45,
    "price": 4000,
    "category": "Estética",
    "available": true
  }
]
```

Si ningún servicio coincide, responde `200` con `[]`.

### `GET /api/services/:sid`

```bash
curl localhost:8080/api/services/1
```

Respuesta `200`:

```json
{
  "id": 1,
  "name": "Corte de cabello",
  "description": "Corte clásico para dama o caballero",
  "duration": 30,
  "price": 3500,
  "category": "Peluquería",
  "available": true
}
```

Respuesta `404` (por ejemplo, `/api/services/99`):

```json
{ "error": "Servicio no encontrado" }
```

### `POST /api/services`

```bash
curl -X POST localhost:8080/api/services \
  -H "Content-Type: application/json" \
  -d '{"name":"Consulta inicial","description":"Primera consulta","duration":20,"price":0,"category":"General","available":false}'
```

Respuesta `201`:

```json
{
  "id": 4,
  "name": "Consulta inicial",
  "description": "Primera consulta",
  "duration": 20,
  "price": 0,
  "category": "General",
  "available": false
}
```

Respuesta `400` (body `{"name":"Incompleto"}`):

```json
{
  "error": "Faltan campos obligatorios: description, duration, price, category, available"
}
```

### `PUT /api/services/:sid`

Actualiza solo los campos enviados. El `id` no se puede modificar.

```bash
curl -X PUT localhost:8080/api/services/4 \
  -H "Content-Type: application/json" \
  -d '{"id":500,"price":1500,"available":true}'
```

Respuesta `200` (el `id` sigue siendo `4`):

```json
{
  "id": 4,
  "name": "Consulta inicial",
  "description": "Primera consulta",
  "duration": 20,
  "price": 1500,
  "category": "General",
  "available": true
}
```

Respuesta `400` (body vacío, ausente o solo con `id` o campos desconocidos):

```json
{ "error": "El body no tiene campos para actualizar" }
```

Respuesta `404`:

```json
{ "error": "Servicio no encontrado" }
```

### `DELETE /api/services/:sid`

```bash
curl -X DELETE localhost:8080/api/services/4
```

Respuesta `200` con el servicio eliminado:

```json
{
  "id": 4,
  "name": "Consulta inicial",
  "description": "Primera consulta",
  "duration": 20,
  "price": 1500,
  "category": "General",
  "available": true
}
```

Respuesta `404`:

```json
{ "error": "Servicio no encontrado" }
```
