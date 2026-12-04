import mongoose from "mongoose";

// Solo tipos y obligatorios: la validación con sus mensajes vive en services.service.js
const serviceSchema = new mongoose.Schema(
  {
    name: { type: String, required: true },
    description: { type: String, required: true },
    duration: { type: Number, required: true },
    price: { type: Number, required: true },
    category: { type: String, required: true },
    available: { type: Boolean, required: true },
  },
  // Sin __v: la respuesta de la API mantiene solo los campos del servicio
  { versionKey: false },
);

export default mongoose.model("Service", serviceSchema);
