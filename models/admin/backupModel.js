import { pool } from '../../db.js'
import fs from 'fs'
import path from 'path'

export const BACKUP_DIR = process.env.BACKUP_DIR || path.join(process.cwd(), 'backups')

export async function ensureDir(dir) {
  await fs.promises.mkdir(dir, { recursive: true })
}

export function formatBytes(bytes) {
  if (!Number.isFinite(bytes)) return ''
  const sizes = ['B', 'KB', 'MB', 'GB']
  let i = 0
  let v = bytes
  while (v >= 1024 && i < sizes.length - 1) { v /= 1024; i++ }
  return `${v.toFixed(1)} ${sizes[i]}`
}

export function nowStamp() {
  const d = new Date()
  const pad = (n) => String(n).padStart(2, '0')
  return `${d.getFullYear()}${pad(d.getMonth()+1)}${pad(d.getDate())}-${pad(d.getHours())}${pad(d.getMinutes())}${pad(d.getSeconds())}`
}

export async function fetchAllTablesData() {
  const tables = [
    'user', 'child', 'parent_child', 'classroom', 'enrollment', 'attendance', 'daily_log',
    'activity', 'activity_participation', 'tuition_item', 'invoice', 'invoice_line', 'payment',
    'food', 'nutrition_ref', 'recipe', 'recipe_ingredient', 'menu', 'asset', 'asset_allocation',
    'maintenance', 'notification', 'email_queue'
  ]
  const out = {}
  for (const t of tables) {
    const name = t === 'user' ? '"user"' : t
    try {
      const r = await pool.query(`SELECT * FROM ${name}`)
      out[t] = r.rows
    } catch {
      out[t] = []
    }
  }
  return out
}

export async function listBackups() {
  const r = await pool.query('SELECT id, name, path, created_by, file_size, created_at FROM backup ORDER BY id DESC')
  return r.rows
}

export async function createBackupRecord({ name, relPath, createdBy, fileSize }) {
  const r = await pool.query(
    'INSERT INTO backup(name, path, created_by, file_size) VALUES($1,$2,$3,$4) RETURNING id, name, path, created_by, file_size, created_at',
    [name, relPath, createdBy ?? null, fileSize]
  )
  return r.rows[0]
}

export async function getBackupById(id) {
  const r = await pool.query('SELECT id, name, path, file_size, created_at FROM backup WHERE id=$1', [id])
  return r.rows[0] || null
}

export async function deleteBackupById(id) {
  const r = await pool.query('DELETE FROM backup WHERE id=$1 RETURNING id, path', [id])
  return r.rows[0] || null
}

export function resolveBackupPath(relOrAbsPath) {
  return path.isAbsolute(relOrAbsPath) ? relOrAbsPath : path.join(process.cwd(), relOrAbsPath)
}

export async function applyRestoration(data, tablesToRestore) {
  const tableNames = tablesToRestore && tablesToRestore.length ? tablesToRestore : Object.keys(data)
  const results = {}
  await pool.query('BEGIN')
  try {
    for (const t of tableNames) {
      if (t === 'nutrition_ref') { results[t] = { restored: 0, skipped: true }; continue }
      const rows = Array.isArray(data[t]) ? data[t] : []
      if (!rows.length) { results[t] = { restored: 0 }; continue }
      const tableName = t === 'user' ? '"user"' : t
      let restored = 0
      let conflicts = 0
      for (const row of rows) {
        const columns = Object.keys(row)
        if (!columns.includes('id')) continue
        const setCols = columns.filter((c) => c !== 'id')
        const setExpr = setCols.map((c, i) => `${c} = $${i + 2}`).join(', ')
        const updateSql = `UPDATE ${tableName} SET ${setExpr} WHERE id = $1`
        const updateValues = [row.id, ...setCols.map((c) => row[c])]
        const updateRes = await pool.query(updateSql, updateValues)
        if (updateRes.rowCount > 0) {
          restored++
          continue
        }
        const placeholders = columns.map((_, i) => `$${i + 1}`)
        const insertSql = `INSERT INTO ${tableName} (${columns.join(', ')}) VALUES (${placeholders.join(', ')}) ON CONFLICT DO NOTHING`
        const insertValues = columns.map((c) => row[c])
        const insRes = await pool.query(insertSql, insertValues)
        if (insRes.rowCount > 0) {
          restored++
        } else {
          conflicts++
        }
      }
      results[t] = { restored, conflicts }
    }
    await pool.query('COMMIT')
    return { ok: true, results }
  } catch (e) {
    try { await pool.query('ROLLBACK') } catch {}
    throw e
  }
}