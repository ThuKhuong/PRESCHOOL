import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'
import bcrypt from 'bcryptjs'
import { pool } from '../db.js'

async function ensureSchema() {
  const check = await pool.query(`SELECT to_regclass('public."user"') AS reg`)
  const exists = !!check.rows[0]?.reg
  if (exists) {
    console.log('Schema already exists, skipping schema.sql')
    return
  }

  const __dirname = path.dirname(fileURLToPath(import.meta.url))
  const schemaPath = path.join(__dirname, 'schema.sql')
  const sql = fs.readFileSync(schemaPath, 'utf8')

  const client = await pool.connect()
  try {
    await client.query('BEGIN')
    // Split by semicolon to run statements safely
    const statements = sql
      .split(/;\s*\n/)
      .map(s => s.trim())
      .filter(s => s.length)
    for (const stmt of statements) {
      await client.query(stmt)
    }
    await client.query('COMMIT')
    console.log('Schema created from schema.sql')
  } catch (err) {
    await client.query('ROLLBACK')
    throw err
  } finally {
    client.release()
  }
}

async function seedAdmin() {
  const email = 'admin@example.com'
  const hashed = bcrypt.hashSync('Admin@123', 10)
  const sql = `
    INSERT INTO "user" (email, password, role, name, phone, status)
    VALUES ($1, $2, 'admin', 'Quản trị viên', '+84 914 000 001', 1)
    ON CONFLICT (email) DO UPDATE
      SET password = EXCLUDED.password,
          role = EXCLUDED.role,
          name = EXCLUDED.name,
          phone = EXCLUDED.phone,
          status = EXCLUDED.status;
  `
  await pool.query(sql, [email, hashed])
  console.log('Upserted admin user into "user" table')
}

async function run() {
  await ensureSchema()
  await seedAdmin()
}

run().then(() => process.exit(0)).catch((err) => {
  console.error('Seed failed:', err)
  process.exit(1)
})