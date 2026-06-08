import { Request, Response } from "express";
import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

interface ResetPasswordRequest {
  email: string;
  code: string;
  password: string;
  confirmPassword: string;
}

const SALT_ROUNDS = 12;

export const resetPassword = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const { email, code, password, confirmPassword }: ResetPasswordRequest =
      req.body;

    // Validación de campos requeridos
    if (!email || !code || !password || !confirmPassword) {
      res.status(400).json({
        success: false,
        message: "Todos los campos son requeridos",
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

    // Validar que las contraseñas coincidan
    if (password !== confirmPassword) {
      res.status(400).json({
        success: false,
        message: "Las contraseñas no coinciden",
      });
      return;
    }

    // Validar longitud mínima de contraseña
    if (password.length < 8) {
      res.status(400).json({
        success: false,
        message: "La contraseña debe tener al menos 8 caracteres",
      });
      return;
    }

    // Validar complejidad de contraseña
    const passwordRegex =
      /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&#])[A-Za-z\d@$!%*?&#]/;
    if (!passwordRegex.test(password)) {
      res.status(400).json({
        success: false,
        message:
          "La contraseña debe contener al menos una mayúscula, una minúscula, un número y un carácter especial (@$!%*?&#)",
      });
      return;
    }

    const normalizedEmail = email.toLowerCase().trim();

    // Buscar usuario
    const user = await prisma.user.findUnique({
      where: { email: normalizedEmail },
    });

    if (!user) {
      res.status(400).json({
        success: false,
        message: "Solicitud inválida o expirada",
      });
      return;
    }

    // Verificar que existe un token de reset
    if (!user.resetPasswordToken || !user.resetPasswordTokenExpiry) {
      res.status(400).json({
        success: false,
        message:
          "No hay una solicitud de recuperación activa. Solicita un nuevo código.",
      });
      return;
    }

    // Verificar expiración
    if (user.resetPasswordTokenExpiry < new Date()) {
      // Limpiar tokens expirados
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

    // Verificar que la nueva contraseña no sea igual a la anterior (si tiene)
    if (user.password) {
      const isSamePassword = await bcrypt.compare(password, user.password);
      if (isSamePassword) {
        res.status(400).json({
          success: false,
          message: "La nueva contraseña no puede ser igual a la anterior",
        });
        return;
      }
    }

    // Hashear nueva contraseña
    const hashedPassword = await bcrypt.hash(password, SALT_ROUNDS);

    // Actualizar contraseña y limpiar tokens de reset (un solo uso)
    await prisma.user.update({
      where: { id: user.id },
      data: {
        password: hashedPassword,
        resetPasswordToken: null,
        resetPasswordTokenExpiry: null,
      },
    });

    res.status(200).json({
      success: true,
      message:
        "Contraseña restablecida exitosamente. Ya puedes iniciar sesión.",
    });
  } catch (error) {
    console.error("Error en resetPassword:", error);
    res.status(500).json({
      success: false,
      message: "Error interno del servidor",
    });
  }
};
