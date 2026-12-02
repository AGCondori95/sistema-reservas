import express from "express";
import BookingManager from "../managers/BookingManager.js";

const router = express.Router();

// URL relativa a este archivo: funciona sin importar desde dónde se corra node
const bookingManager = new BookingManager(
  new URL("../data/bookings.json", import.meta.url),
);

router.post("/", async (req, res) => {
  try {
    // El manager arma la reserva: id y services del body se ignoran
    const booking = await bookingManager.createBooking(req.body);
    res.status(201).json(booking);
  } catch (error) {
    // Solo la validación es 400; otro error (JSON corrupto, disco) sigue como 500
    if (!error.message.startsWith("Campos faltantes")) throw error;
    res.status(400).json({ error: error.message });
  }
});

export default router;
