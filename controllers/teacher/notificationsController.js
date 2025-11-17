import { pool } from "../../db.js";
import { isHomeroomTeacherOfClass } from "../../models/teacher/classroomModel.js";
import {
  getParentsForClassroom,
  getParentsForChildren,
  createNotificationsBulk,
  queueEmailsBulk,
} from "../../models/teacher/notificationModel.js";

export async function sendParentNotifications(req, res) {
  const body = req.body || {};
  const classroom_id = body.classroom_id !== undefined && body.classroom_id !== null ? Number(body.classroom_id) : null;
  const child_ids = Array.isArray(body.child_ids) ? body.child_ids.map((n) => Number(n)).filter(Number.isFinite) : [];
  const parent_ids = Array.isArray(body.parent_ids) ? body.parent_ids.map((n) => Number(n)).filter(Number.isFinite) : [];
  const title = body.title ? String(body.title).trim() : '';
  const msg = body.body ? String(body.body).trim() : '';
  const send_email = !!body.send_email;
  const schedule_at = body.schedule_at ? String(body.schedule_at) : null;

  if (!title || !msg) return res.status(400).json({ message: "Thiếu tiêu đề hoặc nội dung" });
  if (!classroom_id && child_ids.length === 0 && parent_ids.length === 0) {
    return res.status(400).json({ message: "Cần chọn lớp, nhóm trẻ hoặc phụ huynh" });
  }

  try {
    if (classroom_id) {
      const own = await isHomeroomTeacherOfClass({ teacher_id: req.user.id, classroom_id });
      if (!own) return res.status(403).json({ message: "Chỉ giáo viên chủ nhiệm mới gửi thông báo cho lớp này" });
    }

    let recipients = [];
    if (classroom_id) {
      recipients = await getParentsForClassroom(classroom_id);
    } else if (child_ids.length) {
      recipients = await getParentsForChildren(child_ids);
    } else if (parent_ids.length) {
      const r = await pool.query(
        `SELECT id, name, email, phone FROM "user" WHERE id = ANY($1::int[]) AND role='parent' AND status=1`,
        [parent_ids]
      );
      recipients = r.rows;
    }

    const to_user_ids = Array.from(new Set((recipients || []).map((x) => x.id))).filter(Number.isFinite);
    if (to_user_ids.length === 0) return res.status(404).json({ message: "Không tìm thấy phụ huynh phù hợp" });

    const notifications = await createNotificationsBulk({ to_user_ids, title, body: msg });
    let emailQueued = { count: 0 };
    if (send_email) {
      const to_emails = Array.from(new Set((recipients || []).map((x) => x.email).filter((e) => !!e)));
      emailQueued = await queueEmailsBulk({ to_emails, subject: title, body: msg, scheduled_at: schedule_at });
    }

    return res.json({
      recipients_count: to_user_ids.length,
      notifications_created: notifications.count,
      emails_queued: emailQueued.count,
    });
  } catch (err) {
    return res.status(500).json({ message: "Không thể gửi thông báo", error: err.message });
  }
}