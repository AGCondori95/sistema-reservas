import express from "express";
import servicesRouter from "./routes/services.router.js";
import bookingsRouter from "./routes/bookings.router.js";

const app = express();

// Necesario para leer req.body en POST y PUT
app.use(express.json());
app.use("/api/services", servicesRouter);
app.use("/api/bookings", bookingsRouter);

// Va al final: atrapa los errores de express.json() y de las rutas async
// Los 4 parámetros son obligatorios aunque next no se use: así Express lo reconoce como manejador de errores
app.use((error, req, res, next) => {
  if (error.type === "entity.parse.failed") {
    return res.status(400).json({ error: "JSON mal formado" });
  }
  console.error(error);
  res.status(500).json({ error: "Error interno del servidor" });
});

export default app;
