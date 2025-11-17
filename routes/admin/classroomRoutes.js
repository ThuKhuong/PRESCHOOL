import express from "express";
import { authenticate, authorizeAdmin } from "../../middlewares/auth.js";
import {
  getClassrooms,
  getSchoolYears,
  createClassroom,
  updateClassroom,
  deleteClassroom,
} from "../../controllers/admin/classroomController.js";

const router = express.Router();

// GET /api/classrooms?grade=&school_year=
router.get("/", getClassrooms);

// GET /api/classrooms/years
router.get("/years", getSchoolYears);

// POST /api/classrooms (admin only)
router.post("/", authenticate, authorizeAdmin, createClassroom);

// PUT /api/classrooms/:id (admin only)
router.put("/:id", authenticate, authorizeAdmin, updateClassroom);

// DELETE /api/classrooms/:id (admin only)
router.delete("/:id", authenticate, authorizeAdmin, deleteClassroom);

export default router;
