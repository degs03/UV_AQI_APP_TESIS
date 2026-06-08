import { Response } from "express";
import { prisma } from "../../lib/prisma";
import { AuthRequest } from "../../middleware/authMiddleware";

export const listSensors = async (_req: AuthRequest, res: Response) => {
  try {
    const sensors = await prisma.sensor.findMany({
      include: { zone: { select: { id: true, name: true } } },
      orderBy: { id: "asc" },
    });
    res.json({ success: true, data: sensors });
  } catch (error) {
    console.error("[admin/listSensors]", error);
    res
      .status(500)
      .json({ success: false, message: "Error al listar sensores" });
  }
};

export const createSensor = async (req: AuthRequest, res: Response) => {
  try {
    const { name, type, location, latitude, longitude, zoneId } = req.body;

    if (!name || !type || !location || latitude == null || longitude == null) {
      return res.status(400).json({
        success: false,
        message: "Campos requeridos: name, type, location, latitude, longitude",
      });
    }

    const sensor = await prisma.sensor.create({
      data: {
        name: String(name),
        type: String(type),
        location: String(location),
        latitude: Number(latitude),
        longitude: Number(longitude),
        zoneId: zoneId ? Number(zoneId) : null,
      },
    });

    res.status(201).json({ success: true, data: sensor });
  } catch (error) {
    console.error("[admin/createSensor]", error);
    res
      .status(500)
      .json({ success: false, message: "Error al crear sensor" });
  }
};

export const updateSensor = async (req: AuthRequest, res: Response) => {
  try {
    const id = Number(req.params.id);
    if (!id || isNaN(id)) {
      return res.status(400).json({ success: false, message: "ID inválido" });
    }

    const { name, type, location, latitude, longitude, zoneId } = req.body;

    const sensor = await prisma.sensor.update({
      where: { id },
      data: {
        ...(name !== undefined && { name: String(name) }),
        ...(type !== undefined && { type: String(type) }),
        ...(location !== undefined && { location: String(location) }),
        ...(latitude !== undefined && { latitude: Number(latitude) }),
        ...(longitude !== undefined && { longitude: Number(longitude) }),
        ...(zoneId !== undefined && {
          zoneId: zoneId === null ? null : Number(zoneId),
        }),
      },
    });

    res.json({ success: true, data: sensor });
  } catch (error: any) {
    if (error?.code === "P2025") {
      return res
        .status(404)
        .json({ success: false, message: "Sensor no encontrado" });
    }
    console.error("[admin/updateSensor]", error);
    res
      .status(500)
      .json({ success: false, message: "Error al actualizar sensor" });
  }
};

export const deleteSensor = async (req: AuthRequest, res: Response) => {
  try {
    const id = Number(req.params.id);
    if (!id || isNaN(id)) {
      return res.status(400).json({ success: false, message: "ID inválido" });
    }

    await prisma.sensor.delete({ where: { id } });
    res.json({ success: true, message: "Sensor eliminado" });
  } catch (error: any) {
    if (error?.code === "P2025") {
      return res
        .status(404)
        .json({ success: false, message: "Sensor no encontrado" });
    }
    console.error("[admin/deleteSensor]", error);
    res
      .status(500)
      .json({ success: false, message: "Error al eliminar sensor" });
  }
};
