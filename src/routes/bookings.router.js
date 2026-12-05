import express from "express";
import {
  addServiceToBooking,
  createBooking,
  getBookingById,
} from "../controllers/bookings.controller.js";
import { validate } from "../middlewares/validate.middleware.js";
import {
  bookingServiceParamsSchema,
  createBookingSchema,
} from "../schemas/bookings.schema.js";

const router = express.Router();

router.post("/", validate(createBookingSchema), createBooking);
router.get("/:bid", getBookingById);
router.post(
  "/:bid/services/:sid",
  validate(bookingServiceParamsSchema, "params"),
  addServiceToBooking,
);

export default router;
