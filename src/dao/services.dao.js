import mongoose from "mongoose";
import Service from "../models/service.model.js";

// Español sin distinguir mayúsculas pero sí acentos, como el filtro en memoria
const COLLATION = { locale: "es", strength: 2 };

// Solo consulta la colección: las validaciones viven en src/schemas
class ServicesDao {
  async getAll() {
    return Service.find().lean();
  }

  // Filtros, orden y paginación en la consulta; los valores llegan validados
  async getPage({ category, available, page, limit, sortBy, order }) {
    const filter = {};
    if (category !== undefined) filter.category = category;
    if (available !== undefined) filter.available = available;
    const dir = order === "desc" ? -1 : 1;
    // _id como desempate: sin él, skip/limit puede repetir u omitir empatados
    const sort = sortBy === "_id" ? { _id: dir } : { [sortBy]: dir, _id: dir };
    const [services, total] = await Promise.all([
      Service.find(filter)
        .collation(COLLATION)
        .sort(sort)
        .skip((page - 1) * limit)
        .limit(limit)
        .lean(),
      Service.countDocuments(filter).collation(COLLATION),
    ]);
    return { services, total };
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
