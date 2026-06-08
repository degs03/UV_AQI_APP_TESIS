import { Request, Response } from "express";
import { PrismaClient } from "@prisma/client";
import jwt from "jsonwebtoken";
import { verifyGoogleToken } from "../../utils/googleAuth";

const prisma = new PrismaClient();

interface JwtPayload {
  userId: number;
  email: string;
  role: string;
}

export const googleAuth = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const { idToken } = req.body;

    // Validar que se envió el token
    if (!idToken || typeof idToken !== "string") {
      res.status(400).json({
        success: false,
        message: "El token de Google es requerido",
      });
      return;
    }

    // Verificar el token con Google
    const googleUser = await verifyGoogleToken(idToken);

    if (!googleUser) {
      res.status(401).json({
        success: false,
        message: "Token de Google inválido o expirado",
      });
      return;
    }

    const { email, googleId, name } = googleUser;
    const normalizedEmail = email.toLowerCase().trim();

    // Buscar usuario existente por email
    let user = await prisma.user.findUnique({
      where: { email: normalizedEmail },
    });

    if (user) {
      // Usuario existe
      if (user.googleId && user.googleId !== googleId) {
        // GoogleId no coincide - posible intento de suplantación
        res.status(401).json({
          success: false,
          message: "Error de autenticación. Contacta soporte.",
        });
        return;
      }

      if (!user.googleId) {
        // Usuario existe sin googleId -> vincular cuenta
        user = await prisma.user.update({
          where: { id: user.id },
          data: { googleId },
        });
      }
    } else {
      // Usuario no existe -> crear nuevo
      user = await prisma.user.create({
        data: {
          email: normalizedEmail,
          name: name || null,
          googleId,
          password: null, // Sin password para cuentas Google
          role: "USER",
        },
      });
    }

    // Generar JWT (mismo formato que login manual)
    const tokenPayload: JwtPayload = {
      userId: user.id,
      email: user.email,
      role: user.role,
    };

    const token = jwt.sign(tokenPayload, process.env.JWT_SECRET as string, {
      expiresIn: "7d",
    });

    const refreshToken = jwt.sign(
      { userId: user.id },
      process.env.JWT_REFRESH_SECRET as string,
      { expiresIn: "30d" }
    );

    // Respuesta exitosa (mismo formato que login manual)
    res.status(200).json({
      success: true,
      message: "Autenticación con Google exitosa",
      data: {
        user: {
          id: user.id,
          name: user.name,
          email: user.email,
          role: user.role,
        },
        token,
        refreshToken,
      },
    });
  } catch (error) {
    console.error("Error en googleAuth:", error);
    res.status(500).json({
      success: false,
      message: "Error interno del servidor",
    });
  }
};
