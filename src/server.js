// Primero la config: si falta una variable de entorno, la app termina acá
import { config } from "./config/env.config.js";
import app from "./app.js";
import mongoose from "mongoose";
import { Server } from "socket.io";

// Se conecta antes de listen: sin base de datos la API no puede responder
try {
  await mongoose.connect(config.mongoUri);
} catch (error) {
  console.error(`Error al conectar a MongoDB: ${error.message}`);
  process.exit(1);
}

const httpServer = app.listen(config.port, (error) => {
  // Express 5 pasa al callback el error de listen (por ejemplo, puerto ocupado)
  if (error) throw error;
  console.log(
    `Servidor escuchando en http://localhost:${config.port} (${config.nodeEnv})`,
  );
});

// Socket.io usa el mismo servidor HTTP y puerto que Express.
// Los controllers lo toman con req.app.get("io"), sin importar este archivo
app.set("io", new Server(httpServer));
