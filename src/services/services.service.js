import servicesRepository from "../repositories/services.repository.js";

// Error con status: el middleware de app.js lo responde con ese status y su mensaje
const httpError = (status, message) =>
  Object.assign(new Error(message), { status });

// Un chequeo por campo; los usan createService y updateService
const isText = (value) => typeof value === "string" && value.trim() !== "";
const isAmount = (value) => Number.isFinite(value) && value >= 0;

const FIELD_CHECKS = {
  name: isText,
  description: isText,
  duration: isAmount,
  price: isAmount,
  category: isText,
  available: (value) => typeof value === "boolean",
};

// Derivado de FIELD_CHECKS para no mantener dos listas de campos
const REQUIRED_FIELDS = Object.keys(FIELD_CHECKS);

export const getServices = async ({ category, available } = {}) => {
  let services = await servicesRepository.getAll();

  // Los filtros vienen de la query de la URL: siempre llegan como strings
  if (category !== undefined) {
    // Sin distinguir mayúsculas: ?category=estética coincide con "Estética"
    const wanted = String(category).toLowerCase();
    // String(): category puede venir null o número desde POST/PUT
    services = services.filter(
      (service) => String(service.category).toLowerCase() === wanted,
    );
  }
  if (available !== undefined) {
    const wanted = available === "true";
    services = services.filter((service) => service.available === wanted);
  }
  return services;
};

export const getServiceById = async (id) => {
  const service = await servicesRepository.getById(id);
  if (!service) throw httpError(404, "Servicio no encontrado");
  return service;
};

export const createService = async (serviceData) => {
  // === undefined y no por falsy: available: false y price: 0 son valores válidos
  const missing = REQUIRED_FIELDS.filter(
    (field) => serviceData?.[field] === undefined,
  );
  if (missing.length > 0) {
    throw httpError(400, `Faltan campos obligatorios: ${missing.join(", ")}`);
  }
  // Number.isFinite no convierte: "30" o "abc" en duration/price son inválidos
  const invalid = REQUIRED_FIELDS.filter(
    (field) => !FIELD_CHECKS[field](serviceData[field]),
  );
  if (invalid.length > 0) {
    throw httpError(400, `Campos con tipo inválido: ${invalid.join(", ")}`);
  }

  // Se arma el objeto campo por campo: un id que venga en serviceData se ignora
  const { name, description, duration, price, category, available } =
    serviceData;
  return servicesRepository.create({
    name,
    description,
    duration,
    price,
    category,
    available,
  });
};

export const updateService = async (id, updatedData) => {
  // Body vacío, ausente o solo con id/campos desconocidos: nada que actualizar
  const fields = REQUIRED_FIELDS.filter(
    (field) => updatedData?.[field] !== undefined,
  );
  if (fields.length === 0) {
    throw httpError(400, "El body no tiene campos para actualizar");
  }
  // Solo se validan los campos que vienen: PUT es una actualización parcial
  const invalid = fields.filter(
    (field) => !FIELD_CHECKS[field](updatedData[field]),
  );
  if (invalid.length > 0) {
    throw httpError(400, `Campos con tipo inválido: ${invalid.join(", ")}`);
  }

  // Solo se pasan los campos conocidos: el id nunca se toca
  const changes = Object.fromEntries(
    fields.map((field) => [field, updatedData[field]]),
  );
  const service = await servicesRepository.update(id, changes);
  if (!service) throw httpError(404, "Servicio no encontrado");
  return service;
};

export const deleteService = async (id) => {
  const service = await servicesRepository.delete(id);
  if (!service) throw httpError(404, "Servicio no encontrado");
  return service;
};
