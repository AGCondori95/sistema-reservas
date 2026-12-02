import express from "express";
import ServiceManager from "../managers/ServiceManager.js";

const router = express.Router();

// URL relativa a este archivo: funciona sin importar desde dónde se corra node
const manager = new ServiceManager(
  new URL("../data/services.json", import.meta.url),
);

router.get("/", async (req, res) => {
  const { category, available } = req.query;
  let services = await manager.getServices();

  // Los valores de req.query llegan como strings
  if (category !== undefined) {
    // Sin distinguir mayúsculas: ?category=estética coincide con "Estética"
    const wanted = String(category).toLowerCase();
    services = services.filter(
      (service) => service.category.toLowerCase() === wanted,
    );
  }
  if (available !== undefined) {
    const wanted = available === "true";
    services = services.filter((service) => service.available === wanted);
  }

  res.status(200).json(services);
});

router.get("/:sid", async (req, res) => {
  // req.params llega como string y el id del manager es un número
  const service = await manager.getServiceById(Number(req.params.sid));
  if (!service) {
    return res.status(404).json({ error: "Servicio no encontrado" });
  }
  res.status(200).json(service);
});

export default router;
