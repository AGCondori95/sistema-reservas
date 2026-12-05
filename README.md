# Sistema de turnos y reservas

Backend en Node.js (ESM) para un sistema de turnos y reservas. En esta etapa (Pre-entrega 8) la API REST con Express está organizada en capas (routers, controllers, services, repositories y DAO) y persiste los datos en MongoDB Atlas con Mongoose. Expone tres recursos: `services`, `bookings` (reservas) y `messages`. `GET /api/services` filtra, pagina y ordena en la consulta a MongoDB, los datos de entrada se validan con Zod antes de llegar a la base, y `GET /api/bookings/:bid` devuelve los servicios completos de la reserva con `populate`. Además renderiza dos vistas con Handlebars que se actualizan en tiempo real con Socket.io cuando cambian los servicios.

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
  middlewares/validate.middleware.js   # valida body, query o params con un esquema de Zod
  schemas/services.schema.js           # esquemas de alta, edición y query de servicios
  schemas/bookings.schema.js           # esquemas de alta de reserva y de :bid/:sid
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
router → validate (Zod) → controller → service → repository → DAO → MongoDB (Mongoose)
```

- **Routers**: solo definen los endpoints y encadenan, cuando corresponde, el middleware `validate` antes del controller. No tienen lógica de filtros ni de validación.
- **Validación** (`middlewares/` y `schemas/`): `validate(schema, source)` valida `req.body`, `req.query` o `req.params` con un esquema de Zod. Si los datos son inválidos, responde `400` y la request no llega al controller ni a MongoDB. Si son válidos, reemplaza esa parte de la request por los datos ya convertidos (por ejemplo, `page` de `"2"` a `2`) y sin campos desconocidos. Ver [Validaciones](#validaciones).
- **Controllers**: leen `req.params`, `req.query` y `req.body`, llaman al service y responden con `res.status().json()`. No validan ni chequean si un recurso existe. `views.controller.js` sigue el mismo patrón, pero responde con `res.status().render()`. `createService`, `updateService` y `deleteService` además emiten un evento por Socket.io (ver [Tiempo real](#tiempo-real)).
- **Services**: tienen las reglas de negocio y no conocen `req` ni `res`. Arman los metadatos de paginación, asignan `status: "pending"` por defecto y, al agregar un servicio a una reserva, comprueban en orden que el servicio exista, que esté disponible y que la reserva exista, y suman `quantity` si el servicio ya estaba. `bookings.service.js` reutiliza `getServiceById` de `services.service.js`.
- **Repositories**: exponen los métodos de acceso a datos (`services`: `getAll`, `getPage`, `getById`, `create`, `update` y `delete`; `bookings`: `create`, `getById`, `getByIdPopulated` y `update`; `messages`: `getAll` y `create`) y delegan en su DAO, sin reglas de negocio. Reciben el DAO por constructor: la migración de archivos JSON a MongoDB cambió solo los DAO, sin tocar los repositories.
- **DAO**: consultan su colección con el modelo de Mongoose y devuelven objetos planos (`.lean()`). Devuelven `null` si el documento no existe o si el id no tiene formato de ObjectId. `services.dao.js` resuelve filtros, orden y paginación en la consulta (`find` con `sort`, `skip` y `limit`, más `countDocuments`); `bookings.dao.js` usa `populate` solo para leer una reserva con sus servicios completos.
- **Models**: definen los schemas con tipos y campos obligatorios. La validación con sus mensajes de error vive en `src/schemas`.

Cuando los datos de entrada son inválidos, `validate` lanza un error con status 400. Cuando una regla de negocio no se cumple, el service lanza un error con `status` (400 o 404) y su mensaje. En los dos casos, el middleware de errores de `app.js` responde ese status con `{ "error": "mensaje" }`. Los errores de JSON mal formado siguen respondiendo 400 y los inesperados, 500.

### Ids

Los ids son ObjectId de MongoDB y se exponen como `_id`: un string de 24 caracteres hexadecimales. Un id con formato inválido (por ejemplo, `abc`) responde 404, igual que un id que no existe. La excepción es `POST /api/bookings/:bid/services/:sid`, que valida el formato de los dos ids y responde 400 (ver [Validaciones](#validaciones)).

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
- Las dos validaciones las hacen `createServiceSchema` y `updateServiceSchema` (ver [Validaciones](#validaciones)).

## Endpoints de `services`

| Método | Ruta                 | Éxito | Errores                                                            |
| ------ | -------------------- | ----- | ------------------------------------------------------------------ |
| GET    | `/api/services`      | 200   | 400 si un parámetro de la query es inválido                        |
| GET    | `/api/services/:sid` | 200   | 404 si no existe                                                   |
| POST   | `/api/services`      | 201   | 400 si faltan campos o tienen tipo inválido                        |
| PUT    | `/api/services/:sid` | 200   | 400 sin campos actualizables o con tipo inválido, 404 si no existe |
| DELETE | `/api/services/:sid` | 200   | 404 si no existe                                                   |

Los errores responden con la forma `{ "error": "mensaje" }`.

Un body con JSON mal formado responde `400` con `{ "error": "JSON mal formado" }`. Un error inesperado responde `500` con `{ "error": "Error interno del servidor" }`.

### `GET /api/services`

Devuelve los servicios filtrados, ordenados y paginados. El filtro, el orden y la paginación se resuelven en la consulta a MongoDB. Todos los parámetros son opcionales y combinables:

| Parámetro   | Valores                                         | Por defecto | Descripción                                                                    |
| ----------- | ----------------------------------------------- | ----------- | ------------------------------------------------------------------------------ |
| `category`  | texto no vacío                                  |             | Sin distinguir mayúsculas, pero sí acentos: `estética` coincide con `Estética` |
| `available` | `true` o `false`                                |             | Disponibilidad del servicio                                                    |
| `page`      | entero desde 1                                  | `1`         | Página que se pide                                                             |
| `limit`     | entero de 1 a 50                                | `10`        | Servicios por página                                                           |
| `sortBy`    | `_id`, `name`, `price`, `duration` o `category` | `_id`       | Campo por el que se ordena. Con `_id`, el orden es el de creación              |
| `order`     | `asc` o `desc`                                  | `asc`       | Sentido del orden                                                              |

Un parámetro desconocido se ignora. Un valor fuera de esta tabla responde `400` (ver [Validaciones](#validaciones)).

La respuesta es siempre un objeto con el listado en `services` y los metadatos de paginación:

| Campo         | Descripción                                                         |
| ------------- | ------------------------------------------------------------------- |
| `services`    | Servicios de la página pedida                                       |
| `total`       | Cantidad de servicios que cumplen los filtros, en todas las páginas |
| `page`        | Página actual                                                       |
| `limit`       | Servicios por página                                                |
| `totalPages`  | Cantidad de páginas (`0` si no hay resultados)                      |
| `hasPrevPage` | `true` si `page` es mayor que 1                                     |
| `hasNextPage` | `true` si hay una página siguiente con resultados                   |

#### Filtros

```bash
curl "localhost:8080/api/services?available=true"
curl -G localhost:8080/api/services --data-urlencode "category=estética"
curl -G localhost:8080/api/services --data-urlencode "category=peluquería" --data-urlencode "available=true"
```

Respuesta `200` (`category=estética`):

```json
{
  "services": [
    {
      "_id": "000000000000000000000002",
      "name": "Manicura completa",
      "description": "Limado, esmaltado y cuidado de cutículas",
      "duration": 45,
      "price": 4000,
      "category": "Estética",
      "available": true
    }
  ],
  "total": 1,
  "page": 1,
  "limit": 10,
  "totalPages": 1,
  "hasPrevPage": false,
  "hasNextPage": false
}
```

#### Paginación

Con los datos del seed, `limit=2` arma 2 páginas:

```bash
curl "localhost:8080/api/services?page=1&limit=2"
curl "localhost:8080/api/services?page=2&limit=2"
```

Respuesta `200` de la página 2, la última (los metadatos de la página 1 son `"page": 1`, `"hasPrevPage": false` y `"hasNextPage": true`):

```json
{
  "services": [
    {
      "_id": "000000000000000000000003",
      "name": "Masaje descontracturante",
      "description": "Masaje de espalda y cuello de 60 minutos",
      "duration": 60,
      "price": 7000,
      "category": "Bienestar",
      "available": false
    }
  ],
  "total": 3,
  "page": 2,
  "limit": 2,
  "totalPages": 2,
  "hasPrevPage": true,
  "hasNextPage": false
}
```

- **Página fuera de rango** (`?page=5`): responde `200` con `"services": []`, `"page": 5`, `"hasPrevPage": true` y `"hasNextPage": false`.
- **Sin resultados** (`?category=bienestar&available=true`): responde `200` con `"services": []`, `"total": 0` y `"totalPages": 0`.

#### Ordenamiento

```bash
curl "localhost:8080/api/services?sortBy=price&order=desc"
curl "localhost:8080/api/services?sortBy=name&limit=5"
```

`sortBy=price&order=desc` devuelve, en este orden, Masaje descontracturante (7000), Manicura completa (4000) y Corte de cabello (3500). Si dos servicios empatan en el campo de orden, se desempata por `_id`, así que la paginación no repite ni saltea servicios.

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
- `services` guarda una referencia al servicio por su ObjectId, no el servicio completo. `GET /api/bookings/:bid` usa `populate` para devolver los servicios completos, pero en la base se sigue guardando solo `{ service, quantity }`.
- `services` arranca siempre vacío, aunque el body traiga algo, y el `id` del body se ignora. Los servicios se agregan con `POST /api/bookings/:bid/services/:sid`, que valida que la reserva y el servicio existan.
- Agregar un servicio que ya está en la reserva incrementa su `quantity` en lugar de duplicar la entrada.
- Solo se pueden agregar servicios con `available: true`.

## Endpoints de `bookings`

| Método | Ruta                               | Éxito | Errores                                                                                                               |
| ------ | ---------------------------------- | ----- | --------------------------------------------------------------------------------------------------------------------- |
| POST   | `/api/bookings`                    | 201   | 400 si faltan campos o son inválidos                                                                                  |
| GET    | `/api/bookings/:bid`               | 200   | 404 si no existe                                                                                                      |
| POST   | `/api/bookings/:bid/services/:sid` | 200   | 400 si un id no tiene formato de ObjectId o el servicio no está disponible, 404 si no existe la reserva o el servicio |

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

Devuelve la reserva con sus datos (cliente, email, fecha, hora y estado) y, en `services`, cada servicio completo junto con su `quantity`, gracias a `populate`.

```bash
curl localhost:8080/api/bookings/6b122dc8026f695bf78de8b8
```

Respuesta `200` (la reserva tiene el servicio `…001` agregado dos veces y el `…002` una vez):

```json
{
  "_id": "6b122dc8026f695bf78de8b8",
  "clientName": "Ana",
  "clientEmail": "ana@mail.com",
  "date": "2026-12-10",
  "time": "10:00",
  "status": "pending",
  "services": [
    {
      "service": {
        "_id": "000000000000000000000001",
        "name": "Corte de cabello",
        "description": "Corte clásico para dama o caballero",
        "duration": 30,
        "price": 3500,
        "category": "Peluquería",
        "available": true
      },
      "quantity": 2
    },
    {
      "service": {
        "_id": "000000000000000000000002",
        "name": "Manicura completa",
        "description": "Limado, esmaltado y cuidado de cutículas",
        "duration": 45,
        "price": 4000,
        "category": "Estética",
        "available": true
      },
      "quantity": 1
    }
  ]
}
```

Si un servicio de la reserva fue borrado después de agregarlo, su entrada queda como `{ "service": null, "quantity": 1 }`: la referencia sigue guardada, pero el servicio ya no existe.

Respuesta `404` (también con un id de formato inválido, como `abc`):

```json
{ "error": "Reserva no encontrada" }
```

### `POST /api/bookings/:bid/services/:sid`

```bash
curl -X POST localhost:8080/api/bookings/6b122dc8026f695bf78de8b8/services/000000000000000000000001
```

Respuesta `200` con la reserva actualizada. Esta respuesta no usa `populate`: muestra lo que queda guardado, el ObjectId de cada servicio y su cantidad. Si el servicio `000000000000000000000001` se agrega dos veces:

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

Errores, en el orden en que se chequean:

```json
{ "error": "Parámetros inválidos: bid, sid" }
```

```json
{ "error": "Servicio no encontrado" }
```

```json
{ "error": "El servicio no está disponible" }
```

```json
{ "error": "Reserva no encontrada" }
```

El primero (`400`) aparece cuando `:bid`, `:sid` o los dos no tienen formato de ObjectId, por ejemplo `/api/bookings/abc/services/abc`, y nombra solo los ids inválidos.

## Validaciones

Los datos de entrada se validan con [Zod](https://zod.dev) en el middleware `validate`, antes del controller: si son inválidos, la request responde `400` y no llega a MongoDB. Los esquemas viven en `src/schemas`:

| Endpoint                                | Esquema                      | Valida                   | Mensaje de error (`400`)                                                  |
| --------------------------------------- | ---------------------------- | ------------------------ | ------------------------------------------------------------------------- |
| `POST /api/services`                    | `createServiceSchema`        | body                     | `Faltan campos obligatorios: …` o `Campos con tipo inválido: …`           |
| `PUT /api/services/:sid`                | `updateServiceSchema`        | body                     | `El body no tiene campos para actualizar` o `Campos con tipo inválido: …` |
| `GET /api/services`                     | `servicesQuerySchema`        | query                    | `Parámetros inválidos: …`                                                 |
| `POST /api/bookings`                    | `createBookingSchema`        | body                     | `Campos faltantes o inválidos: …`                                         |
| `POST /api/bookings/:bid/services/:sid` | `bookingServiceParamsSchema` | params (`:bid` y `:sid`) | `Parámetros inválidos: …`                                                 |

- Cada mensaje nombra los campos o parámetros que fallaron, en el orden del esquema.
- Los textos son los mismos que antes de Zod, así que los clientes existentes no ven cambios.
- En `POST /api/services`, si faltan campos y además hay campos con tipo inválido, el mensaje informa primero los que faltan.
- Un body ausente o que no es un objeto JSON (por ejemplo, `[1]`) se valida como `{}`: en `POST /api/services` responde `Faltan campos obligatorios: …` con todos los campos.
- Los campos y parámetros desconocidos se descartan: un `id` en el body nunca llega a la base.
- La query llega como texto y el esquema la convierte: `page` y `limit` pasan a números y `available` a booleano.

Ejemplos:

```bash
curl -X POST localhost:8080/api/services \
  -H "Content-Type: application/json" \
  -d '{"name":5}'
# 400 {"error":"Faltan campos obligatorios: description, duration, price, category, available"}

curl "localhost:8080/api/services?sortBy=foo&order=up"
# 400 {"error":"Parámetros inválidos: sortBy, order"}

curl "localhost:8080/api/services?limit=100"
# 400 {"error":"Parámetros inválidos: limit"}

curl -X POST localhost:8080/api/bookings/abc/services/000000000000000000000001
# 400 {"error":"Parámetros inválidos: bid"}
```

`POST /api/messages` no tiene esquema: sus campos los sigue validando `messages.service.js`, con el mismo formato de respuesta.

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

`zod` 4 valida los datos de entrada (ver [Validaciones](#validaciones)). No tiene dependencias propias.

`express-handlebars` está fijo en la versión 8.0.6: las versiones 8.0.7 y 9.x piden una versión de Node más nueva.

`npm audit` informa dos vulnerabilidades moderadas en `glob` y `minimatch`, dependencias de `express-handlebars` 8. Afectan a patrones de búsqueda de archivos armados por un atacante. Acá los patrones salen de la carpeta `src/views`, nunca de una request, así que no hay exposición. La corrección llega con `express-handlebars` 9.
