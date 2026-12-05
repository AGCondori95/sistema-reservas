import mongoose from "mongoose";
import Booking from "../models/booking.model.js";

// Solo consulta la colección: las validaciones viven en src/schemas
class BookingsDao {
  async create(data) {
    const booking = await Booking.create(data);
    return booking.toObject();
  }

  async getById(id) {
    // Un id con formato inválido ("abc") se trata como inexistente: null y 404
    if (!mongoose.isObjectIdOrHexString(id)) return null;
    return Booking.findById(id).lean();
  }

  async update(id, data) {
    if (!mongoose.isObjectIdOrHexString(id)) return null;
    // returnDocument "after": devuelve la reserva ya modificada, como antes
    return Booking.findByIdAndUpdate(id, data, {
      returnDocument: "after",
    }).lean();
  }
}

export default new BookingsDao();
