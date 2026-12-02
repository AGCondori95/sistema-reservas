import express from "express";
import {
  addServiceToBooking,
  createBooking,
  getBookingById,
} from "../controllers/bookings.controller.js";

const router = express.Router();

router.post("/", createBooking);
router.get("/:bid", getBookingById);
router.post("/:bid/services/:sid", addServiceToBooking);

export default router;
