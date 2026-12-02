import express from "express";
import servicesRouter from "./routes/services.router.js";

const app = express();

// Necesario para leer req.body en POST y PUT
app.use(express.json());
app.use("/api/services", servicesRouter);

export default app;
