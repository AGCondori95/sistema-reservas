# Sistema de turnos y reservas

Backend en Node.js (ESM) para un sistema de turnos y reservas. En esta etapa (Pre-entrega 5) la API REST con Express está organizada en capas: routers, controllers, services, repositories y DAO. Expone dos recursos: `services` y `bookings` (reservas). Los DAO guardan los datos en archivos JSON, así que no se pierden al reiniciar el servidor. Por ahora no hay base de datos ni vistas.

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
  config/env.config.js                 # carga y valida las variables de entorno
  routes/services.router.js            # endpoints de /api/services
  routes/bookings.router.js            # endpoints de /api/bookings
  controllers/services.controller.js   # lee la request y responde, para services
  controllers/bookings.controller.js   # lee la request y responde, para bookings
  services/services.service.js         # reglas de negocio de los servicios
  services/bookings.service.js         # reglas de negocio de las reservas
  repositories/services.repository.js  # acceso a los datos de servicios
  repositories/bookings.repository.js  # acceso a los datos de reservas
  dao/services.dao.js                  # lee y escribe services.json
  dao/bookings.dao.js                  # lee y escribe bookings.json
  data/services.json                   # persistencia de los servicios
  data/bookings.json                   # persistencia de las reservas
  app.js                               # app de Express: middlewares, routers y manejo de errores
  server.js                            # levanta la app en el PORT del .env
```

## Arquitectura en capas

Cada request recorre las capas en este orden:

```
router → controller → service → repository → DAO → archivo JSON
```

- **Routers**: solo definen los endpoints y los conectan con su controller.
- **Controllers**: leen `req.params`, `req.query` y `req.body`, convierten `:sid` y `:bid` a número, llaman al service y responden con `res.status().json()`. No validan ni chequean si un recurso existe.
- **Services**: tienen las reglas de negocio y no conocen `req` ni `res`. Validan los campos, aplican los filtros `category` y `available`, rechazan un `PUT` sin campos actualizables, asignan `status: "pending"` por defecto y, al agregar un servicio a una reserva, comprueban en orden que el servicio exista, que esté disponible y que la reserva exista, y suman `quantity` si el servicio ya estaba. `bookings.service.js` reutiliza `getServiceById` de `services.service.js`.
- **Repositories**: exponen los métodos de acceso a datos (`services`: `getAll`, `getById`, `create`, `update` y `delete`; `bookings`: `create`, `getById` y `update`) y delegan en su DAO, sin reglas de negocio. Reciben el DAO por constructor: para cambiar la forma de persistir se les pasa otro DAO sin tocar los services.
- **DAO**: leen y escriben su archivo JSON. Generan el `id` al crear (el mayor existente + 1) y devuelven `null` si el registro no existe.

Cuando una regla no se cumple, el service lanza un error con `status` (400 o 404) y su mensaje. El middleware de errores de `app.js` responde ese status con `{ "error": "mensaje" }`. Los errores de JSON mal formado siguen respondiendo 400 y los inesperados, 500.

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
- `name`, `description`, `duration`, `price`, `category` y `available` son obligatorios al crear. Además de la presencia se valida el tipo: `name`, `description` y `category` deben ser strings no vacíos; `duration` y `price`, números no negativos; `available`, un booleano. `price: 0` y `available: false` son válidos.
- En `PUT` se valida el tipo de los campos que se envían.

## Endpoints de `services`

| Método | Ruta                 | Éxito | Errores                                                            |
| ------ | -------------------- | ----- | ------------------------------------------------------------------ |
| GET    | `/api/services`      | 200   |                                                                    |
| GET    | `/api/services/:sid` | 200   | 404 si no existe                                                   |
| POST   | `/api/services`      | 201   | 400 si faltan campos o tienen tipo inválido                        |
| PUT    | `/api/services/:sid` | 200   | 400 sin campos actualizables o con tipo inválido, 404 si no existe |
| DELETE | `/api/services/:sid` | 200   | 404 si no existe                                                   |

Los errores responden con la forma `{ "error": "mensaje" }`.

Un body con JSON mal formado responde `400` con `{ "error": "JSON mal formado" }`. Un error inesperado responde `500` con `{ "error": "Error interno del servidor" }`.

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

Respuesta `400` (body con `"price":"abc"` y `"available":"si"`):

```json
{ "error": "Campos con tipo inválido: price, available" }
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

Respuesta `400` (body `{"price":"abc"}`):

```json
{ "error": "Campos con tipo inválido: price" }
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

## Recurso `bookings`

Cada reserva tiene esta forma:

```js
{
  id: 1,                       // number, generado internamente
  clientName: "Ana",           // string
  clientEmail: "ana@mail.com", // string
  date: "2026-12-10",          // string
  time: "10:00",               // string
  status: "pending",           // string, "pending" si no se envía
  services: [{ service: 1, quantity: 2 }] // id del servicio y cantidad
}
```

- `clientName`, `clientEmail`, `date` y `time` son obligatorios y deben ser strings no vacíos. `status` es opcional; si se envía, también debe ser un string no vacío.
- `services` arranca siempre vacío, aunque el body traiga algo, y el `id` del body se ignora. Los servicios se agregan con `POST /api/bookings/:bid/services/:sid`, que valida que la reserva y el servicio existan.
- Agregar un servicio que ya está en la reserva incrementa su `quantity` en lugar de duplicar la entrada.
- Solo se pueden agregar servicios con `available: true`.

## Endpoints de `bookings`

| Método | Ruta                               | Éxito | Errores                                                              |
| ------ | ---------------------------------- | ----- | -------------------------------------------------------------------- |
| POST   | `/api/bookings`                    | 201   | 400 si faltan campos o son inválidos                                 |
| GET    | `/api/bookings/:bid`               | 200   | 404 si no existe                                                     |
| POST   | `/api/bookings/:bid/services/:sid` | 200   | 404 si no existe la reserva o el servicio, 400 si no está disponible |

### `POST /api/bookings`

```bash
curl -X POST localhost:8080/api/bookings \
  -H "Content-Type: application/json" \
  -d '{"clientName":"Ana","clientEmail":"ana@mail.com","date":"2026-12-10","time":"10:00"}'
```

Respuesta `201`:

```json
{
  "id": 1,
  "clientName": "Ana",
  "clientEmail": "ana@mail.com",
  "date": "2026-12-10",
  "time": "10:00",
  "status": "pending",
  "services": []
}
```

Respuesta `400` (body `{"clientName":"Ana"}`):

```json
{ "error": "Campos faltantes o inválidos: clientEmail, date, time" }
```

### `GET /api/bookings/:bid`

```bash
curl localhost:8080/api/bookings/1
```

Respuesta `200` con la reserva. Respuesta `404`:

```json
{ "error": "Reserva no encontrada" }
```

### `POST /api/bookings/:bid/services/:sid`

```bash
curl -X POST localhost:8080/api/bookings/1/services/1
```

Respuesta `200` con la reserva actualizada. Si el servicio 1 se agrega dos veces:

```json
{
  "id": 1,
  "clientName": "Ana",
  "clientEmail": "ana@mail.com",
  "date": "2026-12-10",
  "time": "10:00",
  "status": "pending",
  "services": [{ "service": 1, "quantity": 2 }]
}
```

Errores:

```json
{ "error": "Reserva no encontrada" }
```

```json
{ "error": "Servicio no encontrado" }
```

```json
{ "error": "El servicio no está disponible" }
```
