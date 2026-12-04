// Vacía la base y carga los servicios iniciales: correr antes de cada regresión
import { config } from "./config/env.config.js";
import mongoose from "mongoose";
import Service from "./models/service.model.js";
import Booking from "./models/booking.model.js";
import Message from "./models/message.model.js";

// _id fijos: la regresión y las pruebas con curl usan estos ids
const SERVICES = [
  {
    _id: "000000000000000000000001",
    name: "Corte de cabello",
    description: "Corte clásico para dama o caballero",
    duration: 30,
    price: 3500,
    category: "Peluquería",
    available: true,
  },
  {
    _id: "000000000000000000000002",
    name: "Manicura completa",
    description: "Limado, esmaltado y cuidado de cutículas",
    duration: 45,
    price: 4000,
    category: "Estética",
    available: true,
  },
  {
    _id: "000000000000000000000003",
    name: "Masaje descontracturante",
    description: "Masaje de espalda y cuello de 60 minutos",
    duration: 60,
    price: 7000,
    category: "Bienestar",
    available: false,
  },
];

try {
  await mongoose.connect(config.mongoUri);
} catch (error) {
  console.error(`Error al conectar a MongoDB: ${error.message}`);
  process.exit(1);
}

await Promise.all([
  Service.deleteMany({}),
  Booking.deleteMany({}),
  Message.deleteMany({}),
]);
await Service.insertMany(SERVICES);
console.log(
  `Seed: ${SERVICES.length} servicios cargados; reservas y mensajes vacíos`,
);
await mongoose.disconnect();
