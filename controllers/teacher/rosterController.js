import { isHomeroomTeacherOfClass } from "../../models/teacher/classroomModel.js";
import { searchEnrollmentChildren, getChildById } from "../../models/teacher/rosterModel.js";

export async function getRoster(req, res) {
  const classroomId = Number(req.params.classroomId);
  const q = req.query.q ? String(req.query.q) : "";
  if (!classroomId) return res.status(400).json({ message: "Thiếu classroomId" });
  try {
    const teacherId = req.user.id;
    const own = await isHomeroomTeacherOfClass({ teacher_id: teacherId, classroom_id: classroomId });
    if (!own) return res.status(403).json({ message: "Chỉ giáo viên chủ nhiệm mới xem roster lớp này" });
    const children = await searchEnrollmentChildren({ classroomId, q });
    return res.json(children);
  } catch (err) {
    return res.status(500).json({ message: "Không thể tải roster lớp", error: err.message });
  }
}

export async function getChildQuickDetail(req, res) {
  const classroomId = Number(req.params.classroomId);
  const childId = Number(req.params.childId);
  if (!classroomId || !childId) return res.status(400).json({ message: "Thiếu classroomId hoặc childId" });
  try {
    const teacherId = req.user.id;
    const own = await isHomeroomTeacherOfClass({ teacher_id: teacherId, classroom_id: classroomId });
    if (!own) return res.status(403).json({ message: "Chỉ giáo viên chủ nhiệm mới xem chi tiết trẻ của lớp này" });
    const child = await getChildById(childId);
    if (!child) return res.status(404).json({ message: "Không tìm thấy trẻ" });
    return res.json(child);
  } catch (err) {
    return res.status(500).json({ message: "Không thể tải chi tiết trẻ", error: err.message });
  }
}