import express from "express";
import { authenticate, authorizeAdmin } from "../../middlewares/auth.js";
import {
  listAllocations,
  createAllocation,
  deleteAllocation,
  updateAllocation,
} from "../../controllers/admin/assetAllocationController.js";

const router = express.Router();

// GET /api/asset-allocations?asset_id=&classroom_id=
router.get("/", listAllocations);

// POST /api/asset-allocations (admin only)
router.post("/", authenticate, authorizeAdmin, createAllocation);

// PUT /api/asset-allocations/:id (admin only)
router.put("/:id", authenticate, authorizeAdmin, updateAllocation);

// DELETE /api/asset-allocations/:id (admin only)
router.delete("/:id", authenticate, authorizeAdmin, deleteAllocation);

export default router;
