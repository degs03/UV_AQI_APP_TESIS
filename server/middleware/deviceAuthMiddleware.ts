import { Request, Response, NextFunction } from "express";

/**
 * Autentica peticiones provenientes de dispositivos físicos (sensores).
 * Los dispositivos no tienen JWT de usuario: usan una API key compartida
 * enviada en el header `X-API-Key`, validada contra SENSOR_INGEST_KEY.
 */
export const deviceAuthMiddleware = (
  req: Request,
  res: Response,
  next: NextFunction
): void => {
  const expected = process.env.SENSOR_INGEST_KEY;

  if (!expected) {
    console.error("[deviceAuth] SENSOR_INGEST_KEY no está configurada");
    res.status(500).json({
      success: false,
      message: "Ingesta de sensores no configurada en el servidor",
    });
    return;
  }

  const apiKey = req.headers["x-api-key"];

  if (!apiKey || apiKey !== expected) {
    res.status(401).json({
      success: false,
      message: "API key de dispositivo inválida o no proporcionada",
    });
    return;
  }

  next();
};
