import fs from 'fs'
import path from 'path'
import {
  BACKUP_DIR,
  ensureDir,
  formatBytes,
  nowStamp,
  fetchAllTablesData,
  listBackups as listBackupsModel,
  createBackupRecord,
  getBackupById,
  deleteBackupById,
  resolveBackupPath,
  applyRestoration,
} from '../../models/admin/backupModel.js'

export async function listBackups(req, res) {
  try {
    const rows = await listBackupsModel()
    return res.json(rows)
  } catch (err) {
    return res.status(500).json({ message: 'Lỗi tải danh sách backup', error: err.message })
  }
}

export async function createBackup(req, res) {
  const userId = req.user?.id || null
  const name = (req.body?.name || `Backup ${new Date().toISOString()}`).slice(0, 255)
  try {
    await ensureDir(BACKUP_DIR)
    const data = await fetchAllTablesData()
    const content = JSON.stringify({ name, created_at: new Date().toISOString(), data }, null, 2)
    const filename = `backup-${nowStamp()}.json`
    const fullPath = path.join(BACKUP_DIR, filename)
    await fs.promises.writeFile(fullPath, content, 'utf-8')
    const st = await fs.promises.stat(fullPath)
    const sizeStr = formatBytes(st.size)
    const relPath = path.relative(process.cwd(), fullPath).replace(/\\/g, '/')
    const created = await createBackupRecord({ name, relPath, createdBy: userId, fileSize: sizeStr })
    return res.status(201).json(created)
  } catch (err) {
    return res.status(500).json({ message: 'Không thể tạo backup', error: err.message })
  }
}

export async function downloadBackup(req, res) {
  const id = Number(req.params.id)
  if (!Number.isFinite(id)) return res.status(400).json({ message: 'ID không hợp lệ' })
  try {
    const b = await getBackupById(id)
    if (!b) return res.status(404).json({ message: 'Không tìm thấy backup' })
    const fullPath = resolveBackupPath(b.path)
    if (!fs.existsSync(fullPath)) return res.status(404).json({ message: 'File backup không tồn tại trên máy chủ' })
    // Không ghi nhật ký tải về để tránh tạo thêm bảng

    res.setHeader('Content-Type', 'application/json')
    res.setHeader('Content-Disposition', `attachment; filename="${path.basename(fullPath)}"`)
    const stream = fs.createReadStream(fullPath)
    stream.on('error', (e) => res.status(500).end('Lỗi đọc file'))
    stream.pipe(res)
  } catch (err) {
    return res.status(500).json({ message: 'Không thể tải file backup', error: err.message })
  }
}

export async function listDownloadLog(req, res) {
  return res.status(400).json({ message: 'Tính năng nhật ký tải backup đã tắt' })
}

export async function deleteBackup(req, res) {
  const id = Number(req.params.id)
  if (!Number.isFinite(id)) return res.status(400).json({ message: 'ID không hợp lệ' })
  try {
    const b = await getBackupById(id)
    if (!b) return res.status(404).json({ message: 'Không tìm thấy backup' })
    await deleteBackupById(id)
    const fullPath = resolveBackupPath(b.path)
    try { await fs.promises.unlink(fullPath) } catch {}
    return res.json({ id })
  } catch (err) {
    return res.status(500).json({ message: 'Không thể xóa backup', error: err.message })
  }
}

export async function restoreBackup(req, res) {
  const id = Number(req.params.id)
  if (!Number.isFinite(id)) return res.status(400).json({ message: 'ID không hợp lệ' })
  const tablesToRestore = Array.isArray(req.body?.tables) ? req.body.tables : null
  try {
    const b = await getBackupById(id)
    if (!b) return res.status(404).json({ message: 'Không tìm thấy backup' })
    const fullPath = resolveBackupPath(b.path)
    const fileStr = await fs.promises.readFile(fullPath, 'utf-8')
    let parsed
    try {
      parsed = JSON.parse(fileStr)
    } catch (e) {
      return res.status(400).json({ message: 'Định dạng backup không hợp lệ (cần JSON do hệ thống tạo)' })
    }
    const data = parsed?.data || {}
    const result = await applyRestoration(data, tablesToRestore)
    return res.json(result)
  } catch (err) {
    return res.status(500).json({ message: 'Không thể phục hồi', error: err.message })
  }
}

export async function listSchedules(req, res) {
  return res.status(400).json({ message: 'Tính năng lịch sao lưu đã tắt' })
}

export async function createSchedule(req, res) {
  return res.status(400).json({ message: 'Tính năng lịch sao lưu đã tắt' })
}

export async function deleteSchedule(req, res) {
  return res.status(400).json({ message: 'Tính năng lịch sao lưu đã tắt' })
}

export async function toggleSchedule(req, res) {
  return res.status(400).json({ message: 'Tính năng lịch sao lưu đã tắt' })
}

export async function runSchedule(req, res) {
  return res.status(400).json({ message: 'Tính năng lịch sao lưu đã tắt' })
}