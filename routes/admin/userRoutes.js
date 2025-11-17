import express from "express";
import { authenticate, authorizeAdmin } from "../../middlewares/auth.js";
import {
  getAllUsers,
  getUserById,
  createUser,
  updateUser,
  deleteUser,
  approveUser,
} from "../../controllers/admin/userController.js";


const router = express.Router();

// GET /api/users?page=1&limit=10&role=teacher
router.get("/", getAllUsers);

// GET /api/users/:id
router.get("/:id", getUserById);

// POST /api/users (admin only)
router.post("/", authenticate, authorizeAdmin, createUser);

// PUT /api/users/:id (admin only)
router.put("/:id", authenticate, authorizeAdmin, updateUser);

// DELETE /api/users/:id (admin only)
router.delete("/:id", authenticate, authorizeAdmin, deleteUser);

// APPROVE /api/users/:id/approve (admin only)
router.put("/:id/approve", authenticate, authorizeAdmin, approveUser);

export default router;
