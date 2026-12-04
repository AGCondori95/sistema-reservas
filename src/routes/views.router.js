import express from "express";
import { getServicesView } from "../controllers/views.controller.js";

const router = express.Router();

router.get("/services", getServicesView);

export default router;
