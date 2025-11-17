import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import { pool } from "./db.js";

// ROUTES
import userRoutes from "./routes/admin/userRoutes.js";
import authRoutes from "./routes/admin/authRoutes.js";
import assetRoutes from "./routes/admin/assetRoutes.js";
import assetAllocationRoutes from "./routes/admin/assetAllocationRoutes.js";
import maintenanceRoutes from "./routes/admin/maintenanceRoutes.js";
import classroomRoutes from "./routes/admin/classroomRoutes.js";
import backupRoutes from "./routes/admin/backupRoutes.js";
import reportsRoutes from "./routes/admin/reportsRoutes.js";
import teacherRoutes from "./routes/teacher/teacherRoutes.js";

dotenv.config({ override: true });

const app = express();

// Middleware
app.use(cors());
app.use(express.json());
// Static uploads
app.use("/uploads", express.static("uploads"));

// Log request
app.use((req, res, next) => {
  console.log(`[REQ] ${req.method} ${req.originalUrl}`);
  next();
});

// DB health check
app.get("/api/health/db", async (req, res) => {
  try {
    const result = await pool.query("SELECT NOW() as now");
    return res.json({ ok: true, now: result.rows[0].now });
  } catch (err) {
    return res.status(500).json({ ok: false, error: err.message });
  }
});

// MOUNT ROUTES CHUẨN
app.use("/api/auth", authRoutes);
app.use("/api/users", userRoutes);
app.use("/api/assets", assetRoutes);
app.use("/api/asset-allocations", assetAllocationRoutes);
app.use("/api/maintenance", maintenanceRoutes);
app.use("/api/classrooms", classroomRoutes);
app.use("/api/backups", backupRoutes);
app.use("/api/reports", reportsRoutes);

// Route TEACHER CHUẨN (FE gọi đúng)
app.use("/api/teacher", teacherRoutes);

// Test route
app.get("/", (req, res) => {
  res.send("Preschool API is running");
});

// Quick test to verify teacher prefix
app.get("/api/teacher/ping-app", (req, res) => {
  res.json({ ok: true, source: "teacher main prefix" });
});

// Catch-all 404

app.use((req, res) => {
  res.status(404).json({
    ok: false,
    message: "Route not found",
    path: req.originalUrl,
  });
});

// -------------------------------
// START SERVER
// -------------------------------
const PORT = process.env.PORT || 3000;

app.listen(PORT, async () => {
  console.log(`Server running on port ${PORT}`);

  // Kiểm tra kết nối DB
  try {
    const result = await pool.query("SELECT NOW() as now");
    console.log("Database connected successfully");
  } catch (err) {
    console.error("Database connection failed:", err.message);
  }

  // Print all registered routes
  try {
    const stack = app._router?.stack || [];
    const paths = [];

    for (const layer of stack) {
      const route = layer.route;
      if (route?.path) {
        const methods = Object.keys(route.methods || {})
          .join(", ")
          .toUpperCase();
        paths.push(`${methods} ${route.path}`);
      }
    }

    console.log("Registered routes:", paths);
  } catch (e) {
    console.log("Could not list routes:", e.message);
  }
});
