import ServiceManager from "../managers/ServiceManager.js";

// URL relativa a este archivo: funciona sin importar desde dónde se corra node
const manager = new ServiceManager(
  new URL("../data/services.json", import.meta.url),
);

export const getServices = async (req, res) => {
  // El manager filtra por category y available; el resto de la query se ignora
  const services = await manager.getServices(req.query);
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
