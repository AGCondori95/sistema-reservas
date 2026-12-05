import * as servicesService from "../services/services.service.js";

// Avisa a las vistas abiertas con el listado completo, sin filtros.
// Va antes de responder: si el service lanzó un error, nunca se llega acá
const emitServices = async (req) => {
  const services = await servicesService.getServices();
  req.app.get("io").emit("services:updated", services);
};

export const getServices = async (req, res) => {
  // El service filtra por category y available; el resto de la query se ignora
  const services = await servicesService.getServices(req.query);
  res.status(200).json(services);
};

export const getServiceById = async (req, res) => {
  // El id va como string: el DAO lo valida y responde null si no es un ObjectId
  const service = await servicesService.getServiceById(req.params.sid);
  res.status(200).json(service);
};

export const createService = async (req, res) => {
  // El service arma el servicio campo por campo: un id en el body se ignora.
  // Si la validación falla, lanza un error con status 400 que responde app.js
  const service = await servicesService.createService(req.body);
  await emitServices(req);
  res.status(201).json(service);
};

export const updateService = async (req, res) => {
  // Un id en el body se ignora; los errores 400 y 404 los lanza el service
  const service = await servicesService.updateService(req.params.sid, req.body);
  await emitServices(req);
  res.status(200).json(service);
};

export const deleteService = async (req, res) => {
  const service = await servicesService.deleteService(req.params.sid);
  await emitServices(req);
  res.status(200).json(service);
};
