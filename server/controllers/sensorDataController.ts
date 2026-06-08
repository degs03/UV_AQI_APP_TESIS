import { Request, Response } from "express";
import { prisma } from "../lib/prisma";
import {
  guvaVoltageToUVIndex,
  guvaAdcToUVIndex,
} from "../utils/uv.normalize";

/**
 * Ingesta de una lectura de sensor.
 *
 * El dispositivo (GUVA-S12SD) puede enviar el UV de tres formas, en orden de
 * preferencia:
 *   1. `adc`        → lectura cruda del ADC; el servidor la normaliza.
 *   2. `voltageMv`  → tensión de salida del sensor en mV; el servidor la normaliza.
 *   3. `UV`         → índice UV ya calculado en el firmware (sin normalizar aquí).
 *
 * POST /api/sensors/data
 * Headers: X-API-Key: <SENSOR_INGEST_KEY>
 * Body: {
 *   sensorId: number,
 *   adc?: number, adcMax?: number, vrefMv?: number,
 *   voltageMv?: number,
 *   UV?: number,
 *   AQI?: number,
 *   timestamp?: string
 * }
 */
export const ingestSensorData = async (req: Request, res: Response) => {
  try {
    const { sensorId, adc, adcMax, vrefMv, voltageMv, UV, AQI, timestamp } =
      req.body;

    if (sensorId == null || isNaN(Number(sensorId))) {
      return res.status(400).json({
        success: false,
        message: "Campo requerido: sensorId (numérico)",
      });
    }

    // Resuelve el índice UV a partir de la señal cruda del Guva, si se envió.
    let uvValue: number | null = null;
    if (adc != null) {
      uvValue = guvaAdcToUVIndex(
        Number(adc),
        vrefMv != null ? Number(vrefMv) : undefined,
        adcMax != null ? Number(adcMax) : undefined
      );
    } else if (voltageMv != null) {
      uvValue = guvaVoltageToUVIndex(Number(voltageMv));
    } else if (UV != null) {
      uvValue = Number(UV);
    }

    if (uvValue == null && AQI == null) {
      return res.status(400).json({
        success: false,
        message: "Debe enviar al menos un valor de UV (adc/voltageMv/UV) o AQI",
      });
    }

    const aqiValue = AQI != null ? Number(AQI) : null;

    if (uvValue != null && (isNaN(uvValue) || uvValue < 0)) {
      return res
        .status(400)
        .json({ success: false, message: "UV inválido" });
    }
    if (aqiValue != null && (isNaN(aqiValue) || aqiValue < 0)) {
      return res
        .status(400)
        .json({ success: false, message: "AQI inválido" });
    }

    const sensor = await prisma.sensor.findUnique({
      where: { id: Number(sensorId) },
    });

    if (!sensor) {
      return res
        .status(404)
        .json({ success: false, message: "Sensor no encontrado" });
    }

    const reading = await prisma.sensorData.create({
      data: {
        sensorId: Number(sensorId),
        UV: uvValue,
        AQI: aqiValue,
        ...(timestamp ? { timestamp: new Date(timestamp) } : {}),
      },
    });

    return res.status(201).json({ success: true, data: reading });
  } catch (error) {
    console.error("[ingestSensorData]", error);
    return res
      .status(500)
      .json({ success: false, message: "Error al guardar la lectura" });
  }
};
