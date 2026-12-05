import * as servicesService from "../services/services.service.js";

// Avisa a las vistas abiertas con el listado completo, sin filtros.
// Va antes de responder: si el service lanzó un error, nunca se llega acá
const emitServices = async (req) => {
  const services = await servicesService.getServices();
  req.app.get("io").emit("services:updated", services);
};

export const getServices = async (req, res) => {
  // validate(servicesQuerySchema) ya convirtió la query y completó los defaults
  const result = await servicesService.getServicesPage(req.query);
  res.status(200).json(result);
};

export const getServiceById = async (req, res) => {
  // El id va como string: el DAO lo valida y responde null si no es un ObjectId
  const service = await servicesService.getServiceById(req.params.sid);
  res.status(200).json(service);
};

export const createService = async (req, res) => {
  // validate(createServiceSchema) ya respondió 400 si el body era inválido;
  // el service arma el servicio campo por campo: un id en el body se ignora
  const service = await servicesService.createService(req.body);
  await emitServices(req);
  res.status(201).json(service);
};

export const updateService = async (req, res) => {
  // Los 400 los responde validate(updateServiceSchema); el 404, el service
  const service = await servicesService.updateService(req.params.sid, req.body);
  await emitServices(req);
  res.status(200).json(service);
};

export const deleteService = async (req, res) => {
  const service = await servicesService.deleteService(req.params.sid);
  await emitServices(req);
  res.status(200).json(service);
};
