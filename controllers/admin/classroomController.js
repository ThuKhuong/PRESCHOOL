import * as ClassroomModel from '../../models/admin/classroomModel.js' 
  
// GET /api/classrooms?grade=&school_year=
export async function getClassrooms(req, res) {
  const grade = req.query.grade ? String(req.query.grade) : undefined
  const school_year = req.query.school_year ? String(req.query.school_year) : undefined
  try {
    const rows = await ClassroomModel.getClassrooms({ grade, school_year })
    return res.json(rows)
  } catch (err) {
    return res.status(500).json({ message: 'Lỗi tải danh sách lớp học', error: err.message })
  }
}

// GET /api/classrooms/years
export async function getSchoolYears(req, res) {
  try {
    const rows = await ClassroomModel.getSchoolYears()
    return res.json(rows)
  } catch (err) {
    return res.status(500).json({ message: 'Lỗi tải năm học', error: err.message })
  }
}

// POST /api/classrooms (admin)
export async function createClassroom(req, res) {
  const body = req.body || {}
  const name = body.name ? String(body.name).trim() : ''
  const grade = body.grade !== undefined && body.grade !== null ? String(body.grade).trim() : null
  const school_year = body.school_year ? String(body.school_year).trim() : ''
  const capacity = body.capacity !== undefined && body.capacity !== null ? Number(body.capacity) : null
  const homeroom_teacher_id = body.homeroom_teacher_id !== undefined && body.homeroom_teacher_id !== null ? Number(body.homeroom_teacher_id) : null

  if (!name) return res.status(400).json({ message: 'name là bắt buộc' })
  if (!school_year) return res.status(400).json({ message: 'school_year là bắt buộc' })
  if (capacity !== null && (!Number.isFinite(capacity) || capacity < 0)) return res.status(400).json({ message: 'capacity không hợp lệ' })
  try {
    if (homeroom_teacher_id !== null) {
      const t = await ClassroomModel.getUserById(homeroom_teacher_id)
      if (!t) return res.status(404).json({ message: 'Không tìm thấy giáo viên' })
      if (t.role !== 'teacher') return res.status(400).json({ message: 'homeroom_teacher_id phải là giáo viên' })
    }

    const created = await ClassroomModel.insertClassroom({ name, grade, school_year, capacity, homeroom_teacher_id })
    return res.status(201).json(created)
  } catch (err) {
    return res.status(500).json({ message: 'Không thể tạo lớp học', error: err.message })
  }
}

// PUT /api/classrooms/:id (admin)
export async function updateClassroom(req, res) {
  const id = Number(req.params.id)
  if (!Number.isFinite(id)) return res.status(400).json({ message: 'ID không hợp lệ' })
  const body = req.body || {}
  try {
    const cur = await ClassroomModel.getClassroomById(id)
    if (!cur) return res.status(404).json({ message: 'Không tìm thấy lớp học' })

    const name = body.name !== undefined ? (body.name ? String(body.name).trim() : null) : cur.name
    const grade = body.grade !== undefined ? (body.grade ? String(body.grade).trim() : null) : cur.grade
    const school_year = body.school_year !== undefined ? (body.school_year ? String(body.school_year).trim() : null) : cur.school_year
    const capacity = body.capacity !== undefined ? (body.capacity !== null ? Number(body.capacity) : null) : cur.capacity
    const homeroom_teacher_id = body.homeroom_teacher_id !== undefined ? (body.homeroom_teacher_id !== null ? Number(body.homeroom_teacher_id) : null) : cur.homeroom_teacher_id

    if (capacity !== null && (!Number.isFinite(capacity) || capacity < 0)) return res.status(400).json({ message: 'capacity không hợp lệ' })

    if (homeroom_teacher_id !== null) {
      const t = await ClassroomModel.getUserById(homeroom_teacher_id)
      if (!t) return res.status(404).json({ message: 'Không tìm thấy giáo viên' })
      if (t.role !== 'teacher') return res.status(400).json({ message: 'homeroom_teacher_id phải là giáo viên' })
    }

    const updated = await ClassroomModel.updateClassroomById(id, { name, grade, school_year, capacity, homeroom_teacher_id })
    return res.json(updated)
  } catch (err) {
    return res.status(500).json({ message: 'Không thể cập nhật lớp học', error: err.message })
  }
}

// DELETE /api/classrooms/:id (admin)
export async function deleteClassroom(req, res) {
  const id = Number(req.params.id)
  if (!Number.isFinite(id)) return res.status(400).json({ message: 'ID không hợp lệ' })
  try {
    const exist = await ClassroomModel.getClassroomById(id)
    if (!exist) return res.status(404).json({ message: 'Không tìm thấy lớp học' })
    await ClassroomModel.deleteClassroomById(id)
    return res.json(exist)
  } catch (err) {
    return res.status(500).json({ message: 'Không thể xóa lớp học', error: err.message })
  }
}