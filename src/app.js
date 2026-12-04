import express from "express";
import servicesRouter from "./routes/services.router.js";
import bookingsRouter from "./routes/bookings.router.js";
import messagesRouter from "./routes/messages.router.js";

const app = express();

// Necesario para leer req.body en POST y PUT
app.use(express.json());
app.use("/api/services", servicesRouter);
app.use("/api/bookings", bookingsRouter);
app.use("/api/messages", messagesRouter);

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
