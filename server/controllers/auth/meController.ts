import { Request, Response } from "express";
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

export const getMe = async (req: Request, res: Response) => {
  try {
    // @ts-ignore
    const { user } = req;
    console.log("[getMe] user in req:", user);
    if (!user) {
      return res.status(401).json({
        success: false,
        message: "No autenticado",
      });
    }

    const dbUser = await prisma.user.findUnique({
      where: { id: user.userId },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        createdAt: true,
      },
    });

    if (!dbUser) {
      return res.status(404).json({
        success: false,
        message: "Usuario no encontrado",
      });
    }

    res.status(200).json({
      success: true,
      user: dbUser,
    });
  } catch (error) {
    console.error("Error en getMe:", error);
    res.status(500).json({
      success: false,
      message: "Error interno del servidor",
    });
  }
};
