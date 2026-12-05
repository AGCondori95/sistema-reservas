import * as bookingsService from "../services/bookings.service.js";

export const createBooking = async (req, res) => {
  // validate(createBookingSchema) ya respondió 400 si el body era inválido;
  // el service arma la reserva: id y services del body se ignoran
  const booking = await bookingsService.createBooking(req.body);
  res.status(201).json(booking);
};

export const getBookingById = async (req, res) => {
  // El id va como string: el DAO lo valida y responde null si no es un ObjectId
  const booking = await bookingsService.getBookingById(req.params.bid);
  res.status(200).json(booking);
};

export const addServiceToBooking = async (req, res) => {
  // Ids con formato inválido ya dieron 400 en validate; el orden de los
  // chequeos siguientes (servicio, disponible, reserva) lo define el service
  const booking = await bookingsService.addServiceToBooking(
    req.params.bid,
    req.params.sid,
  );
  res.status(200).json(booking);
};
