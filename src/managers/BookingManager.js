import fs from "node:fs/promises";

const REQUIRED_FIELDS = ["clientName", "clientEmail", "date", "time"];

const isText = (value) => typeof value === "string" && value.trim() !== "";

export default class BookingManager {
  #path;

  constructor(path) {
    this.#path = path;
  }

  async #readFile() {
    try {
      const content = await fs.readFile(this.#path, "utf8");
      return JSON.parse(content);
    } catch (error) {
      // Si el archivo todavía no existe, arrancamos sin reservas
      if (error.code === "ENOENT") return [];
      // JSON corrupto u otro error: no lo tapamos para no pisar datos al escribir
      throw error;
    }
  }

  // shortcut: dos escrituras simultáneas pueden pisarse; resolver si hay carga concurrente real
  async #writeFile(bookings) {
    await fs.writeFile(this.#path, JSON.stringify(bookings, null, 2) + "\n");
  }

  async createBooking(bookingData) {
    const invalid = REQUIRED_FIELDS.filter(
      (field) => !isText(bookingData?.[field]),
    );
    // status es opcional, pero si viene tiene que ser texto
    if (bookingData?.status !== undefined && !isText(bookingData.status)) {
      invalid.push("status");
    }
    if (invalid.length > 0) {
      // status 400: el middleware de app.js lo responde con este mensaje
      throw Object.assign(
        new Error(`Campos faltantes o inválidos: ${invalid.join(", ")}`),
        { status: 400 },
      );
    }

    const bookings = await this.#readFile();
    const id =
      bookings.length > 0
        ? Math.max(...bookings.map((booking) => booking.id)) + 1
        : 1;

    // services arranca vacío: los servicios se agregan solo por la ruta que valida que existan
    const {
      clientName,
      clientEmail,
      date,
      time,
      status = "pending",
    } = bookingData;
    const newBooking = {
      id,
      clientName,
      clientEmail,
      date,
      time,
      status,
      services: [],
    };

    bookings.push(newBooking);
    await this.#writeFile(bookings);
    return newBooking;
  }

  async getBookingById(id) {
    const bookings = await this.#readFile();
    return bookings.find((booking) => booking.id === id) ?? null;
  }

  async addServiceToBooking(bookingId, serviceId) {
    const bookings = await this.#readFile();
    const booking = bookings.find((booking) => booking.id === bookingId);
    if (!booking) return null;

    // Servicio repetido: se suma quantity en vez de duplicar la entrada
    const entry = booking.services.find((item) => item.service === serviceId);
    if (entry) {
      entry.quantity += 1;
    } else {
      booking.services.push({ service: serviceId, quantity: 1 });
    }

    await this.#writeFile(bookings);
    return booking;
  }
}
