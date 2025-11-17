import express from "express";
import { authenticate, authorizeAdmin } from "../../middlewares/auth.js";
import {
  getAssets,
  getAssetById,
  createAsset,
  updateAsset,
  deleteAsset,
  getAssetCategories,
} from "../../controllers/admin/assetController.js";

const router = express.Router();

// GET /api/assets?page=1&limit=10&category=...&status=0|1
router.get("/", getAssets);

// GET /api/assets/categories
router.get("/categories", getAssetCategories);

// GET /api/assets/:id
router.get("/:id", getAssetById);

// POST /api/assets (admin only)
router.post("/", authenticate, authorizeAdmin, createAsset);

// PUT /api/assets/:id (admin only)
router.put("/:id", authenticate, authorizeAdmin, updateAsset);

// DELETE /api/assets/:id (admin only)
router.delete("/:id", authenticate, authorizeAdmin, deleteAsset);

export default router;
