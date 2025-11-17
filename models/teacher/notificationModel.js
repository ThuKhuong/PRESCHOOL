import { pool } from "../../db.js";

export async function getParentsForClassroom(classroom_id) {
  const r = await pool.query(
    `SELECT DISTINCT u.id, u.name, u.email, u.phone
     FROM enrollment e
     JOIN parent_child pc ON pc.child_id = e.child_id
     JOIN "user" u ON u.id = pc.parent_id
     WHERE e.classroom_id = $1 AND u.role = 'parent' AND u.status = 1
     ORDER BY u.name NULLS LAST, u.email`,
    [classroom_id]
  );
  return r.rows;
}

export async function getParentsForChildren(child_ids = []) {
  if (!Array.isArray(child_ids) || child_ids.length === 0) return [];
  const r = await pool.query(
    `SELECT DISTINCT u.id, u.name, u.email, u.phone
     FROM parent_child pc
     JOIN "user" u ON u.id = pc.parent_id
     WHERE pc.child_id = ANY($1::int[]) AND u.role = 'parent' AND u.status = 1
     ORDER BY u.name NULLS LAST, u.email`,
    [child_ids]
  );
  return r.rows;
}

export async function createNotificationsBulk({ to_user_ids = [], title, body }) {
  if (!Array.isArray(to_user_ids) || to_user_ids.length === 0) return { count: 0, ids: [] };
  const r = await pool.query(
    `INSERT INTO notification(to_user_id, title, body)
     SELECT DISTINCT UNNEST($1::int[]), $2, $3
     RETURNING id`,
    [to_user_ids, title, body]
  );
  return { count: r.rows.length, ids: r.rows.map((x) => x.id) };
}

export async function queueEmailsBulk({ to_emails = [], subject, body, scheduled_at = null }) {
  const emails = (to_emails || []).filter((e) => !!e);
  if (emails.length === 0) return { count: 0 };
  const when = scheduled_at ?? new Date().toISOString();
  const r = await pool.query(
    `INSERT INTO email_queue(to_email, subject, body, scheduled_at)
     SELECT UNNEST($1::text[]), $2, $3, $4
     RETURNING id`,
    [emails, subject, body, when]
  );
  return { count: r.rows.length };
}