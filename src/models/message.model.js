import mongoose from "mongoose";

// Solo tipos y obligatorios: la validación con sus mensajes vivirá en messages.service.js
const messageSchema = new mongoose.Schema(
  {
    // Email de quien escribe
    user: { type: String, required: true },
    message: { type: String, required: true },
  },
  // Sin __v: la respuesta de la API mantiene solo los campos del mensaje
  { versionKey: false },
);

export default mongoose.model("Message", messageSchema);
