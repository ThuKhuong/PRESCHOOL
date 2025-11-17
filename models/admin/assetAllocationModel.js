import { pool } from '../../db.js'


export async function findAssetById(id) {
  const r = await pool.query('SELECT id FROM asset WHERE id=$1', [id])
  return r.rows[0] || null
}

export async function findClassroomById(id) {
  const r = await pool.query('SELECT id FROM classroom WHERE id=$1', [id])
  return r.rows[0] || null
}

export async function getAllocations({ asset_id, classroom_id } = {}) {
  const whereParts = []
  const params = []
  if (asset_id) { whereParts.push(`aa.asset_id = $${params.length + 1}`); params.push(asset_id) }
  if (classroom_id) { whereParts.push(`aa.classroom_id = $${params.length + 1}`); params.push(classroom_id) }
  const where = whereParts.length ? `WHERE ${whereParts.join(' AND ')}` : ''

  const sql = `
    SELECT 
      aa.id,
      aa.asset_id,
      a.code AS asset_code,
      a.name AS asset_name,
      aa.classroom_id,
      c.name AS classroom_name,
      aa.assigned_at,
      aa.note
    FROM asset_allocation aa
    JOIN asset a ON a.id = aa.asset_id
    LEFT JOIN classroom c ON c.id = aa.classroom_id
    ${where}
    ORDER BY aa.id DESC
  `
  const r = await pool.query(sql, params)
  return r.rows
}

export async function insertAllocation({ asset_id, classroom_id, note, assigned_at }) {
  const sql = `INSERT INTO asset_allocation(asset_id, classroom_id, note, assigned_at)
               VALUES($1,$2,$3,$4)
               RETURNING id, asset_id, classroom_id, assigned_at, note`
  const r = await pool.query(sql, [asset_id, classroom_id, note, assigned_at])
  return r.rows[0]
}

export async function getAllocationById(id) {
  const r = await pool.query('SELECT id, asset_id, classroom_id, assigned_at, note FROM asset_allocation WHERE id=$1', [id])
  return r.rows[0] || null
}

export async function updateAllocationById({ id, classroom_id, note, assigned_at }) {
  const sql = `UPDATE asset_allocation SET classroom_id=$1, note=$2, assigned_at=$3
               WHERE id=$4
               RETURNING id, asset_id, classroom_id, assigned_at, note`
  const r = await pool.query(sql, [classroom_id, note, assigned_at, id])
  return r.rows[0]
}

export async function deleteAllocationById(id) {
  await pool.query('DELETE FROM asset_allocation WHERE id=$1', [id])
}