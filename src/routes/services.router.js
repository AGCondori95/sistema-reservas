import express from "express";
import {
  createService,
  deleteService,
  getServiceById,
  getServices,
  updateService,
} from "../controllers/services.controller.js";
import { validate } from "../middlewares/validate.middleware.js";
import {
  createServiceSchema,
  updateServiceSchema,
} from "../schemas/services.schema.js";

const router = express.Router();

router.get("/", getServices);
router.get("/:sid", getServiceById);
router.post("/", validate(createServiceSchema), createService);
router.put("/:sid", validate(updateServiceSchema), updateService);
router.delete("/:sid", deleteService);

export default router;
