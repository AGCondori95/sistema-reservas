import * as bookingsService from "../services/bookings.service.js";

export const createBooking = async (req, res) => {
  // El service arma la reserva: id y services del body se ignoran.
  // Si la validación falla, lanza un error con status 400 que responde app.js
  const booking = await bookingsService.createBooking(req.body);
  res.status(201).json(booking);
};

export const getBookingById = async (req, res) => {
  // req.params llega como string y el id del service es un número
  const booking = await bookingsService.getBookingById(Number(req.params.bid));
  res.status(200).json(booking);
};

export const addServiceToBooking = async (req, res) => {
  // El orden de los chequeos (servicio, disponible, reserva) lo define el service.
  // bid sigue como número hasta migrar bookings; sid ya es un ObjectId
  const booking = await bookingsService.addServiceToBooking(
    Number(req.params.bid),
    req.params.sid,
  );
  res.status(200).json(booking);
};
