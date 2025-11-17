import express from "express";
import { authenticate, authorizeAdmin } from "../../middlewares/auth.js";
import {
  listBackups,
  createBackup,
  downloadBackup,
  restoreBackup,
  listSchedules,
  createSchedule,
  deleteSchedule,
  toggleSchedule,
  runSchedule,
  listDownloadLog,
  deleteBackup,
} from "../../controllers/admin/backupController.js";

const router = express.Router();

// Backups
router.get("/", authenticate, listBackups);
router.post("/", authenticate, authorizeAdmin, createBackup);
router.get("/:id/download", authenticate, downloadBackup);
// Cho phép bất kỳ người dùng đã xác thực thực hiện phục hồi và xóa backup
router.post("/:id/restore", authenticate, restoreBackup);
router.delete("/:id", authenticate, deleteBackup);

// Schedules
router.get("/schedules", authenticate, listSchedules);
router.post("/schedules", authenticate, authorizeAdmin, createSchedule);
router.delete("/schedules/:id", authenticate, authorizeAdmin, deleteSchedule);
router.put(
  "/schedules/:id/toggle",
  authenticate,
  authorizeAdmin,
  toggleSchedule
);
router.post("/schedules/:id/run", authenticate, authorizeAdmin, runSchedule);

// Download log
router.get("/download-log", authenticate, authorizeAdmin, listDownloadLog);

export default router;
