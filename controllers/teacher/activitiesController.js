import { isHomeroomTeacherOfClass } from "../../models/teacher/classroomModel.js";
import {
  createActivity,
  updateActivity,
  listActivities,
  upsertActivityParticipation,
  getActivityParticipations,
} from "../../models/teacher/activityModel.js";
import fs from "fs";
import path from "path";

export async function createActivityPlan(req, res) {
  const { classroom_id, title, description, start_at, end_at } = req.body || {};
  if (!classroom_id || !title) return res.status(400).json({ message: "Thiếu classroom_id hoặc title" });
  try {
    const teacherId = req.user.id;
    const own = await isHomeroomTeacherOfClass({ teacher_id: teacherId, classroom_id });
    if (!own) return res.status(403).json({ message: "Chỉ giáo viên chủ nhiệm mới tạo hoạt động cho lớp này" });
    const row = await createActivity({ classroom_id, title, description, start_at, end_at, created_by: teacherId });
    return res.json(row);
  } catch (err) {
    return res.status(500).json({ message: "Không thể tạo hoạt động", error: err.message });
  }
}

export async function updateActivityPlan(req, res) {
  const id = Number(req.params.id);
  const { title, description, start_at, end_at } = req.body || {};
  if (!id) return res.status(400).json({ message: "Thiếu id hoạt động" });
  try {
    const ownRes = await listActivities({ classroom_id: null });
    const c = await (await import("../../db.js")).pool.query("SELECT classroom_id FROM activity WHERE id=$1", [id]);
    const classroom_id = c.rows[0]?.classroom_id;
    if (!classroom_id) return res.status(404).json({ message: "Không tìm thấy hoạt động" });
    const teacherId = req.user.id;
    const own = await isHomeroomTeacherOfClass({ teacher_id: teacherId, classroom_id });
    if (!own) return res.status(403).json({ message: "Chỉ giáo viên chủ nhiệm mới sửa hoạt động của lớp này" });
    const row = await updateActivity({ id, title, description, start_at, end_at });
    return res.json(row);
  } catch (err) {
    return res.status(500).json({ message: "Không thể cập nhật hoạt động", error: err.message });
  }
}

export async function listActivitiesForClass(req, res) {
  const classroom_id = Number(req.query.classroom_id);
  const from_date = req.query.from_date || null;
  const to_date = req.query.to_date || null;
  if (!classroom_id) return res.status(400).json({ message: "Thiếu classroom_id" });
  try {
    const teacherId = req.user.id;
    const own = await isHomeroomTeacherOfClass({ teacher_id: teacherId, classroom_id });
    if (!own) return res.status(403).json({ message: "Chỉ giáo viên chủ nhiệm mới xem hoạt động của lớp này" });
    const rows = await listActivities({ classroom_id, from_date, to_date });
    return res.json(rows);
  } catch (err) {
    return res.status(500).json({ message: "Không thể tải hoạt động", error: err.message });
  }
}

export async function setActivityParticipation(req, res) {
  const activity_id = Number(req.params.id);
  const { entries } = req.body || {};
  if (!activity_id || !Array.isArray(entries) || entries.length === 0) {
    return res.status(400).json({ message: "Thiếu activity_id hoặc entries" });
  }
  try {
    const c = await (await import("../../db.js")).pool.query("SELECT classroom_id FROM activity WHERE id=$1", [activity_id]);
    const classroom_id = c.rows[0]?.classroom_id;
    if (!classroom_id) return res.status(404).json({ message: "Không tìm thấy hoạt động" });
    const teacherId = req.user.id;
    const own = await isHomeroomTeacherOfClass({ teacher_id: teacherId, classroom_id });
    if (!own) return res.status(403).json({ message: "Chỉ giáo viên chủ nhiệm mới đánh giá tham gia hoạt động này" });

    const results = [];
    for (const e of entries) {
      const status = Number(e.status);
      if (![0, 1, 2].includes(status)) continue;
      const row = await upsertActivityParticipation({
        activity_id,
        child_id: Number(e.child_id),
        status,
        rating: e.rating != null ? Number(e.rating) : null,
        note: e.note ?? null,
      });
      results.push(row);
    }
    return res.json({ updated: results.length, rows: results });
  } catch (err) {
    return res.status(500).json({ message: "Không thể cập nhật tham gia", error: err.message });
  }
}

export async function getActivityParticipationList(req, res) {
  const activity_id = Number(req.params.id);
  if (!activity_id) return res.status(400).json({ message: "Thiếu activity_id" });
  try {
    const c = await (await import("../../db.js")).pool.query("SELECT classroom_id FROM activity WHERE id=$1", [activity_id]);
    const classroom_id = c.rows[0]?.classroom_id;
    if (!classroom_id) return res.status(404).json({ message: "Không tìm thấy hoạt động" });
    const teacherId = req.user.id;
    const own = await isHomeroomTeacherOfClass({ teacher_id: teacherId, classroom_id });
    if (!own) return res.status(403).json({ message: "Chỉ giáo viên chủ nhiệm mới xem danh sách tham gia" });
    const rows = await getActivityParticipations(activity_id);
    return res.json(rows);
  } catch (err) {
    return res.status(500).json({ message: "Không thể tải danh sách tham gia", error: err.message });
  }
}

export async function uploadActivityPhoto(req, res) {
  const activity_id = Number(req.params.id);
  const { image_base64 } = req.body || {};
  if (!activity_id || !image_base64) return res.status(400).json({ message: "Thiếu activity_id hoặc dữ liệu ảnh" });
  try {
    const c = await (await import("../../db.js")).pool.query("SELECT classroom_id FROM activity WHERE id=$1", [activity_id]);
    const classroom_id = c.rows[0]?.classroom_id;
    if (!classroom_id) return res.status(404).json({ message: "Không tìm thấy hoạt động" });
    const teacherId = req.user.id;
    const own = await isHomeroomTeacherOfClass({ teacher_id: teacherId, classroom_id });
    if (!own) return res.status(403).json({ message: "Chỉ giáo viên chủ nhiệm mới tải ảnh hoạt động" });

    const match = String(image_base64).match(/^data:(image\/(png|jpeg|jpg));base64,(.+)$/);
    const ext = match ? (match[2] === "jpeg" || match[2] === "jpg" ? "jpg" : "png") : "jpg";
    const b64 = match ? match[3] : String(image_base64);
    const buf = Buffer.from(b64, "base64");
    const dir = path.join(process.cwd(), "uploads", "activities", String(activity_id));
    await fs.promises.mkdir(dir, { recursive: true });
    const name = `${Date.now()}_${Math.random().toString(36).slice(2)}.${ext}`;
    const filePath = path.join(dir, name);
    await fs.promises.writeFile(filePath, buf);
    const url = `/uploads/activities/${activity_id}/${name}`;
    return res.json({ url });
  } catch (err) {
    return res.status(500).json({ message: "Không thể lưu ảnh hoạt động", error: err.message });
  }
}

export async function listActivityPhotos(req, res) {
  const activity_id = Number(req.params.id);
  if (!activity_id) return res.status(400).json({ message: "Thiếu activity_id" });
  try {
    const dir = path.join(process.cwd(), "uploads", "activities", String(activity_id));
    let files = [];
    try {
      files = await fs.promises.readdir(dir);
    } catch {}
    const urls = files.map((name) => `/uploads/activities/${activity_id}/${name}`);
    return res.json(urls);
  } catch (err) {
    return res.status(500).json({ message: "Không thể liệt kê ảnh", error: err.message });
  }
}