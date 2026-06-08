import { Router } from "express";
import { deviceAuthMiddleware } from "../middleware/deviceAuthMiddleware";
import { ingestSensorData } from "../controllers/sensorDataController";

const router = Router();

// Ingesta de lecturas desde dispositivos físicos (autenticación por API key)
router.post("/data", deviceAuthMiddleware, ingestSensorData);

export default router;
