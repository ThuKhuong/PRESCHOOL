import { pool } from '../../db.js'

export const ALLOWED_ROLES = ['parent', 'teacher', 'admin', 'accountant']

export async function countUsers({ role }) {
  const where = role ? 'WHERE role = $1' : ''
  const params = role ? [role] : []
  const countSql = `SELECT COUNT(*)::int AS total FROM "user" ${where}`
  const r = await pool.query(countSql, params)
  return r.rows[0]?.total || 0
}

export async function listUsers({ role, limit, offset }) {
  const where = role ? 'WHERE role = $1' : ''
  const dataParams = role ? [role, limit, offset] : [limit, offset]
  const dataSql = `
    SELECT id, email, role, name, phone, status, created_at
    FROM "user"
    ${where}
    ORDER BY id
    LIMIT $${role ? 2 : 1} OFFSET $${role ? 3 : 2}
  `
  const r = await pool.query(dataSql, dataParams)
  return r.rows
}

export async function getUserById(id) {
  const r = await pool.query('SELECT id, email, role, name, phone, status, created_at FROM "user" WHERE id = $1', [id])
  return r.rows[0] || null
}

export async function getUserFullById(id) {
  const r = await pool.query('SELECT * FROM "user" WHERE id=$1', [id])
  return r.rows[0] || null
}

export async function getUserByEmail(email) {
  const r = await pool.query('SELECT id, email, password, role, name, phone, status, created_at FROM "user" WHERE email = $1', [email])
  return r.rows[0] || null
}

export async function emailExists(email) {
  const r = await pool.query('SELECT 1 FROM "user" WHERE email=$1', [email])
  return r.rows.length > 0
}

export async function insertUser({ email, password, role, name, phone, status }) {
  const q = `INSERT INTO "user"(email, password, role, name, phone, status)
             VALUES($1,$2,$3,$4,$5,$6)
             RETURNING id, email, role, name, phone, status, created_at`
  const r = await pool.query(q, [email, password, role, name, phone, status])
  return r.rows[0]
}

export async function updateUserById(id, { name, phone, role, status }) {
  const q = `UPDATE "user" SET name=$1, phone=$2, role=$3, status=$4
             WHERE id=$5
             RETURNING id, email, role, name, phone, status, created_at`
  const r = await pool.query(q, [name, phone, role, status, id])
  return r.rows[0]
}

export async function deleteUserById(id) {
  const r = await pool.query('DELETE FROM "user" WHERE id=$1 RETURNING id, email, role, name, phone, status, created_at', [id])
  return r.rows[0] || null
}

export async function approveUserById(id) {
  const r = await pool.query('UPDATE "user" SET status=1 WHERE id=$1 RETURNING id, email, role, name, phone, status, created_at', [id])
  return r.rows[0] || null
}