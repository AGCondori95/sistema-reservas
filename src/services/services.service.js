import servicesRepository from "../repositories/services.repository.js";

// Error con status: el middleware de app.js lo responde con ese status y su mensaje
const httpError = (status, message) =>
  Object.assign(new Error(message), { status });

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
