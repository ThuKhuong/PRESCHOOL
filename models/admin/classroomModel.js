import { pool } from '../../db.js'



export async function getClassrooms({ grade, school_year }) {
  const where = []
  const params = []
  const g = grade !== undefined && grade !== null ? String(grade) : undefined
  const sy = school_year !== undefined && school_year !== null ? String(school_year) : undefined
  if (g) { where.push(`grade = $${params.length + 1}`); params.push(g) }
  if (sy) { where.push(`school_year = $${params.length + 1}`); params.push(sy) }
  const whereSql = where.length ? `WHERE ${where.join(' AND ')}` : ''
  const r = await pool.query(`
    SELECT id, name, grade, school_year, capacity, homeroom_teacher_id
    FROM classroom
    ${whereSql}
    ORDER BY id DESC
  `, params)
  return r.rows
}

export async function getSchoolYears() {
  const r = await pool.query(`
    SELECT school_year, COUNT(*)::int AS class_count
    FROM classroom
    GROUP BY school_year
    ORDER BY school_year DESC
  `)
  return r.rows
}

export async function insertClassroom({ name, grade, school_year, capacity, homeroom_teacher_id }) {
  const sql = `INSERT INTO classroom(name, grade, school_year, capacity, homeroom_teacher_id)
               VALUES($1,$2,$3,$4,$5)
               RETURNING id, name, grade, school_year, capacity, homeroom_teacher_id`
  const r = await pool.query(sql, [name, grade, school_year, capacity, homeroom_teacher_id])
  return r.rows[0]
}

export async function getClassroomById(id) {
  const r = await pool.query('SELECT * FROM classroom WHERE id=$1', [id])
  return r.rows[0] || null
}

export async function updateClassroomById(id, { name, grade, school_year, capacity, homeroom_teacher_id }) {
  const sql = `UPDATE classroom SET name=$1, grade=$2, school_year=$3, capacity=$4, homeroom_teacher_id=$5
               WHERE id=$6
               RETURNING id, name, grade, school_year, capacity, homeroom_teacher_id`
  const r = await pool.query(sql, [name, grade, school_year, capacity, homeroom_teacher_id, id])
  return r.rows[0]
}

export async function deleteClassroomById(id) {
  const r = await pool.query('DELETE FROM classroom WHERE id=$1 RETURNING id, name, grade, school_year, capacity, homeroom_teacher_id', [id])
  return r.rows[0] || null
}

export async function getUserById(id) {
  const r = await pool.query('SELECT id, role FROM "user" WHERE id=$1', [id])
  return r.rows[0] || null
}