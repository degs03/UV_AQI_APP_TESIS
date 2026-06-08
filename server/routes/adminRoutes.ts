import { Router } from "express";
import { authMiddleware, adminMiddleware } from "../middleware/authMiddleware";
import {
  listUsers,
  updateUserRole,
  deleteUser,
} from "../controllers/admin/usersAdminController";
import {
  listSensors,
  createSensor,
  updateSensor,
  deleteSensor,
} from "../controllers/admin/sensorsAdminController";
import { listLogs } from "../controllers/admin/logsAdminController";

const router = Router();

router.use(authMiddleware, adminMiddleware);

router.get("/users", listUsers);
router.patch("/users/:id/role", updateUserRole);
router.delete("/users/:id", deleteUser);

router.get("/sensors", listSensors);
router.post("/sensors", createSensor);
router.patch("/sensors/:id", updateSensor);
router.delete("/sensors/:id", deleteSensor);

router.get("/logs", listLogs);

export default router;
