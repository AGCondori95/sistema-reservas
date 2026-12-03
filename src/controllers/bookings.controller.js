import BookingManager from "../managers/BookingManager.js";
import ServiceManager from "../managers/ServiceManager.js";
import * as bookingsService from "../services/bookings.service.js";

// URL relativa a este archivo: funciona sin importar desde dónde se corra node
const bookingManager = new BookingManager(
  new URL("../data/bookings.json", import.meta.url),
);

// Solo para leer servicios: BookingManager no depende de ServiceManager
const serviceManager = new ServiceManager(
  new URL("../data/services.json", import.meta.url),
);

export const createBooking = async (req, res) => {
  // El service arma la reserva: id y services del body se ignoran.
  // Si la validación falla, lanza un error con status 400 que responde app.js
  const booking = await bookingsService.createBooking(req.body);
  res.status(201).json(booking);
};

export const getBookingById = async (req, res) => {
  // req.params llega como string y el id del manager es un número
  const booking = await bookingManager.getBookingById(Number(req.params.bid));
  if (!booking) {
    return res.status(404).json({ error: "Reserva no encontrada" });
  }
  res.status(200).json(booking);
};

export const addServiceToBooking = async (req, res) => {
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
};
