import servicesRepository from "../repositories/services.repository.js";

// Error con status: el middleware de app.js lo responde con ese status y su mensaje
const httpError = (status, message) =>
  Object.assign(new Error(message), { status });

// Listado completo sin filtros: lo usan las vistas y el evento services:updated
export const getServices = () => servicesRepository.getAll();

export const getServicesPage = async (query) => {
  // Llega validada por servicesQuerySchema: page y limit ya son números
  const { services, total } = await servicesRepository.getPage(query);
  const { page, limit } = query;
  const totalPages = Math.ceil(total / limit);
  return {
    services,
    total,
    page,
    limit,
    totalPages,
    // Una página fuera de rango responde vacía, con hasPrevPage en true
    hasPrevPage: page > 1,
    hasNextPage: page < totalPages,
  };
};

export const getServiceById = async (id) => {
  const service = await servicesRepository.getById(id);
  if (!service) throw httpError(404, "Servicio no encontrado");
  return service;
};

export const createService = async (serviceData) => {
  // Llega validado por createServiceSchema; se arma el objeto campo por campo
  // para que un id u otro campo extra nunca llegue a la base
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
  // updateServiceSchema ya dejó solo campos conocidos y válidos, al menos uno
  const service = await servicesRepository.update(id, updatedData);
  if (!service) throw httpError(404, "Servicio no encontrado");
  return service;
};

export const deleteService = async (id) => {
  const service = await servicesRepository.delete(id);
  if (!service) throw httpError(404, "Servicio no encontrado");
  return service;
};
