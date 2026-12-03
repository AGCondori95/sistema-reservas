import fs from "node:fs/promises";

// Solo lee y escribe el archivo: las validaciones viven en el service
class BookingsDao {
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

  async create(data) {
    const bookings = await this.#readFile();
    const id =
      bookings.length > 0
        ? Math.max(...bookings.map((booking) => booking.id)) + 1
        : 1;

    // El id va primero para que salga primero en el JSON
    const newBooking = { id, ...data };

    bookings.push(newBooking);
    await this.#writeFile(bookings);
    return newBooking;
  }

  async getById(id) {
    const bookings = await this.#readFile();
    return bookings.find((booking) => booking.id === id) ?? null;
  }

  async update(id, data) {
    const bookings = await this.#readFile();
    const booking = bookings.find((booking) => booking.id === id);
    if (!booking) return null;

    // Copia todo lo que llega: el service decide qué campos se pasan
    Object.assign(booking, data);

    await this.#writeFile(bookings);
    return booking;
  }
}

// URL relativa a este archivo: funciona sin importar desde dónde se corra node
export default new BookingsDao(
  new URL("../data/bookings.json", import.meta.url),
);
