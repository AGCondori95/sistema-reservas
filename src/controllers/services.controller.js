import ServiceManager from "../managers/ServiceManager.js";
import * as servicesService from "../services/services.service.js";

// URL relativa a este archivo: funciona sin importar desde dónde se corra node
const manager = new ServiceManager(
  new URL("../data/services.json", import.meta.url),
);

export const getServices = async (req, res) => {
  // El service filtra por category y available; el resto de la query se ignora
  const services = await servicesService.getServices(req.query);
  res.status(200).json(services);
};

export const getServiceById = async (req, res) => {
  // req.params llega como string y el id del service es un número
  const service = await servicesService.getServiceById(Number(req.params.sid));
  res.status(200).json(service);
};

export const createService = async (req, res) => {
  // El service arma el servicio campo por campo: un id en el body se ignora.
  // Si la validación falla, lanza un error con status 400 que responde app.js
  const service = await servicesService.createService(req.body);
  res.status(201).json(service);
};

export const updateService = async (req, res) => {
  // Un id en el body se ignora; los errores 400 y 404 los lanza el service
  const service = await servicesService.updateService(
    Number(req.params.sid),
    req.body,
  );
  res.status(200).json(service);
};

export const deleteService = async (req, res) => {
  const service = await manager.deleteService(Number(req.params.sid));
  if (!service) {
    return res.status(404).json({ error: "Servicio no encontrado" });
  }
  res.status(200).json(service);
};
