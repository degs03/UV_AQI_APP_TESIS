import { Response } from "express";
import { prisma } from "../../lib/prisma";
import { AuthRequest } from "../../middleware/authMiddleware";

export const listLogs = async (req: AuthRequest, res: Response) => {
  try {
    const limit = Math.min(Number(req.query.limit) || 100, 500);
    const offset = Number(req.query.offset) || 0;

    const [logs, total] = await Promise.all([
      prisma.log.findMany({
        take: limit,
        skip: offset,
        orderBy: { timestamp: "desc" },
        include: {
          user: { select: { id: true, email: true, role: true } },
        },
      }),
      prisma.log.count(),
    ]);

    res.json({
      success: true,
      data: logs,
      pagination: { total, limit, offset },
    });
  } catch (error) {
    console.error("[admin/listLogs]", error);
    res
      .status(500)
      .json({ success: false, message: "Error al listar logs" });
  }
};
