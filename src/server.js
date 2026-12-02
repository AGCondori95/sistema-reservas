// Primero la config: si falta una variable de entorno, la app termina acá
import { config } from "./config/env.config.js";
import app from "./app.js";

app.listen(config.port, (error) => {
  // Express 5 pasa al callback el error de listen (por ejemplo, puerto ocupado)
  if (error) throw error;
  console.log(
    `Servidor escuchando en http://localhost:${config.port} (${config.nodeEnv})`,
  );
});
