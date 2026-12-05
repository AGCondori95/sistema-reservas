import * as servicesService from "../services/services.service.js";

export const getServicesView = async (req, res) => {
  // Sin filtros: la vista lista todos los servicios, disponibles o no
  const services = await servicesService.getServices();
  res.status(200).render("services", { title: "Servicios", services });
};

export const getAvailabilityView = async (req, res) => {
  // Una sola consulta y se separa en memoria, igual que socket.js en el cliente
  const services = await servicesService.getServices();
  res.status(200).render("availability", {
    title: "Disponibilidad",
    available: services.filter((service) => service.available),
    unavailable: services.filter((service) => !service.available),
  });
};
