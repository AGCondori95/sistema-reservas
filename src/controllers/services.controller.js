import ServiceManager, { REQUIRED_FIELDS } from "../managers/ServiceManager.js";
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
  // req.params llega como string y el id del manager es un número
  const service = await manager.getServiceById(Number(req.params.sid));
  if (!service) {
    return res.status(404).json({ error: "Servicio no encontrado" });
  }
  res.status(200).json(service);
};

export const createService = async (req, res) => {
  // El manager arma el servicio campo por campo: un id en el body se ignora.
  // Si la validación falla, lanza un error con status 400 que responde app.js
  const service = await manager.addService(req.body);
  res.status(201).json(service);
};

export const updateService = async (req, res) => {
  // Body vacío, ausente o solo con id/campos desconocidos: nada que actualizar
  if (!REQUIRED_FIELDS.some((field) => req.body?.[field] !== undefined)) {
    return res.status(400).json({
      error: "El body no tiene campos para actualizar",
    });
  }
  // El manager solo copia los campos conocidos: el id del body se ignora.
  // Un tipo inválido lanza un error con status 400 que responde app.js
  const service = await manager.updateService(Number(req.params.sid), req.body);
  if (!service) {
    return res.status(404).json({ error: "Servicio no encontrado" });
  }
  res.status(200).json(service);
};

export const deleteService = async (req, res) => {
  const service = await manager.deleteService(Number(req.params.sid));
  if (!service) {
    return res.status(404).json({ error: "Servicio no encontrado" });
  }
  res.status(200).json(service);
};
