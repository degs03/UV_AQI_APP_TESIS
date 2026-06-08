import { Request, Response } from "express";
import { prisma } from "../lib/prisma";

export const getSettings = async (req: Request, res: Response) => {
  try {

    const userId = Number(req.user.userId || req.user.id);

    console.log(`[getSettings] Consultando para UserID: ${userId}`);

    if (!userId) {
      return res
        .status(401)
        .json({ error: "Usuario no identificado en token" });
    }

    const thresholds = await prisma.thresholdUser.findMany({
      where: { userId: userId },
    });

    const uvData = thresholds.find((t) => t.type === "UV");
    const aqiData = thresholds.find((t) => t.type === "AQI");

    const notificationsOn = uvData
      ? uvData.notificationEnabled
      : aqiData
      ? aqiData.notificationEnabled
      : false;

    res.json({
      uvThreshold: uvData?.value || 8,
      aqiThreshold: aqiData?.value || 150,
      notificationsEnabled: notificationsOn,
    });
  } catch (error) {
    console.error("[ERROR getSettings]:", error);
    res.status(500).json({ error: "Error al obtener configuración" });
  }
};

export const updateSettings = async (req: Request, res: Response) => {
  try {
    console.log("[updateSettings] Body recibido:", req.body);

    const rawUserId = req.user.userId || req.user.id;
    const userId = Number(rawUserId);

    console.log(
      `[updateSettings] UserID procesado: ${userId} (Original: ${rawUserId})`
    );

    if (!userId || isNaN(userId)) {
      console.error("Error: UserID inválido");
      return res.status(401).json({ error: "ID de usuario inválido" });
    }

    const { uv, aqi, enabled } = req.body;

    await prisma.$transaction(async (tx) => {
      await tx.thresholdUser.deleteMany({
        where: {
          userId: userId,
          type: { in: ["UV", "AQI"] },
        },
      });

      await tx.thresholdUser.createMany({
        data: [
          {
            userId: userId,
            type: "UV",
            value: Number(uv),
            notificationEnabled: Boolean(enabled),
          },
          {
            userId: userId,
            type: "AQI",
            value: Number(aqi),
            notificationEnabled: Boolean(enabled),
          },
        ],
      });
    });

    console.log("[updateSettings] Guardado exitoso");
    res.json({ success: true });
  } catch (error) {
    console.error("[ERROR updateSettings]:", error);
    res.status(500).json({ error: "Error interno al guardar" });
  }
};
