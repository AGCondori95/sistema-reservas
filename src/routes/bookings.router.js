import express from "express";
import BookingManager from "../managers/BookingManager.js";
import ServiceManager from "../managers/ServiceManager.js";

const router = express.Router();

// URL relativa a este archivo: funciona sin importar desde dónde se corra node
const bookingManager = new BookingManager(
  new URL("../data/bookings.json", import.meta.url),
);

// Solo para leer servicios: BookingManager no depende de ServiceManager
const serviceManager = new ServiceManager(
  new URL("../data/services.json", import.meta.url),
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

router.get("/:bid", async (req, res) => {
  // req.params llega como string y el id del manager es un número
  const booking = await bookingManager.getBookingById(Number(req.params.bid));
  if (!booking) {
    return res.status(404).json({ error: "Reserva no encontrada" });
  }
  res.status(200).json(booking);
});

router.post("/:bid/services/:sid", async (req, res) => {
  // La existencia del servicio se valida acá, no en BookingManager
  const service = await serviceManager.getServiceById(Number(req.params.sid));
  if (!service) {
    return res.status(404).json({ error: "Servicio no encontrado" });
  }
  if (!service.available) {
    return res.status(400).json({ error: "El servicio no está disponible" });
  }
  const booking = await bookingManager.addServiceToBooking(
    Number(req.params.bid),
    service.id,
  );
  if (!booking) {
    return res.status(404).json({ error: "Reserva no encontrada" });
  }
  res.status(200).json(booking);
});

export default router;
