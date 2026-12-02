# Sistema de turnos y reservas

Backend en Node.js (ESM) para un sistema de turnos y reservas. En esta etapa (Pre-entrega 1) implementa la clase `ServiceManager`, que administra los servicios ofrecidos y los guarda en un archivo JSON. Por ahora no hay servidor HTTP, base de datos ni vistas.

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
node src/app.js
```

`src/app.js` ejercita todos los métodos de `ServiceManager`, tanto los casos válidos como los de error. Al terminar, `src/data/services.json` queda igual que antes de correrlo.

## Variables de entorno

| Variable   | Descripción             | Ejemplo       |
| ---------- | ----------------------- | ------------- |
| `PORT`     | Puerto de la aplicación | `8080`        |
| `NODE_ENV` | Entorno de ejecución    | `development` |

`src/config/env.config.js` las valida al iniciar. Si falta alguna, la app termina con un mensaje que nombra la variable faltante:

```
Error de configuración: faltan variables de entorno requeridas: PORT. Revisa tu archivo .env (usa .env.example como guía).
```

## Estructura

```
src/
  config/env.config.js       # carga y valida las variables de entorno
  managers/ServiceManager.js # CRUD de servicios
  data/services.json         # persistencia de los servicios
  app.js                     # prueba de todos los métodos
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

- El `id` lo genera el manager (el mayor existente + 1). Nunca se acepta desde afuera.
- `name`, `description`, `duration`, `price`, `category` y `available` son obligatorios al crear. Se valida que estén presentes (`!== undefined`), así que `price: 0` y `available: false` son válidos.

## Uso de `ServiceManager`

```js
import ServiceManager from "./managers/ServiceManager.js";

const manager = new ServiceManager(
  new URL("./data/services.json", import.meta.url),
);
```

Todos los métodos son asíncronos.

### `getServices()`

Devuelve todos los servicios.

```js
const services = await manager.getServices();
```

### `getServiceById(id)`

Devuelve el servicio, o `null` si no existe.

```js
const service = await manager.getServiceById(1);
const missing = await manager.getServiceById(99); // null
```

### `addService(serviceData)`

Crea un servicio con `id` generado y lo devuelve. Si `serviceData` trae un `id`, se ignora. Si falta un campo obligatorio, lanza un error.

```js
const created = await manager.addService({
  name: "Consulta inicial",
  description: "Primera consulta de evaluación",
  duration: 20,
  price: 0,
  category: "General",
  available: false,
});

try {
  await manager.addService({ name: "Incompleto" });
} catch (error) {
  console.log(error.message);
  // Faltan campos obligatorios: description, duration, price, category, available
}
```

### `updateService(id, updatedData)`

Actualiza solo los campos enviados y devuelve el servicio actualizado, o `null` si no existe. El `id` no se puede modificar.

```js
const updated = await manager.updateService(1, {
  price: 4000,
  available: false,
});
await manager.updateService(1, { id: 500 }); // el id sigue siendo 1
await manager.updateService(99, { price: 1 }); // null
```

### `deleteService(id)`

Elimina el servicio y lo devuelve, o devuelve `null` si no existe.

```js
const deleted = await manager.deleteService(3);
await manager.deleteService(99); // null
```
