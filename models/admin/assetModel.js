import { pool } from '../../db.js'

export async function getAssets({ page = 1, limit = 10, category = '', status }) {
  const offset = (page - 1) * limit
  const whereParts = []
  const params = []
  const cat = String(category || '').trim()
  if (cat) { whereParts.push(`category = $${params.length + 1}`); params.push(cat) }
  if (status === 0 || status === 1) { whereParts.push(`status = $${params.length + 1}`); params.push(Number(status)) }
  const where = whereParts.length ? `WHERE ${whereParts.join(' AND ')}` : ''

  const countSql = `SELECT COUNT(*)::int AS total FROM asset ${where}`
  const countRes = await pool.query(countSql, params)
  const total = countRes.rows[0]?.total || 0

  const dataSql = `
    SELECT id, code, name, category, purchase_date, unit_cost, status
    FROM asset
    ${where}
    ORDER BY id DESC
    LIMIT $${params.length + 1} OFFSET $${params.length + 2}
  `
  const dataRes = await pool.query(dataSql, [...params, limit, offset])
  return { data: dataRes.rows, page, limit, total }
}

export async function getAssetCategories() {
  const r = await pool.query(`SELECT DISTINCT category FROM asset WHERE category IS NOT NULL ORDER BY category`)
  return r.rows.map(row => row.category)
}

export async function getAssetById(id) {
  const r = await pool.query('SELECT id, code, name, category, purchase_date, unit_cost, status FROM asset WHERE id=$1', [id])
  return r.rows[0] || null
}

export async function findAssetByCode(code) {
  const r = await pool.query('SELECT id FROM asset WHERE code=$1', [code])
  return r.rows[0] || null
}

export async function existsAssetCodeExcludingId(code, id) {
  const r = await pool.query('SELECT 1 FROM asset WHERE code=$1 AND id<>$2', [code, id])
  return r.rows.length > 0
}

export async function insertAsset({ code, name, category, purchase_date, unit_cost, status }) {
  const sql = `INSERT INTO asset(code, name, category, purchase_date, unit_cost, status)
               VALUES($1,$2,$3,$4,$5,$6)
               RETURNING id, code, name, category, purchase_date, unit_cost, status`
  const r = await pool.query(sql, [code, name, category, purchase_date, unit_cost, status])
  return r.rows[0]
}

export async function updateAssetById(id, { code, name, category, purchase_date, unit_cost, status }) {
  const sql = `UPDATE asset SET code=$1, name=$2, category=$3, purchase_date=$4, unit_cost=$5, status=$6
               WHERE id=$7
               RETURNING id, code, name, category, purchase_date, unit_cost, status`
  const r = await pool.query(sql, [code, name, category, purchase_date, unit_cost, status, id])
  return r.rows[0]
}

export async function deleteAssetById(id) {
  const r = await pool.query('DELETE FROM asset WHERE id=$1 RETURNING id, code, name, category, purchase_date, unit_cost, status', [id])
  return r.rows[0] || null
}