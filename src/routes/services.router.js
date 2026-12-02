import express from "express";
import ServiceManager, { REQUIRED_FIELDS } from "../managers/ServiceManager.js";
import { getServices } from "../controllers/services.controller.js";

const router = express.Router();

// URL relativa a este archivo: funciona sin importar desde dónde se corra node
const manager = new ServiceManager(
  new URL("../data/services.json", import.meta.url),
);

router.get("/", getServices);

router.get("/:sid", async (req, res) => {
  // req.params llega como string y el id del manager es un número
  const service = await manager.getServiceById(Number(req.params.sid));
  if (!service) {
    return res.status(404).json({ error: "Servicio no encontrado" });
  }
  res.status(200).json(service);
});

router.post("/", async (req, res) => {
  try {
    // El manager arma el servicio campo por campo: un id en el body se ignora
    const service = await manager.addService(req.body);
    res.status(201).json(service);
  } catch (error) {
    // Solo la validación es 400; otro error (JSON corrupto, disco) sigue como 500
    const isValidation =
      error.message.startsWith("Faltan campos") ||
      error.message.startsWith("Campos con tipo inválido");
    if (!isValidation) throw error;
    res.status(400).json({ error: error.message });
  }
});

router.put("/:sid", async (req, res) => {
  // Body vacío, ausente o solo con id/campos desconocidos: nada que actualizar
  if (!REQUIRED_FIELDS.some((field) => req.body?.[field] !== undefined)) {
    return res.status(400).json({
      error: "El body no tiene campos para actualizar",
    });
  }
  try {
    // El manager solo copia los campos conocidos: el id del body se ignora
    const service = await manager.updateService(
      Number(req.params.sid),
      req.body,
    );
    if (!service) {
      return res.status(404).json({ error: "Servicio no encontrado" });
    }
    res.status(200).json(service);
  } catch (error) {
    // Solo la validación de tipos es 400; otro error sigue como 500
    if (!error.message.startsWith("Campos con tipo inválido")) throw error;
    res.status(400).json({ error: error.message });
  }
});

router.delete("/:sid", async (req, res) => {
  const service = await manager.deleteService(Number(req.params.sid));
  if (!service) {
    return res.status(404).json({ error: "Servicio no encontrado" });
  }
  res.status(200).json(service);
});

export default router;
