import servicesRepository from "../repositories/services.repository.js";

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
