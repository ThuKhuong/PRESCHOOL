import { getAssignedClassroomsForTeacher } from "../../models/teacher/classroomModel.js";
import { getTodayAttendanceSummaryForClass } from "../../models/teacher/attendanceModel.js";

export async function getAssignedClassrooms(req, res) {
  try {
    const teacherId = req.user.id;
    const classes = await getAssignedClassroomsForTeacher(teacherId);
    return res.json(classes);
  } catch (err) {
    return res.status(500).json({ message: "Lỗi tải lớp được phân công", error: err.message });
  }
}

export async function getTodayTasks(req, res) {
  try {
    const teacherId = req.user.id;
    const classes = await getAssignedClassroomsForTeacher(teacherId);
    const summaries = [];
    for (const cls of classes) {
      const s = await getTodayAttendanceSummaryForClass(cls.id);
      summaries.push({ classroom: cls, summary: s });
    }
    return res.json(summaries);
  } catch (err) {
    return res.status(500).json({ message: "Lỗi tải công việc hôm nay", error: err.message });
  }
}