import * as servicesService from "../services/services.service.js";

export const getServicesView = async (req, res) => {
  // Sin filtros: la vista lista todos los servicios, disponibles o no
  const services = await servicesService.getServices();
  res.status(200).render("services", { title: "Servicios", services });
};
