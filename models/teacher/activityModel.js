import { pool } from "../../db.js";

export async function createActivity({
  classroom_id,
  title,
  description,
  start_at,
  end_at,
  created_by,
}) {
  const r = await pool.query(
    `INSERT INTO activity(classroom_id, title, description, start_at, end_at, created_by)
     VALUES($1,$2,$3,$4,$5,$6)
     RETURNING id, classroom_id, title, description, start_at, end_at, created_by, created_at`,
    [
      classroom_id,
      title,
      description ?? null,
      start_at ?? null,
      end_at ?? null,
      created_by,
    ]
  );
  return r.rows[0];
}

export async function updateActivity({
  id,
  title,
  description,
  start_at,
  end_at,
}) {
  const r = await pool.query(
    `UPDATE activity SET
       title = COALESCE($2, title),
       description = COALESCE($3, description),
       start_at = COALESCE($4, start_at),
       end_at = COALESCE($5, end_at)
     WHERE id = $1
     RETURNING id, classroom_id, title, description, start_at, end_at, created_by, created_at`,
    [id, title ?? null, description ?? null, start_at ?? null, end_at ?? null]
  );
  return r.rows[0];
}

export async function listActivities({ classroom_id, from_date, to_date }) {
  let sql = `SELECT id, classroom_id, title, description, start_at, end_at, created_by, created_at
             FROM activity WHERE classroom_id=$1`;
  const params = [classroom_id];
  if (from_date) {
    sql += ` AND start_at >= $2`;
    params.push(from_date);
  }
  if (to_date) {
    if (params.length === 1) {
      sql += ` AND start_at <= $2`;
      params.push(to_date);
    } else {
      sql += ` AND start_at <= $3`;
      params.push(to_date);
    }
  }
  sql += ` ORDER BY start_at DESC NULLS LAST, id DESC`;
  const r = await pool.query(sql, params);
  return r.rows;
}

export async function upsertActivityParticipation({
  activity_id,
  child_id,
  status,
  rating = null,
  note = null,
}) {
  const r = await pool.query(
    `INSERT INTO activity_participation(activity_id, child_id, status, rating, note)
     VALUES($1,$2,$3,$4,$5)
     ON CONFLICT(activity_id, child_id)
     DO UPDATE SET status=EXCLUDED.status, rating=EXCLUDED.rating, note=EXCLUDED.note
     RETURNING id, activity_id, child_id, status, rating, note`,
    [activity_id, child_id, status, rating, note]
  );
  return r.rows[0];
}

export async function getActivityParticipations(activity_id) {
  const r = await pool.query(
    `SELECT c.id, c.full_name, c.birth_date, c.gender,
            ap.status, ap.rating, ap.note
     FROM enrollment e
     JOIN child c ON c.id = e.child_id
     LEFT JOIN activity_participation ap ON ap.activity_id = $1 AND ap.child_id = e.child_id
     WHERE e.classroom_id = (SELECT classroom_id FROM activity WHERE id = $1)
     ORDER BY c.full_name ASC`,
    [activity_id]
  );
  return r.rows;
}