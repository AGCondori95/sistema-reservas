import bookingsRepository from "../repositories/bookings.repository.js";
import { getServiceById } from "./services.service.js";

const REQUIRED_FIELDS = ["clientName", "clientEmail", "date", "time"];

const isText = (value) => typeof value === "string" && value.trim() !== "";

// Error con status: el middleware de app.js lo responde con ese status y su mensaje
const httpError = (status, message) =>
  Object.assign(new Error(message), { status });

export const createBooking = async (bookingData) => {
  const invalid = REQUIRED_FIELDS.filter(
    (field) => !isText(bookingData?.[field]),
  );
  // status es opcional, pero si viene tiene que ser texto
  if (bookingData?.status !== undefined && !isText(bookingData.status)) {
    invalid.push("status");
  }
  if (invalid.length > 0) {
    throw httpError(400, `Campos faltantes o inválidos: ${invalid.join(", ")}`);
  }

  // services arranca vacío: los servicios se agregan solo por la ruta que valida que existan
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
  const booking = await bookingsRepository.getById(id);
  if (!booking) throw httpError(404, "Reserva no encontrada");
  return booking;
};

export const addServiceToBooking = async (bookingId, serviceId) => {
  // Orden: servicio (404), disponible (400) y recién después la reserva (404)
  const service = await getServiceById(serviceId);
  if (!service.available) {
    throw httpError(400, "El servicio no está disponible");
  }
  const booking = await getBookingById(bookingId);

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
