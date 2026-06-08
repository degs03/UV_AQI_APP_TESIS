import nodemailer from "nodemailer";

// Configuración del transporter
const createTransporter = () => {
  return nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: parseInt(process.env.SMTP_PORT || "465"),
    secure: true, // true para 465
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS,
    },
  });
};

export const sendPasswordResetEmail = async (
  email: string,
  code: string
): Promise<void> => {
  const transporter = createTransporter();

  const mailOptions = {
    from: `"UV AQI App" <${process.env.SMTP_USER}>`,
    to: email,
    subject: "Código de recuperación de contraseña - UV AQI App",
    html: `
      <!DOCTYPE html>
      <html lang="es">
      <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>Recuperación de Contraseña</title>
      </head>
      <body style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: 0 auto; padding: 20px; background-color: #f5f5f5;">
        <div style="background: linear-gradient(135deg, #6B8E23 0%, #556B2F 100%); padding: 30px; text-align: center; border-radius: 12px 12px 0 0;">
          <h1 style="color: white; margin: 0; font-size: 24px; font-weight: 600;">UV AQI App</h1>
        </div>
        
        <div style="background-color: #ffffff; padding: 32px; border-radius: 0 0 12px 12px; box-shadow: 0 2px 8px rgba(0,0,0,0.1);">
          <h2 style="color: #333; margin-top: 0; font-size: 20px; font-weight: 600;">Recuperación de contraseña</h2>
          
          <p style="color: #555; font-size: 16px;">Recibimos una solicitud para restablecer la contraseña de tu cuenta.</p>
          
          <p style="color: #555; font-size: 16px;">Tu código de verificación es:</p>
          
          <div style="background-color: #6B8E23; color: white; font-size: 36px; font-weight: bold; text-align: center; padding: 24px; border-radius: 8px; letter-spacing: 10px; margin: 24px 0; font-family: 'Courier New', monospace;">
            ${code}
          </div>
          
          <div style="background-color: #FFF8E1; border-left: 4px solid #FFA000; padding: 12px 16px; border-radius: 4px; margin: 20px 0;">
            <p style="color: #666; font-size: 14px; margin: 0;">
              <strong>⏰ Este código expira en 10 minutos.</strong>
            </p>
          </div>
          
          <p style="color: #888; font-size: 14px;">
            Si no solicitaste restablecer tu contraseña, puedes ignorar este correo de forma segura. Tu cuenta permanecerá sin cambios.
          </p>
          
          <hr style="border: none; border-top: 1px solid #eee; margin: 24px 0;">
          
          <p style="color: #aaa; font-size: 12px; text-align: center; margin: 0;">
            Este es un correo automático, por favor no respondas a este mensaje.
            <br><br>
            © ${new Date().getFullYear()} UV AQI App. Todos los derechos reservados.
          </p>
        </div>
      </body>
      </html>
    `,
    text: `
Recuperación de contraseña - UV AQI App

Recibimos una solicitud para restablecer la contraseña de tu cuenta.

Tu código de verificación es: ${code}

Este código expira en 10 minutos.

Si no solicitaste restablecer tu contraseña, puedes ignorar este correo.

- El equipo de UV AQI App
    `,
  };

  await transporter.sendMail(mailOptions);
};
