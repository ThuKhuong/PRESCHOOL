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

export async function isHomeroomTeacherOfClass({ teacher_id, classroom_id }) {
  const r = await pool.query(
    "SELECT 1 FROM classroom WHERE id=$1 AND homeroom_teacher_id=$2",
    [classroom_id, teacher_id]
  );
  return r.rows.length > 0;
}