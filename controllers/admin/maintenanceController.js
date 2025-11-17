import * as MaintenanceModel from '../../models/admin/maintenanceModel.js'

export async function listMaintenance(req, res) {
  const asset_id = req.query.asset_id ? Number(req.query.asset_id) : undefined
  try {
    const rows = await MaintenanceModel.listMaintenance({ asset_id })
    return res.json(rows)
  } catch (err) {
    return res.status(500).json({ message: 'Lỗi tải lịch sử bảo trì', error: err.message })
  }
}

export async function createMaintenance(req, res) {
  const body = req.body || {}
  const asset_id = Number(body.asset_id)
  const maintained_at = body.maintained_at ? String(body.maintained_at) : null
  const description = body.description ? String(body.description) : null
  const cost = body.cost !== undefined ? Number(body.cost) : null

  if (!Number.isFinite(asset_id)) return res.status(400).json({ message: 'asset_id là bắt buộc' })
  try {
    const exists = await MaintenanceModel.assetExists(asset_id)
    if (!exists) return res.status(404).json({ message: 'Không tìm thấy tài sản' })

    const created = await MaintenanceModel.insertMaintenance({ asset_id, maintained_at, description, cost })
    return res.status(201).json(created)
  } catch (err) {
    return res.status(500).json({ message: 'Không thể tạo bảo trì', error: err.message })
  }
}

export async function deleteMaintenance(req, res) {
  const id = Number(req.params.id)
  if (!Number.isFinite(id)) return res.status(400).json({ message: 'ID không hợp lệ' })
  try {
    const exist = await MaintenanceModel.getMaintenanceById(id)
    if (!exist) return res.status(404).json({ message: 'Không tìm thấy bản ghi bảo trì' })
    await MaintenanceModel.deleteMaintenanceById(id)
    return res.json(exist)
  } catch (err) {
    return res.status(500).json({ message: 'Không thể xóa bảo trì', error: err.message })
  }
}

export async function updateMaintenance(req, res) {
  const id = Number(req.params.id)
  if (!Number.isFinite(id)) return res.status(400).json({ message: 'ID không hợp lệ' })
  const body = req.body || {}
  try {
    const cur = await MaintenanceModel.getMaintenanceById(id)
    if (!cur) return res.status(404).json({ message: 'Không tìm thấy bản ghi bảo trì' })

    const maintained_at = body.maintained_at !== undefined ? (body.maintained_at ? String(body.maintained_at) : null) : cur.maintained_at
    const description = body.description !== undefined ? (body.description ? String(body.description) : null) : cur.description
    const cost = body.cost !== undefined ? (body.cost !== null ? Number(body.cost) : null) : cur.cost

    const updated = await MaintenanceModel.updateMaintenanceById(id, { maintained_at, description, cost })
    return res.json(updated)
  } catch (err) {
    return res.status(500).json({ message: 'Không thể cập nhật bảo trì', error: err.message })
  }
}