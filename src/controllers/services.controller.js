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
