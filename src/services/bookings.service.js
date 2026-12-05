import bookingsRepository from "../repositories/bookings.repository.js";
import { getServiceById } from "./services.service.js";

// Error con status: el middleware de app.js lo responde con ese status y su mensaje
const httpError = (status, message) =>
  Object.assign(new Error(message), { status });

export const createBooking = async (bookingData) => {
  // Llega validado por createBookingSchema. services arranca vacío: los
  // servicios se agregan solo por la ruta que valida que existan
  const {
    clientName,
    clientEmail,
    date,
    time,
    status = "pending",
  } = bookingData;
  return bookingsRepository.create({
    clientName,
    clientEmail,
    date,
    time,
    status,
    services: [],
  });
};

export const getBookingById = async (id) => {
  // Con los servicios completos: solo para responder, nunca para volver a guardar
  const booking = await bookingsRepository.getByIdPopulated(id);
  if (!booking) throw httpError(404, "Reserva no encontrada");
  return booking;
};

export const addServiceToBooking = async (bookingId, serviceId) => {
  // Orden: servicio (404), disponible (400) y recién después la reserva (404)
  const service = await getServiceById(serviceId);
  if (!service.available) {
    throw httpError(400, "El servicio no está disponible");
  }
  // Sin populate: services sigue con ObjectId para compararlo y guardarlo
  const booking = await bookingsRepository.getById(bookingId);
  if (!booking) throw httpError(404, "Reserva no encontrada");

  // Servicio repetido: se suma quantity en vez de duplicar la entrada.
  // String(): service._id es un ObjectId y dos ObjectId no se comparan con ===
  const entry = booking.services.find(
    (item) => String(item.service) === String(service._id),
  );
  if (entry) {
    entry.quantity += 1;
  } else {
    booking.services.push({ service: service._id, quantity: 1 });
  }

  // shortcut: dos POST simultáneos pueden perder una suma de quantity;
  // pasar a un $inc atómico si hay carga concurrente real
  return bookingsRepository.update(bookingId, { services: booking.services });
};
