import * as AssetModel from '../../models/admin/assetModel.js'
  
export async function getAssets(req, res) {
  const page = Number(req.query.page || 1)
  const limit = Number(req.query.limit || 10)
  const category = String(req.query.category || '').trim()
  const status = req.query.status !== undefined ? Number(req.query.status) : undefined
  try {
    const result = await AssetModel.getAssets({ page, limit, category, status })
    return res.json(result)
  } catch (err) {
    return res.status(500).json({ message: 'Lỗi tải danh sách tài sản', error: err.message })
  }
}

export async function getAssetCategories(req, res) {
  try {
    const categories = await AssetModel.getAssetCategories()
    return res.json(categories)
  } catch (err) {
    return res.status(500).json({ message: 'Lỗi tải danh mục tài sản', error: err.message })
  }
}

export async function getAssetById(req, res) {
  const id = Number(req.params.id)
  if (!Number.isFinite(id)) return res.status(400).json({ message: 'ID không hợp lệ' })
  try {
    const asset = await AssetModel.getAssetById(id)
    if (!asset) return res.status(404).json({ message: 'Không tìm thấy tài sản' })
    return res.json(asset)
  } catch (err) {
    return res.status(500).json({ message: 'Lỗi tải tài sản', error: err.message })
  }
}

export async function createAsset(req, res) {
  const body = req.body || {}
  const code = String(body.code || '').trim()
  const name = String(body.name || '').trim()
  const category = body.category ? String(body.category) : null
  const purchase_date = body.purchase_date ? String(body.purchase_date) : null
  const unit_cost = body.unit_cost !== undefined ? Number(body.unit_cost) : null
  const status = body.status !== undefined ? Number(body.status) : 1

  if (!code || !name) return res.status(400).json({ message: 'code và name là bắt buộc' })
  if (!(status === 0 || status === 1)) return res.status(400).json({ message: 'status phải là 0 hoặc 1' })

  try {
    const dup = await AssetModel.findAssetByCode(code)
    if (dup) return res.status(409).json({ message: 'Mã tài sản đã tồn tại' })

    const created = await AssetModel.insertAsset({ code, name, category, purchase_date, unit_cost, status })
    return res.status(201).json(created)
  } catch (err) {
    return res.status(500).json({ message: 'Không thể tạo tài sản', error: err.message })
  }
}

export async function updateAsset(req, res) {
  const id = Number(req.params.id)
  if (!Number.isFinite(id)) return res.status(400).json({ message: 'ID không hợp lệ' })
  const body = req.body || {}
  try {
    const cur = await AssetModel.getAssetById(id)
    if (!cur) return res.status(404).json({ message: 'Không tìm thấy tài sản' })

    const nextCode = body.code !== undefined ? String(body.code) : cur.code
    if (nextCode !== cur.code) {
      const dup = await AssetModel.existsAssetCodeExcludingId(nextCode, id)
      if (dup) return res.status(409).json({ message: 'Mã tài sản đã tồn tại' })
    }

    const next = {
      code: nextCode,
      name: body.name !== undefined ? String(body.name) : cur.name,
      category: body.category !== undefined ? (body.category ? String(body.category) : null) : cur.category,
      purchase_date: body.purchase_date !== undefined ? (body.purchase_date ? String(body.purchase_date) : null) : cur.purchase_date,
      unit_cost: body.unit_cost !== undefined ? (body.unit_cost !== null ? Number(body.unit_cost) : null) : cur.unit_cost,
      status: body.status !== undefined ? Number(body.status) : cur.status,
    }
    if (!(next.status === 0 || next.status === 1)) return res.status(400).json({ message: 'status phải là 0 hoặc 1' })

    const updated = await AssetModel.updateAssetById(id, next)
    return res.json(updated)
  } catch (err) {
    return res.status(500).json({ message: 'Không thể cập nhật tài sản', error: err.message })
  }
}

export async function deleteAsset(req, res) {
  const id = Number(req.params.id)
  if (!Number.isFinite(id)) return res.status(400).json({ message: 'ID không hợp lệ' })
  try {
    const cur = await AssetModel.getAssetById(id)
    if (!cur) return res.status(404).json({ message: 'Không tìm thấy tài sản' })
    await AssetModel.deleteAssetById(id)
    return res.json(cur)
  } catch (err) {
    return res.status(500).json({ message: 'Không thể xóa tài sản', error: err.message })
  }
}