import { pool } from '../../db.js'


export async function listMaintenance({ asset_id }) {
  const where = asset_id ? 'WHERE m.asset_id = $1' : ''
  const params = asset_id ? [asset_id] : []
  const sql = `
    SELECT 
      m.id,
      m.asset_id,
      a.code AS asset_code,
      a.name AS asset_name,
      m.maintained_at,
      m.description,
      m.cost
    FROM maintenance m
    JOIN asset a ON a.id = m.asset_id
    ${where}
    ORDER BY m.id DESC
  `
  const r = await pool.query(sql, params)
  return r.rows
}

export async function assetExists(id) {
  const r = await pool.query('SELECT id FROM asset WHERE id=$1', [id])
  return r.rows.length > 0
}

export async function insertMaintenance({ asset_id, maintained_at, description, cost }) {
  const sql = `INSERT INTO maintenance(asset_id, maintained_at, description, cost)
               VALUES($1,$2,$3,$4)
               RETURNING id, asset_id, maintained_at, description, cost`
  const r = await pool.query(sql, [asset_id, maintained_at, description, cost])
  return r.rows[0]
}

export async function getMaintenanceById(id) {
  const r = await pool.query('SELECT id, asset_id, maintained_at, description, cost FROM maintenance WHERE id=$1', [id])
  return r.rows[0] || null
}

export async function updateMaintenanceById(id, { maintained_at, description, cost }) {
  const sql = `UPDATE maintenance SET maintained_at=$1, description=$2, cost=$3
               WHERE id=$4
               RETURNING id, asset_id, maintained_at, description, cost`
  const r = await pool.query(sql, [maintained_at, description, cost, id])
  return r.rows[0]
}

export async function deleteMaintenanceById(id) {
  const r = await pool.query('DELETE FROM maintenance WHERE id=$1 RETURNING id, asset_id, maintained_at, description, cost', [id])
  return r.rows[0] || null
}