import { isHomeroomTeacherOfClass } from "../../models/teacher/classroomModel.js";
import {
  upsertAttendance,
  markAllAttendanceForClass,
  getAttendanceForClassOnDate,
} from "../../models/teacher/attendanceModel.js";
import fs from "fs";
import path from "path";

export async function markAttendance(req, res) {
  const { classroom_id, entries } = req.body || {};
  if (!classroom_id || !Array.isArray(entries) || entries.length === 0) {
    return res.status(400).json({ message: "Thiếu classroom_id hoặc entries" });
  }
  try {
    const teacherId = req.user.id;
    const own = await isHomeroomTeacherOfClass({ teacher_id: teacherId, classroom_id });
    if (!own) return res.status(403).json({ message: "Chỉ giáo viên chủ nhiệm mới điểm danh lớp này" });

    const results = [];
    for (const e of entries) {
      const status = Number(e.status);
      if (![0, 1, 2].includes(status)) continue;
      const row = await upsertAttendance({
        classroom_id,
        child_id: Number(e.child_id),
        date: new Date().toISOString().slice(0, 10),
        status,
        checkin_at: e.checkin_at ?? null,
        checkout_at: e.checkout_at ?? null,
        note: e.note ?? null,
        proof_photo: e.proof_photo ?? null,
      });
      results.push(row);
    }
    return res.json({ updated: results.length, rows: results });
  } catch (err) {
    return res.status(500).json({ message: "Không thể điểm danh", error: err.message });
  }
}

export async function markAllAttendance(req, res) {
  const { classroom_id, status } = req.body || {};
  const s = Number(status);
  if (!classroom_id || ![0, 1, 2].includes(s)) {
    return res.status(400).json({ message: "Thiếu classroom_id hoặc status không hợp lệ" });
  }
  try {
    const teacherId = req.user.id;
    const own = await isHomeroomTeacherOfClass({ teacher_id: teacherId, classroom_id });
    if (!own) return res.status(403).json({ message: "Chỉ giáo viên chủ nhiệm mới điểm danh lớp này" });
    const r = await markAllAttendanceForClass({ classroom_id, status: s });
    return res.json({ updated: r.count });
  } catch (err) {
    return res.status(500).json({ message: "Không thể điểm danh nhanh toàn lớp", error: err.message });
  }
}

export async function getAttendanceList(req, res) {
  const classroomId = Number(req.params.classroomId);
  const date = String(req.query.date || new Date().toISOString().slice(0, 10));
  if (!classroomId) return res.status(400).json({ message: "Thiếu classroomId" });
  try {
    const teacherId = req.user.id;
    const own = await isHomeroomTeacherOfClass({ teacher_id: teacherId, classroom_id: classroomId });
    if (!own) return res.status(403).json({ message: "Chỉ giáo viên chủ nhiệm mới xem điểm danh lớp này" });
    const rows = await getAttendanceForClassOnDate({ classroomId, date });
    return res.json({ date, children: rows });
  } catch (err) {
    return res.status(500).json({ message: "Không thể tải danh sách điểm danh", error: err.message });
  }
}

export async function uploadAttendanceProof(req, res) {
  const { image_base64 } = req.body || {};
  if (!image_base64) return res.status(400).json({ message: "Thiếu dữ liệu ảnh" });
  try {
    const match = String(image_base64).match(/^data:(image\/(png|jpeg|jpg));base64,(.+)$/);
    const ext = match ? (match[2] === "jpeg" || match[2] === "jpg" ? "jpg" : "png") : "jpg";
    const b64 = match ? match[3] : String(image_base64);
    const buf = Buffer.from(b64, "base64");
    const day = new Date().toISOString().slice(0, 10);
    const dir = path.join(process.cwd(), "uploads", "attendance", day);
    await fs.promises.mkdir(dir, { recursive: true });
    const name = `${Date.now()}_${Math.random().toString(36).slice(2)}.${ext}`;
    const filePath = path.join(dir, name);
    await fs.promises.writeFile(filePath, buf);
    const url = `/uploads/attendance/${day}/${name}`;
    return res.json({ url });
  } catch (err) {
    return res.status(500).json({ message: "Không thể lưu ảnh minh chứng", error: err.message });
  }
}