import express from "express";
import ServiceManager, { REQUIRED_FIELDS } from "../managers/ServiceManager.js";
import {
  createService,
  getServiceById,
  getServices,
  updateService,
} from "../controllers/services.controller.js";

const router = express.Router();

// URL relativa a este archivo: funciona sin importar desde dónde se corra node
const manager = new ServiceManager(
  new URL("../data/services.json", import.meta.url),
);

router.get("/", getServices);

router.get("/:sid", getServiceById);

router.post("/", createService);

router.put("/:sid", updateService);

router.delete("/:sid", async (req, res) => {
  const service = await manager.deleteService(Number(req.params.sid));
  if (!service) {
    return res.status(404).json({ error: "Servicio no encontrado" });
  }
  res.status(200).json(service);
});

export default router;
