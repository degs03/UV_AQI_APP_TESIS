import { Response } from "express";
import { prisma } from "../../lib/prisma";
import { AuthRequest } from "../../middleware/authMiddleware";

export const listUsers = async (_req: AuthRequest, res: Response) => {
  try {
    const users = await prisma.user.findMany({
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        createdAt: true,
        updatedAt: true,
      },
      orderBy: { createdAt: "desc" },
    });

    res.json({ success: true, data: users });
  } catch (error) {
    console.error("[admin/listUsers]", error);
    res.status(500).json({ success: false, message: "Error al listar usuarios" });
  }
};

export const updateUserRole = async (req: AuthRequest, res: Response) => {
  try {
    const id = Number(req.params.id);
    const { role } = req.body as { role?: string };

    if (!id || isNaN(id)) {
      return res.status(400).json({ success: false, message: "ID inválido" });
    }

    if (role !== "USER" && role !== "ADMIN") {
      return res
        .status(400)
        .json({ success: false, message: "Rol inválido (USER | ADMIN)" });
    }

    if (req.user?.userId === id) {
      return res.status(400).json({
        success: false,
        message: "No podés cambiar tu propio rol",
      });
    }

    const user = await prisma.user.update({
      where: { id },
      data: { role },
      select: { id: true, email: true, role: true },
    });

    res.json({ success: true, data: user });
  } catch (error: any) {
    if (error?.code === "P2025") {
      return res
        .status(404)
        .json({ success: false, message: "Usuario no encontrado" });
    }
    console.error("[admin/updateUserRole]", error);
    res
      .status(500)
      .json({ success: false, message: "Error al actualizar rol" });
  }
};

export const deleteUser = async (req: AuthRequest, res: Response) => {
  try {
    const id = Number(req.params.id);

    if (!id || isNaN(id)) {
      return res.status(400).json({ success: false, message: "ID inválido" });
    }

    if (req.user?.userId === id) {
      return res.status(400).json({
        success: false,
        message: "No podés eliminar tu propia cuenta",
      });
    }

    await prisma.user.delete({ where: { id } });
    res.json({ success: true, message: "Usuario eliminado" });
  } catch (error: any) {
    if (error?.code === "P2025") {
      return res
        .status(404)
        .json({ success: false, message: "Usuario no encontrado" });
    }
    console.error("[admin/deleteUser]", error);
    res
      .status(500)
      .json({ success: false, message: "Error al eliminar usuario" });
  }
};
