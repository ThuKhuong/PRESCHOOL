import { pool } from "../../db.js";

export async function getAssignedClassroomsForTeacher(teacherId) {
  const r = await pool.query(
    `SELECT id, name, grade, school_year, capacity, homeroom_teacher_id
     FROM classroom
     WHERE homeroom_teacher_id = $1
     ORDER BY id DESC`,
    [teacherId]
  );
  return r.rows;
}

export async function getEnrollmentChildren(classroomId) {
  const r = await pool.query(
    `SELECT c.id, c.full_name, c.birth_date, c.gender
     FROM enrollment e
     JOIN child c ON c.id = e.child_id
     WHERE e.classroom_id = $1 AND e.status = 1
     ORDER BY c.full_name ASC`,
    [classroomId]
  );
  return r.rows;
}

export async function searchEnrollmentChildren({ classroomId, q }) {
  if (q && q.trim()) {
    const r = await pool.query(
      `SELECT c.id, c.full_name, c.birth_date, c.gender
       FROM enrollment e
       JOIN child c ON c.id = e.child_id
       WHERE e.classroom_id = $1 AND e.status = 1 AND c.full_name ILIKE '%' || $2 || '%'
       ORDER BY c.full_name ASC`,
      [classroomId, q.trim()]
    );
    return r.rows;
  }
  return getEnrollmentChildren(classroomId);
}

export async function getChildById(childId) {
  const r = await pool.query(
    `SELECT id, full_name, birth_date, gender, health_notes, photo
     FROM child
     WHERE id = $1`,
    [childId]
  );
  return r.rows[0] || null;
}

export async function getTodayAttendanceSummaryForClass(classroomId) {
  const totalActiveRes = await pool.query(
    "SELECT COUNT(*)::int AS total FROM enrollment WHERE classroom_id=$1 AND status=1",
    [classroomId]
  );
  const totalActive = totalActiveRes.rows[0]?.total || 0;

  const pres = await pool.query(
    "SELECT COUNT(*)::int AS n FROM attendance WHERE classroom_id=$1 AND date = CURRENT_DATE AND status=1",
    [classroomId]
  );
  const abs = await pool.query(
    "SELECT COUNT(*)::int AS n FROM attendance WHERE classroom_id=$1 AND date = CURRENT_DATE AND status=0",
    [classroomId]
  );
  const exc = await pool.query(
    "SELECT COUNT(*)::int AS n FROM attendance WHERE classroom_id=$1 AND date = CURRENT_DATE AND status=2",
    [classroomId]
  );

  const present = pres.rows[0]?.n || 0;
  const absent = abs.rows[0]?.n || 0;
  const excused = exc.rows[0]?.n || 0;
  const recorded = present + absent + excused;
  const missing = Math.max(0, totalActive - recorded);

  const activitiesRes = await pool.query(
    `SELECT id, title, start_at, end_at
   FROM activity
   WHERE classroom_id=$1
     AND start_at >= CURRENT_DATE
     AND start_at < CURRENT_DATE + INTERVAL '1 day'
   ORDER BY start_at ASC`,
    [classroomId]
  );

  return {
    classroom_id: classroomId,
    total_active: totalActive,
    present,
    absent,
    excused,
    missing,
    activities_today: activitiesRes.rows,
  };
}

export async function upsertAttendance({
  classroom_id,
  child_id,
  date,
  status,
  checkin_at = null,
  checkout_at = null,
  note = null,
  proof_photo = null,
}) {
  const r = await pool.query(
    `INSERT INTO attendance(classroom_id, child_id, date, status, checkin_at, checkout_at, note, proof_photo)
     VALUES($1,$2,$3,$4,$5,$6,$7,$8)
     ON CONFLICT (classroom_id, child_id, date)
     DO UPDATE SET
       status = EXCLUDED.status,
       checkin_at = COALESCE(EXCLUDED.checkin_at, attendance.checkin_at),
       checkout_at = COALESCE(EXCLUDED.checkout_at, attendance.checkout_at),
       note = EXCLUDED.note,
       proof_photo = EXCLUDED.proof_photo
     RETURNING id, classroom_id, child_id, date, status, checkin_at, checkout_at, note, proof_photo`,
    [
      classroom_id,
      child_id,
      date,
      status,
      checkin_at,
      checkout_at,
      note,
      proof_photo,
    ]
  );
  return r.rows[0];
}

export async function markAllAttendanceForClass({ classroom_id, status }) {
  const children = await getEnrollmentChildren(classroom_id);
  const results = [];
  for (const ch of children) {
    const row = await upsertAttendance({
      classroom_id,
      child_id: ch.id,
      date: new Date().toISOString().slice(0, 10),
      status,
    });
    results.push(row);
  }
  return { count: results.length, rows: results };
}

export async function isHomeroomTeacherOfClass({ teacher_id, classroom_id }) {
  const r = await pool.query(
    "SELECT 1 FROM classroom WHERE id=$1 AND homeroom_teacher_id=$2",
    [classroom_id, teacher_id]
  );
  return r.rows.length > 0;
}

export async function getAttendanceForClassOnDate({ classroomId, date }) {
  const r = await pool.query(
    `SELECT c.id, c.full_name, c.birth_date, c.gender,
            a.status AS attendance_status, a.checkin_at, a.checkout_at, a.note, a.proof_photo
     FROM enrollment e
     JOIN child c ON c.id = e.child_id
     LEFT JOIN attendance a
       ON a.classroom_id = e.classroom_id
      AND a.child_id = e.child_id
      AND a.date = $2
     WHERE e.classroom_id = $1 AND e.status = 1
     ORDER BY c.full_name ASC`,
    [classroomId, date]
  );
  return r.rows.map((row) => ({
    id: row.id,
    full_name: row.full_name,
    birth_date: row.birth_date,
    gender: row.gender,
    attendance: {
      status: row.attendance_status ?? null,
      checkin_at: row.checkin_at ?? null,
      checkout_at: row.checkout_at ?? null,
      note: row.note ?? null,
      proof_photo: row.proof_photo ?? null,
    },
  }));
}

export { getAssignedClassroomsForTeacher, isHomeroomTeacherOfClass } from "./classroomModel.js";
export { getEnrollmentChildren, searchEnrollmentChildren, getChildById } from "./rosterModel.js";
export { getTodayAttendanceSummaryForClass, upsertAttendance, markAllAttendanceForClass, getAttendanceForClassOnDate } from "./attendanceModel.js";
export { createActivity, updateActivity, listActivities, upsertActivityParticipation, getActivityParticipations } from "./activityModel.js";
export { getParentsForClassroom, getParentsForChildren, createNotificationsBulk, queueEmailsBulk } from "./notificationModel.js";
