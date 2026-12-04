import * as servicesService from "../services/services.service.js";

export const getServicesView = async (req, res) => {
  // Sin filtros: la vista lista todos los servicios, disponibles o no
  const services = await servicesService.getServices();
  res.status(200).render("services", { title: "Servicios", services });
};

export const getAvailabilityView = async (req, res) => {
  // "true" y "false" como string: es el mismo filtro que ?available= de la API
  const available = await servicesService.getServices({ available: "true" });
  const unavailable = await servicesService.getServices({ available: "false" });
  res.status(200).render("availability", {
    title: "Disponibilidad",
    available,
    unavailable,
  });
};
