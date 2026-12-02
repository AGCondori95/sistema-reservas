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
