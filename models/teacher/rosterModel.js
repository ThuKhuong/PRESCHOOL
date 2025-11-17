import { pool } from "../../db.js";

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