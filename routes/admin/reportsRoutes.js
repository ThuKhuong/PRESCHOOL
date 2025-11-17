import express from "express";
import { authenticate } from "../../middlewares/auth.js";
import { getSummary } from "../../controllers/admin/reportsController.js";

const router = express.Router();

// GET /api/reports/summary
router.get("/summary", authenticate, getSummary);

export default router;
