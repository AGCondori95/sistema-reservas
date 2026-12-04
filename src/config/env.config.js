import dotenv from "dotenv";

// quiet: dotenv 17 imprime un aviso al cargar; lo silenciamos
dotenv.config({ quiet: true });

const REQUIRED_VARS = ["PORT", "NODE_ENV", "MONGO_URI"];

// Una variable vacía (PORT=) cuenta como faltante
const missing = REQUIRED_VARS.filter((key) => !process.env[key]);

if (missing.length > 0) {
  console.error(
    `Error de configuración: faltan variables de entorno requeridas: ${missing.join(", ")}. ` +
      "Revisa tu archivo .env (usa .env.example como guía).",
  );
  process.exit(1);
}

export const config = {
  port: Number(process.env.PORT),
  nodeEnv: process.env.NODE_ENV,
  mongoUri: process.env.MONGO_URI,
};
