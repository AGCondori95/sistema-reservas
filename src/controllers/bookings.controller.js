import BookingManager from "../managers/BookingManager.js";

// URL relativa a este archivo: funciona sin importar desde dónde se corra node
const bookingManager = new BookingManager(
  new URL("../data/bookings.json", import.meta.url),
);

export const createBooking = async (req, res) => {
  // El manager arma la reserva: id y services del body se ignoran.
  // Si la validación falla, lanza un error con status 400 que responde app.js
  const booking = await bookingManager.createBooking(req.body);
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
