import mongoose from "mongoose";
import Service from "../models/service.model.js";

// Solo consulta la colección: las validaciones viven en src/schemas
class ServicesDao {
  async getAll() {
    return Service.find().lean();
  }

  async getById(id) {
    // Un id con formato inválido ("abc") se trata como inexistente: null y 404
    if (!mongoose.isObjectIdOrHexString(id)) return null;
    return Service.findById(id).lean();
  }

  async create(data) {
    const service = await Service.create(data);
    return service.toObject();
  }

  async update(id, data) {
    if (!mongoose.isObjectIdOrHexString(id)) return null;
    // returnDocument "after": devuelve el servicio ya modificado, como antes
    return Service.findByIdAndUpdate(id, data, {
      returnDocument: "after",
    }).lean();
  }

  async delete(id) {
    if (!mongoose.isObjectIdOrHexString(id)) return null;
    return Service.findByIdAndDelete(id).lean();
  }
}

export default new ServicesDao();
