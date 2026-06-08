import { Request, Response } from "express";
import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";
import { sendPasswordResetEmail } from "../../utils/mailer";

const prisma = new PrismaClient();

interface ForgotPasswordRequest {
  email: string;
}

const SALT_ROUNDS = 10;
const CODE_EXPIRY_MINUTES = 10;

/**
 * Genera un código numérico de 6 dígitos
 */
const generateResetCode = (): string => {
  return Math.floor(100000 + Math.random() * 900000).toString();
};

export const forgotPassword = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const { email }: ForgotPasswordRequest = req.body;

    // Validación del email
    if (!email) {
      res.status(400).json({
        success: false,
        message: "El email es requerido",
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

    const normalizedEmail = email.toLowerCase().trim();

    // Por seguridad, siempre respondemos con éxito
    // Esto previene enumeración de usuarios
    const successResponse = {
      success: true,
      message:
        "Si el email está registrado, recibirás un código de recuperación",
    };

    // Buscar usuario por email
    const user = await prisma.user.findUnique({
      where: { email: normalizedEmail },
    });

    // Si no existe el usuario, responder igual (seguridad)
    if (!user) {
      res.status(200).json(successResponse);
      return;
    }

    // Generar código de 6 dígitos
    const resetCode = generateResetCode();

    // Hashear el código antes de guardar (seguridad)
    const hashedCode = await bcrypt.hash(resetCode, SALT_ROUNDS);

    // El código expira en 10 minutos
    const expiryDate = new Date(Date.now() + CODE_EXPIRY_MINUTES * 60 * 1000);

    // Guardar código hasheado y expiración en la base de datos
    await prisma.user.update({
      where: { id: user.id },
      data: {
        resetPasswordToken: hashedCode,
        resetPasswordTokenExpiry: expiryDate,
      },
    });

    // Enviar email con el código (código en texto plano)
    try {
      await sendPasswordResetEmail(user.email, resetCode);
    } catch (emailError) {
      console.error("Error enviando email de recuperación:", emailError);
      // Limpiar tokens si falla el envío
      await prisma.user.update({
        where: { id: user.id },
        data: {
          resetPasswordToken: null,
          resetPasswordTokenExpiry: null,
        },
      });
      res.status(500).json({
        success: false,
        message:
          "Error al enviar el email de recuperación. Intenta nuevamente.",
      });
      return;
    }

    res.status(200).json(successResponse);
  } catch (error) {
    console.error("Error en forgotPassword:", error);
    res.status(500).json({
      success: false,
      message: "Error interno del servidor",
    });
  }
};

export const verifyResetCode = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const { email, code } = req.body;

    if (!email || !code) {
      res.status(400).json({
        success: false,
        message: "Email y código son requeridos",
      });
      return;
    }

    // Validar que el código tenga 6 dígitos
    if (!/^\d{6}$/.test(code)) {
      res.status(400).json({
        success: false,
        message: "El código debe tener 6 dígitos",
      });
      return;
    }

    const normalizedEmail = email.toLowerCase().trim();

    const user = await prisma.user.findUnique({
      where: { email: normalizedEmail },
    });

    if (!user) {
      res.status(400).json({
        success: false,
        message: "Código inválido o expirado",
      });
      return;
    }

    // Verificar si hay un código de reset activo
    if (!user.resetPasswordToken || !user.resetPasswordTokenExpiry) {
      res.status(400).json({
        success: false,
        message:
          "No hay una solicitud de recuperación activa. Solicita un nuevo código.",
      });
      return;
    }

    // Verificar si el código ha expirado
    if (user.resetPasswordTokenExpiry < new Date()) {
      // Limpiar código expirado
      await prisma.user.update({
        where: { id: user.id },
        data: {
          resetPasswordToken: null,
          resetPasswordTokenExpiry: null,
        },
      });

      res.status(400).json({
        success: false,
        message: "El código ha expirado. Solicita uno nuevo.",
      });
      return;
    }

    // Verificar el código usando bcrypt
    const isCodeValid = await bcrypt.compare(code, user.resetPasswordToken);

    if (!isCodeValid) {
      res.status(400).json({
        success: false,
        message: "Código incorrecto",
      });
      return;
    }

    res.status(200).json({
      success: true,
      message: "Código verificado correctamente. Puedes cambiar tu contraseña.",
    });
  } catch (error) {
    console.error("Error en verifyResetCode:", error);
    res.status(500).json({
      success: false,
      message: "Error interno del servidor",
    });
  }
};
