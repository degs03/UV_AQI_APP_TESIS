import { Request, Response } from "express";
import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";

const prisma = new PrismaClient();

interface LoginRequest {
  email: string;
  password: string;
}

interface JwtPayload {
  userId: number;
  email: string;
  role: string;
}

export const login = async (req: Request, res: Response): Promise<void> => {
  try {
    const { email, password }: LoginRequest = req.body;

    // Validación de campos requeridos
    if (!email || !password) {
      res.status(400).json({
        success: false,
        message: "Email y contraseña son requeridos",
      });
      return;
    }

    // Validar formato de email
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      res.status(400).json({
        success: false,
        message: "El formato del email no es válido",
      });
      return;
    }

    // Buscar usuario por email
    const user = await prisma.user.findUnique({
      where: { email: email.toLowerCase().trim() },
    });

    if (!user) {
      res.status(401).json({
        success: false,
        message: "Credenciales inválidas",
      });
      return;
    }

    // Verificar si el usuario tiene contraseña (cuenta con password)
    // Si no tiene password, es cuenta de Google
    if (!user.password) {
      res.status(401).json({
        success: false,
        message:
          "Esta cuenta fue creada con Google. Por favor, inicia sesión con Google.",
      });
      return;
    }

    // Comparar contraseñas
    const isPasswordValid = await bcrypt.compare(password, user.password);

    if (!isPasswordValid) {
      res.status(401).json({
        success: false,
        message: "Credenciales inválidas",
      });
      return;
    }

    // Generar JWT token
    const tokenPayload: JwtPayload = {
      userId: user.id,
      email: user.email,
      role: user.role,
    };

    const token = jwt.sign(tokenPayload, process.env.JWT_SECRET as string, {
      expiresIn: "7d",
    });

    // Generar refresh token
    const refreshToken = jwt.sign(
      { userId: user.id },
      process.env.JWT_REFRESH_SECRET as string,
      { expiresIn: "30d" }
    );

    // Respuesta exitosa (sin incluir la contraseña ni datos sensibles)
    res.status(200).json({
      success: true,
      message: "Inicio de sesión exitoso",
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
    console.error("Error en login:", error);
    res.status(500).json({
      success: false,
      message: "Error interno del servidor",
    });
  }
};

export const refreshToken = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const { refreshToken } = req.body;

    if (!refreshToken) {
      res.status(400).json({
        success: false,
        message: "Refresh token es requerido",
      });
      return;
    }

    // Verificar refresh token
    const decoded = jwt.verify(
      refreshToken,
      process.env.JWT_REFRESH_SECRET as string
    ) as { userId: number };

    // Buscar usuario
    const user = await prisma.user.findUnique({
      where: { id: decoded.userId },
    });

    if (!user) {
      res.status(401).json({
        success: false,
        message: "Token inválido",
      });
      return;
    }

    // Generar nuevo access token
    const tokenPayload: JwtPayload = {
      userId: user.id,
      email: user.email,
      role: user.role,
    };

    const newToken = jwt.sign(tokenPayload, process.env.JWT_SECRET as string, {
      expiresIn: "7d",
    });

    res.status(200).json({
      success: true,
      data: { token: newToken },
    });
  } catch (error) {
    console.error("Error en refreshToken:", error);
    res.status(401).json({
      success: false,
      message: "Token inválido o expirado",
    });
  }
};

export const logout = async (_req: Request, res: Response): Promise<void> => {
  try {
    // En una implementación con blacklist, aquí invalidarías el token
    res.status(200).json({
      success: true,
      message: "Sesión cerrada exitosamente",
    });
  } catch (error) {
    console.error("Error en logout:", error);
    res.status(500).json({
      success: false,
      message: "Error interno del servidor",
    });
  }
};
