import express from "express";
import { engine } from "express-handlebars";
import path from "node:path";
import servicesRouter from "./routes/services.router.js";
import bookingsRouter from "./routes/bookings.router.js";
import messagesRouter from "./routes/messages.router.js";
import viewsRouter from "./routes/views.router.js";

const app = express();

// Handlebars: las plantillas y los estáticos se resuelven desde src/, no desde el cwd
app.engine("handlebars", engine());
app.set("view engine", "handlebars");
app.set("views", path.join(import.meta.dirname, "views"));
app.use(express.static(path.join(import.meta.dirname, "public")));

// Necesario para leer req.body en POST y PUT
app.use(express.json());
app.use("/api/services", servicesRouter);
app.use("/api/bookings", bookingsRouter);
app.use("/api/messages", messagesRouter);
app.use("/views", viewsRouter);

// Va al final: atrapa los errores de express.json() y de las rutas async
// Los 4 parámetros son obligatorios aunque next no se use: así Express lo reconoce como manejador de errores
app.use((error, req, res, next) => {
  if (error.type === "entity.parse.failed") {
    return res.status(400).json({ error: "JSON mal formado" });
  }
  // Errores de negocio de los services: traen status (400 o 404) y no traen type.
  // Los de express.json() siempre traen type: siguen como antes (parse 400, resto 500)
  if (error.status && !error.type) {
    return res.status(error.status).json({ error: error.message });
  }
  console.error(error);
  res.status(500).json({ error: "Error interno del servidor" });
});

export default app;
