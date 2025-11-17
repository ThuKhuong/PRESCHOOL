import bcrypt from 'bcryptjs'
import jwt from 'jsonwebtoken'
import {
  ALLOWED_ROLES,
  countUsers,
  listUsers,
  getUserById as getUserByIdModel,
  getUserFullById,
  getUserByEmail,
  emailExists,
  insertUser,
  updateUserById,
  deleteUserById,
  approveUserById,
} from '../../models/admin/userModel.js'

const JWT_SECRET = process.env.JWT_SECRET || 'dev_secret'
const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || '7d'

const sanitizeUser = (u) => {
  if (!u) return null
  const { password, ...rest } = u
  return rest
}

export async function getAllUsers(req, res) {
  const page = Number(req.query.page || 1)
  const limit = Number(req.query.limit || 10)
  const role = String(req.query.role || '').trim()
  const offset = (page - 1) * limit

  try {
    const total = await countUsers({ role })
    const data = await listUsers({ role, limit, offset })
    return res.json({ data, page, limit, total })
  } catch (err) {
    return res.status(500).json({ message: 'Lỗi tải danh sách người dùng', error: err.message })
  }
}

export async function getUserById(req, res) {
  const id = Number(req.params.id)
  if (!Number.isFinite(id)) return res.status(400).json({ message: 'ID không hợp lệ' })
  try {
    const u = await getUserByIdModel(id)
    if (!u) return res.status(404).json({ message: 'Không tìm thấy người dùng' })
    return res.json(u)
  } catch (err) {
    return res.status(500).json({ message: 'Lỗi tải người dùng', error: err.message })
  }
}

export async function createUser(req, res) {
  const body = req.body || {}
  const email = String(body.email || '').trim()
  const password = String(body.password || '')
  const role = String(body.role || 'parent')
  const name = String(body.name || '').trim()
  const phone = String(body.phone || '').trim()
  const status = Number(body.status ?? 1)

  if (!email || !password || !name || !phone) {
    return res.status(400).json({ message: 'email, password, name, phone là bắt buộc' })
  }
  if (!ALLOWED_ROLES.includes(role)) {
    return res.status(400).json({ message: 'Role không hợp lệ' })
  }

  try {
    const exists = await emailExists(email)
    if (exists) return res.status(409).json({ message: 'Email đã tồn tại' })

    const hashed = bcrypt.hashSync(password, 10)
    const created = await insertUser({ email, password: hashed, role, name, phone, status })
    return res.status(201).json(created)
  } catch (err) {
    return res.status(500).json({ message: 'Không thể tạo người dùng', error: err.message })
  }
}

export async function updateUser(req, res) {
  const id = Number(req.params.id)
  if (!Number.isFinite(id)) return res.status(400).json({ message: 'ID không hợp lệ' })
  const body = req.body || {}

  try {
    const current = await getUserFullById(id)
    if (!current) return res.status(404).json({ message: 'Không tìm thấy người dùng' })

    const nextRole = body.role !== undefined ? String(body.role) : current.role
    if (nextRole && !ALLOWED_ROLES.includes(nextRole)) {
      return res.status(400).json({ message: 'Role không hợp lệ' })
    }

    const updated = {
      name: body.name !== undefined ? String(body.name) : current.name,
      phone: body.phone !== undefined ? String(body.phone) : current.phone,
      role: nextRole,
      status: body.status !== undefined ? Number(body.status) : current.status,
    }

    const r = await updateUserById(id, updated)
    return res.json(r)
  } catch (err) {
    return res.status(500).json({ message: 'Không thể cập nhật người dùng', error: err.message })
  }
}

export async function deleteUser(req, res) {
  const id = Number(req.params.id)
  if (!Number.isFinite(id)) return res.status(400).json({ message: 'ID không hợp lệ' })
  try {
    const exist = await getUserByIdModel(id)
    if (!exist) return res.status(404).json({ message: 'Không tìm thấy người dùng' })
    await deleteUserById(id)
    return res.json(exist)
  } catch (err) {
    return res.status(500).json({ message: 'Không thể xóa người dùng', error: err.message })
  }
}

export async function registerUser(req, res) {
  const body = req.body || {}
  const email = String(body.email || '').trim()
  const password = String(body.password || '')
  const role = String(body.role || 'parent')
  const name = String(body.name || '').trim()
  const phone = String(body.phone || '').trim()
  const status = role === 'parent' ? 1 : 0

  if (!email || !password || !name || !phone) {
    return res.status(400).json({ message: 'email, password, name, phone là bắt buộc' })
  }
  if (!ALLOWED_ROLES.includes(role)) {
    return res.status(400).json({ message: 'Role không hợp lệ' })
  }

  try {
    const exists = await emailExists(email)
    if (exists) return res.status(409).json({ message: 'Email đã tồn tại' })

    const hashed = bcrypt.hashSync(password, 10)
    const created = await insertUser({ email, password: hashed, role, name, phone, status })
    return res.status(201).json(created)
  } catch (err) {
    return res.status(500).json({ message: 'Không thể đăng ký người dùng', error: err.message })
  }
}

export async function loginUser(req, res) {
  const { email, password } = req.body || {}
  if (!email || !password) {
    return res.status(400).json({ message: 'Email và mật khẩu là bắt buộc' })
  }
  try {
    const user = await getUserByEmail(email)
    if (!user) return res.status(401).json({ message: 'Email hoặc mật khẩu không đúng' })
    if (user.status === 0) return res.status(403).json({ message: 'Tài khoản đang chờ duyệt' })

    // Allow dev-only fallback for plain text test passwords when enabled
    const allowPlain = process.env.ALLOW_DEV_PLAIN_PASSWORDS === '1' || process.env.ALLOW_DEV_PLAIN_PASSWORDS === 'true'
    const stored = String(user.password || '')
    const isBcrypt = /^\$2[aby]\$/.test(stored)
    let ok = false
    if (isBcrypt) {
      ok = bcrypt.compareSync(password, stored)
    } else {
      ok = allowPlain ? password === stored : false
    }
    if (!ok) return res.status(401).json({ message: 'Email hoặc mật khẩu không đúng' })

    const token = jwt.sign(
      { id: user.id, role: user.role, email: user.email, name: user.name },
      JWT_SECRET,
      { expiresIn: JWT_EXPIRES_IN }
    )
    return res.json({ token, user: sanitizeUser(user) })
  } catch (err) {
    return res.status(500).json({ message: 'Lỗi đăng nhập', error: err.message })
  }
}

export async function approveUser(req, res) {
  const id = Number(req.params.id)
  if (!Number.isFinite(id)) return res.status(400).json({ message: 'ID không hợp lệ' })
  try {
    const cur = await getUserFullById(id)
    if (!cur) return res.status(404).json({ message: 'Không tìm thấy người dùng' })
    if (cur.status === 1) {
      const u = await getUserByIdModel(id)
      return res.json(u)
    }
    const u = await approveUserById(id)
    return res.json(u)
  } catch (err) {
    return res.status(500).json({ message: 'Không thể duyệt người dùng', error: err.message })
  }
}