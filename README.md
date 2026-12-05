# Sistema de turnos y reservas

Backend en Node.js (ESM) para un sistema de turnos y reservas. En esta etapa (Pre-entrega 7) la API REST con Express está organizada en capas (routers, controllers, services, repositories y DAO) y persiste los datos en MongoDB Atlas con Mongoose. Expone tres recursos: `services`, `bookings` (reservas) y `messages`. Además renderiza dos vistas con Handlebars que se actualizan en tiempo real con Socket.io cuando cambian los servicios.

## Requisitos

- Node.js 22.21.1 o superior (lo pide `express-handlebars` 8.0.6)
- Un cluster de MongoDB Atlas con la IP de tu máquina habilitada en Network Access

## Instalación

```bash
git clone https://github.com/AGCondori95/sistema-reservas.git
cd sistema-reservas
npm install
cp .env.example .env
```

Después completa los valores en `.env` (ver [Variables de entorno](#variables-de-entorno)) y carga los datos iniciales:

```bash
npm run seed
```

## Ejecución

```bash
npm start
```

o bien:

```bash
node src/server.js
```

El servidor se conecta a MongoDB y recién después escucha en el `PORT` del `.env`:

```
Servidor escuchando en http://localhost:8080 (development)
```

Si la conexión falla (URI incorrecta, IP no habilitada en Atlas), la app termina con el motivo:

```
Error al conectar a MongoDB: ...
```

## Datos iniciales

`npm run seed` vacía las colecciones `services`, `bookings` y `messages` y carga tres servicios con `_id` fijos:

| `_id`                      | Servicio                 | Disponible |
| -------------------------- | ------------------------ | ---------- |
| `000000000000000000000001` | Corte de cabello         | sí         |
| `000000000000000000000002` | Manicura completa        | sí         |
| `000000000000000000000003` | Masaje descontracturante | no         |

**Atención:** borra todos los datos de la base que indica `MONGO_URI`.

## Variables de entorno

| Variable    | Descripción                     | Ejemplo                                                           |
| ----------- | ------------------------------- | ----------------------------------------------------------------- |
| `PORT`      | Puerto del servidor             | `8080`                                                            |
| `NODE_ENV`  | Entorno de ejecución            | `development`                                                     |
| `MONGO_URI` | URI de conexión a MongoDB Atlas | `mongodb+srv://<usuario>:<contraseña>@<cluster>/sistema-reservas` |

El nombre al final de la URI (`sistema-reservas`) es la base que se usa; sin él, MongoDB usa `test`. Nunca subas tu `.env` ni la URI real al repositorio.

`src/config/env.config.js` las valida al iniciar y es el único archivo que lee `process.env`. Si falta alguna, la app termina con un mensaje que nombra la variable faltante:

```
Error de configuración: faltan variables de entorno requeridas: MONGO_URI. Revisa tu archivo .env (usa .env.example como guía).
```

## Estructura

```
src/
  config/env.config.js                 # carga y valida las variables de entorno
  models/service.model.js              # schema de Mongoose de los servicios
  models/booking.model.js              # schema de las reservas (services por ObjectId)
  models/message.model.js              # schema de los mensajes
  routes/services.router.js            # endpoints de /api/services
  routes/bookings.router.js            # endpoints de /api/bookings
  routes/messages.router.js            # endpoints de /api/messages
  routes/views.router.js               # vistas de /views
  controllers/services.controller.js   # lee la request y responde, para services
  controllers/bookings.controller.js   # lee la request y responde, para bookings
  controllers/messages.controller.js   # lee la request y responde, para messages
  controllers/views.controller.js      # renderiza las vistas con los mismos services
  services/services.service.js         # reglas de negocio de los servicios
  services/bookings.service.js         # reglas de negocio de las reservas
  services/messages.service.js         # reglas de negocio de los mensajes
  repositories/services.repository.js  # acceso a los datos de servicios
  repositories/bookings.repository.js  # acceso a los datos de reservas
  repositories/messages.repository.js  # acceso a los datos de mensajes
  dao/services.dao.js                  # consultas a la colección services
  dao/bookings.dao.js                  # consultas a la colección bookings
  dao/messages.dao.js                  # consultas a la colección messages
  views/layouts/main.handlebars        # layout común: navegación y scripts
  views/services.handlebars            # tabla de servicios
  views/availability.handlebars        # servicios disponibles y no disponibles
  public/css/styles.css                # estilos de las vistas
  public/js/socket.js                  # escucha services:updated y actualiza la vista
  app.js                               # app de Express: Handlebars, estáticos, routers y errores
  seed.js                              # carga los datos iniciales (npm run seed)
  server.js                            # conecta a MongoDB y levanta la app y Socket.io en el PORT
```

## Arquitectura en capas

Cada request recorre las capas en este orden:

```
router → controller → service → repository → DAO → MongoDB (Mongoose)
```

- **Routers**: solo definen los endpoints y los conectan con su controller.
- **Controllers**: leen `req.params`, `req.query` y `req.body`, llaman al service y responden con `res.status().json()`. Pasan `:sid` y `:bid` tal como llegan. No validan ni chequean si un recurso existe. `views.controller.js` sigue el mismo patrón, pero responde con `res.status().render()`. `createService`, `updateService` y `deleteService` además emiten un evento por Socket.io (ver [Tiempo real](#tiempo-real)).
- **Services**: tienen las reglas de negocio y no conocen `req` ni `res`. Validan los campos, aplican los filtros `category` y `available`, rechazan un `PUT` sin campos actualizables, asignan `status: "pending"` por defecto y, al agregar un servicio a una reserva, comprueban en orden que el servicio exista, que esté disponible y que la reserva exista, y suman `quantity` si el servicio ya estaba. `bookings.service.js` reutiliza `getServiceById` de `services.service.js`.
- **Repositories**: exponen los métodos de acceso a datos (`services`: `getAll`, `getById`, `create`, `update` y `delete`; `bookings`: `create`, `getById` y `update`; `messages`: `getAll` y `create`) y delegan en su DAO, sin reglas de negocio. Reciben el DAO por constructor: la migración de archivos JSON a MongoDB cambió solo los DAO, sin tocar los repositories.
- **DAO**: consultan su colección con el modelo de Mongoose y devuelven objetos planos (`.lean()`). Devuelven `null` si el documento no existe o si el id no tiene formato de ObjectId.
- **Models**: definen los schemas con tipos y campos obligatorios. La validación con sus mensajes de error sigue en los services.

Cuando una regla no se cumple, el service lanza un error con `status` (400 o 404) y su mensaje. El middleware de errores de `app.js` responde ese status con `{ "error": "mensaje" }`. Los errores de JSON mal formado siguen respondiendo 400 y los inesperados, 500.

### Ids

Los ids son ObjectId de MongoDB y se exponen como `_id`: un string de 24 caracteres hexadecimales. Un id con formato inválido (por ejemplo, `abc`) responde 404, igual que un id que no existe.

## Recurso `services`

Cada servicio tiene esta forma:

```js
{
  _id: "000000000000000000000001", // ObjectId, generado por MongoDB
  name: "Corte de cabello",         // string
  description: "Corte clásico para dama o caballero", // string
  duration: 30,                     // number, en minutos
  price: 3500,                      // number
  category: "Peluquería",           // string
  available: true                   // boolean
}
```

- El `_id` lo genera MongoDB. Si el body trae un `id` o `_id`, se ignora.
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
    "_id": "000000000000000000000002",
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
curl localhost:8080/api/services/000000000000000000000001
```

Respuesta `200`:

```json
{
  "_id": "000000000000000000000001",
  "name": "Corte de cabello",
  "description": "Corte clásico para dama o caballero",
  "duration": 30,
  "price": 3500,
  "category": "Peluquería",
  "available": true
}
```

Respuesta `404` (por ejemplo, `/api/services/ffffffffffffffffffffffff` o `/api/services/abc`):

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
  "name": "Consulta inicial",
  "description": "Primera consulta",
  "duration": 20,
  "price": 0,
  "category": "General",
  "available": false,
  "_id": "6b123161dec2fecab2befef9"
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

Actualiza solo los campos enviados. El `_id` no se puede modificar.

```bash
curl -X PUT localhost:8080/api/services/6b123161dec2fecab2befef9 \
  -H "Content-Type: application/json" \
  -d '{"id":500,"price":1500,"available":true}'
```

Respuesta `200` (el `_id` no cambia):

```json
{
  "_id": "6b123161dec2fecab2befef9",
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
curl -X DELETE localhost:8080/api/services/6b123161dec2fecab2befef9
```

Respuesta `200` con el servicio eliminado:

```json
{
  "_id": "6b123161dec2fecab2befef9",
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
  _id: "6b122dc8026f695bf78de8b8", // ObjectId, generado por MongoDB
  clientName: "Ana",               // string
  clientEmail: "ana@mail.com",     // string
  date: "2026-12-10",              // string
  time: "10:00",                   // string
  status: "pending",               // string, "pending" si no se envía
  services: [{ service: "000000000000000000000001", quantity: 2 }] // ObjectId del servicio y cantidad
}
```

- `clientName`, `clientEmail`, `date` y `time` son obligatorios y deben ser strings no vacíos. `status` es opcional; si se envía, también debe ser un string no vacío.
- `services` guarda una referencia al servicio por su ObjectId, no el servicio completo.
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
  "clientName": "Ana",
  "clientEmail": "ana@mail.com",
  "date": "2026-12-10",
  "time": "10:00",
  "status": "pending",
  "services": [],
  "_id": "6b122dc8026f695bf78de8b8"
}
```

Respuesta `400` (body `{"clientName":"Ana"}`):

```json
{ "error": "Campos faltantes o inválidos: clientEmail, date, time" }
```

### `GET /api/bookings/:bid`

```bash
curl localhost:8080/api/bookings/6b122dc8026f695bf78de8b8
```

Respuesta `200` con la reserva. Respuesta `404`:

```json
{ "error": "Reserva no encontrada" }
```

### `POST /api/bookings/:bid/services/:sid`

```bash
curl -X POST localhost:8080/api/bookings/6b122dc8026f695bf78de8b8/services/000000000000000000000001
```

Respuesta `200` con la reserva actualizada. Si el servicio `000000000000000000000001` se agrega dos veces:

```json
{
  "_id": "6b122dc8026f695bf78de8b8",
  "clientName": "Ana",
  "clientEmail": "ana@mail.com",
  "date": "2026-12-10",
  "time": "10:00",
  "status": "pending",
  "services": [{ "service": "000000000000000000000001", "quantity": 2 }]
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

## Recurso `messages`

Cada mensaje tiene esta forma:

```js
{
  _id: "6b123088394f6f7dfff2b6d6", // ObjectId, generado por MongoDB
  user: "ana@mail.com",            // string, email de quien escribe
  message: "Hola"                  // string
}
```

- `user` y `message` son obligatorios y deben ser strings no vacíos. Cualquier otro campo del body se ignora.

## Endpoints de `messages`

| Método | Ruta            | Éxito | Errores                              |
| ------ | --------------- | ----- | ------------------------------------ |
| GET    | `/api/messages` | 200   |                                      |
| POST   | `/api/messages` | 201   | 400 si faltan campos o son inválidos |

### `GET /api/messages`

```bash
curl localhost:8080/api/messages
```

Respuesta `200` con todos los mensajes, o `[]` si no hay ninguno.

### `POST /api/messages`

```bash
curl -X POST localhost:8080/api/messages \
  -H "Content-Type: application/json" \
  -d '{"user":"ana@mail.com","message":"Hola"}'
```

Respuesta `201`:

```json
{
  "user": "ana@mail.com",
  "message": "Hola",
  "_id": "6b123088394f6f7dfff2b6d6"
}
```

Respuesta `400` (body `{}`):

```json
{ "error": "Campos faltantes o inválidos: user, message" }
```

## Vistas

El servidor renderiza las vistas con Handlebars (`express-handlebars`). Los datos salen de MongoDB por las mismas capas que la API: `views.controller.js` llama a `services.service.js`, sin datos fijos en las plantillas.

| Ruta                  | Muestra                                                                     |
| --------------------- | --------------------------------------------------------------------------- |
| `/views/services`     | Tabla con nombre, descripción, duración, precio, categoría y disponibilidad |
| `/views/availability` | Servicios separados en "Disponibles" y "No disponibles"                     |

Con el servidor levantado, abre `http://localhost:8080/views/services` en el navegador. Las dos vistas tienen un enlace a la otra.

Los archivos estáticos (`src/public/`) se sirven desde la raíz: `/css/styles.css` y `/js/socket.js`. Un error inesperado en una vista responde igual que en la API: `500` con `{ "error": "Error interno del servidor" }`.

## Tiempo real

Socket.io comparte el servidor HTTP y el puerto de Express. El cliente se sirve en `/socket.io/socket.io.js`, sin CDN.

Cuando `POST`, `PUT` o `DELETE` de `/api/services` terminan bien, el servidor emite el evento `services:updated` con el listado completo de servicios. `src/public/js/socket.js` lo escucha y reescribe la tabla o las listas de la vista abierta, sin recargar la página. Si la request falla (400 o 404), no se emite nada.

Para probarlo, abre `/views/services` y `/views/availability` en dos pestañas y cambia la disponibilidad de un servicio desde la terminal:

```bash
curl -X PUT localhost:8080/api/services/000000000000000000000003 \
  -H "Content-Type: application/json" \
  -d '{"available":true}'
```

Las dos pestañas muestran el cambio sin recargar. Para volver al estado del seed, repite el `PUT` con `{"available":false}`.

## Dependencias

`express-handlebars` está fijo en la versión 8.0.6: las versiones 8.0.7 y 9.x piden una versión de Node más nueva.

`npm audit` informa dos vulnerabilidades moderadas en `glob` y `minimatch`, dependencias de `express-handlebars` 8. Afectan a patrones de búsqueda de archivos armados por un atacante. Acá los patrones salen de la carpeta `src/views`, nunca de una request, así que no hay exposición. La corrección llega con `express-handlebars` 9.
