import { OAuth2Client, TokenPayload } from "google-auth-library";

const WEB_CLIENT_ID = process.env.GOOGLE_WEB_CLIENT_ID;

const client = new OAuth2Client(WEB_CLIENT_ID);

export interface GoogleUserInfo {
  email: string;
  googleId: string;
  name?: string;
  picture?: string;
  emailVerified?: boolean;
}

export const verifyGoogleToken = async (
  idToken: string
): Promise<GoogleUserInfo | null> => {
  try {
    if (!WEB_CLIENT_ID) {
      console.error("GOOGLE_WEB_CLIENT_ID no está configurado");
      return null;
    }

    const ticket = await client.verifyIdToken({
      idToken,
      audience: WEB_CLIENT_ID,
    });

    const payload: TokenPayload | undefined = ticket.getPayload();

    if (!payload || !payload.email || !payload.sub) {
      console.error("Payload de Google inválido");
      return null;
    }

    return {
      email: payload.email,
      googleId: payload.sub,
      name: payload.name,
      picture: payload.picture,
      emailVerified: payload.email_verified,
    };
  } catch (error) {
    console.error("Error verificando token de Google:", error);
    return null;
  }
};