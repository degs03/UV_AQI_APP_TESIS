import { Router } from "express";
import {
  login,
  refreshToken,
  logout,
} from "../controllers/auth/loginController";
import { register } from "../controllers/auth/registerController";
import {
  forgotPassword,
  verifyResetCode,
} from "../controllers/auth/forgotController";
import { resetPassword } from "../controllers/auth/resetController";
import { googleAuth } from "../controllers/auth/googleAuthController";
import { getMe } from "../controllers/auth/meController";
import { getSettings, updateSettings } from "../controllers/userController";
import { authMiddleware } from "../middleware/authMiddleware";

const router = Router();

// Rutas públicas
router.post("/login", login);
router.post("/register", register);
router.post("/google", googleAuth);
router.post("/forgot-password", forgotPassword);
router.post("/verify-reset-code", verifyResetCode);
router.post("/reset-password", resetPassword);
router.post("/refresh-token", refreshToken);


// Rutas protegidas
router.post("/logout", authMiddleware, logout);
router.get("/me", authMiddleware, getMe);
router.get("/settings", authMiddleware, getSettings);
router.put("/settings", authMiddleware, updateSettings);

export default router;
