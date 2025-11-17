import express from "express";
import { authenticate, authorizeRoles } from "../../middlewares/auth.js";
import {
  getAssignedClassrooms,
  getTodayTasks,
  markAttendance,
  markAllAttendance,
  getRoster,
  getChildQuickDetail,
  getAttendanceList,
  uploadAttendanceProof,
  createActivityPlan,
  updateActivityPlan,
  listActivitiesForClass,
  setActivityParticipation,
  getActivityParticipationList,
  uploadActivityPhoto,
  listActivityPhotos,
  sendParentNotifications,
} from "../../controllers/teacher/teacherController.js";

const router = express.Router();

// Mount check
router.get("/ping", (req, res) => res.json({ ok: true }));

// Assigned classrooms for current teacher
router.get(
  "/assigned-classrooms",
  authenticate,
  authorizeRoles("teacher"),
  getAssignedClassrooms
);

// Today tasks summary per assigned class
router.get(
  "/today-tasks",
  authenticate,
  authorizeRoles("teacher"),
  getTodayTasks
);

// Quick attendance marking
router.post(
  "/attendance/mark",
  authenticate,
  authorizeRoles("teacher"),
  markAttendance
);
router.post(
  "/attendance/mark-all",
  authenticate,
  authorizeRoles("teacher"),
  markAllAttendance
);
router.get(
  "/attendance/:classroomId",
  authenticate,
  authorizeRoles("teacher"),
  getAttendanceList
);
router.post(
  "/attendance/upload-proof",
  authenticate,
  authorizeRoles("teacher"),
  uploadAttendanceProof
);

// Activities
router.post(
  "/activities",
  authenticate,
  authorizeRoles("teacher"),
  createActivityPlan
);
router.put(
  "/activities/:id",
  authenticate,
  authorizeRoles("teacher"),
  updateActivityPlan
);
router.get(
  "/activities",
  authenticate,
  authorizeRoles("teacher"),
  listActivitiesForClass
);
router.get(
  "/activities/:id/participation",
  authenticate,
  authorizeRoles("teacher"),
  getActivityParticipationList
);
router.post(
  "/activities/:id/participation",
  authenticate,
  authorizeRoles("teacher"),
  setActivityParticipation
);
router.post(
  "/activities/:id/upload-photo",
  authenticate,
  authorizeRoles("teacher"),
  uploadActivityPhoto
);
router.get(
  "/activities/:id/photos",
  authenticate,
  authorizeRoles("teacher"),
  listActivityPhotos
);

// Class roster and child quick detail
router.get(
  "/roster/:classroomId",
  authenticate,
  authorizeRoles("teacher"),
  getRoster
);
router.get(
  "/roster/:classroomId/child/:childId",
  authenticate,
  authorizeRoles("teacher"),
  getChildQuickDetail
);

// Notifications
router.post(
  "/notifications/send",
  authenticate,
  authorizeRoles("teacher"),
  sendParentNotifications
);

export default router;

// Debug: list registered teacher routes at startup
try {
  const paths = [];
  for (const layer of router.stack) {
    const route = layer.route;
    if (route?.path) {
      const methods = Object.keys(route.methods || {})
        .join(",")
        .toUpperCase();
      paths.push(`${methods} ${route.path}`);
    }
  }
  console.log("[teacherRoutes] Registered:", paths);
} catch (e) {
  console.log("[teacherRoutes] Could not list routes:", e.message);
}
