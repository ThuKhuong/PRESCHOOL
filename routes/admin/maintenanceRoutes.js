import express from "express";
import { authenticate, authorizeAdmin } from "../../middlewares/auth.js";
import {
  listMaintenance,
  createMaintenance,
  deleteMaintenance,
  updateMaintenance,
} from "../../controllers/admin/maintenanceController.js";

const router = express.Router();

// GET /api/maintenance?asset_id=
router.get("/", listMaintenance);

// POST /api/maintenance (admin only)
router.post("/", authenticate, authorizeAdmin, createMaintenance);

// PUT /api/maintenance/:id (admin only)
router.put("/:id", authenticate, authorizeAdmin, updateMaintenance);

// DELETE /api/maintenance/:id (admin only)
router.delete("/:id", authenticate, authorizeAdmin, deleteMaintenance);

export default router;
