import mongoose from "mongoose";

// Solo tipos y obligatorios: la validación vive en src/schemas y el status por defecto en bookings.service.js
const bookingSchema = new mongoose.Schema(
  {
    clientName: { type: String, required: true },
    clientEmail: { type: String, required: true },
    // Strings y no Date: la API responde "2026-12-10" y "10:00" igual que antes
    date: { type: String, required: true },
    time: { type: String, required: true },
    status: { type: String, required: true },
    services: [
      {
        // Sin _id propio: cada entrada es solo la referencia y su cantidad
        _id: false,
        service: {
          type: mongoose.Schema.Types.ObjectId,
          ref: "Service",
          required: true,
        },
        quantity: { type: Number, required: true },
      },
    ],
  },
  // Sin __v: la respuesta de la API mantiene solo los campos de la reserva
  { versionKey: false },
);

export default mongoose.model("Booking", bookingSchema);
