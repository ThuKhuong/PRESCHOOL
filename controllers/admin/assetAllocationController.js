import { pool } from "../../db.js";       
import {
  findAssetById,
  findClassroomById,
  getAllocations,
  insertAllocation,
  getAllocationById,
  updateAllocationById,
  deleteAllocationById,
} from "../../models/admin/assetAllocationModel.js"

export async function listAllocations(req, res) {
  const asset_id = req.query.asset_id ? Number(req.query.asset_id) : undefined;
  const classroom_id = req.query.classroom_id
    ? Number(req.query.classroom_id)
    : undefined;
  const whereParts = [];
  const params = [];
  if (asset_id) {
    whereParts.push(`aa.asset_id = $${params.length + 1}`);
    params.push(asset_id);
  }
  if (classroom_id) {
    whereParts.push(`aa.classroom_id = $${params.length + 1}`);
    params.push(classroom_id);
  }
  const where = whereParts.length ? `WHERE ${whereParts.join(" AND ")}` : "";

  try {
    const rows = await getAllocations({ asset_id, classroom_id });
    return res.json(rows);
  } catch (err) {
    return res
      .status(500)
      .json({ message: "Lỗi tải danh sách cấp phát", error: err.message });
  }
}

export async function createAllocation(req, res) {
  const body = req.body || {};
  const asset_id = Number(body.asset_id);
  const classroom_id =
    body.classroom_id !== undefined && body.classroom_id !== null
      ? Number(body.classroom_id)
      : null;
  const note = body.note ? String(body.note) : null;
  const assigned_at = body.assigned_at ? String(body.assigned_at) : null;

  if (!Number.isFinite(asset_id))
    return res.status(400).json({ message: "asset_id là bắt buộc" });
  try {
    const assetCheck = await findAssetById(asset_id);
    if (!assetCheck)
      return res.status(404).json({ message: "Không tìm thấy tài sản" });

    if (classroom_id !== null) {
      const classCheck = await findClassroomById(classroom_id);
      if (!classCheck)
        return res.status(404).json({ message: "Không tìm thấy lớp học" });
    }

    const created = await insertAllocation({
      asset_id,
      classroom_id,
      note,
      assigned_at,
    });
    return res.status(201).json(created);
  } catch (err) {
    return res
      .status(500)
      .json({ message: "Không thể cấp phát", error: err.message });
  }
}

export async function updateAllocation(req, res) {
  const id = Number(req.params.id);
  if (!Number.isFinite(id))
    return res.status(400).json({ message: "ID không hợp lệ" });
  const body = req.body || {};
  try {
    const cur = await getAllocationById(id);
    if (!cur)
      return res
        .status(404)
        .json({ message: "Không tìm thấy bản ghi cấp phát" });

    const classroom_id =
      body.classroom_id !== undefined
        ? body.classroom_id !== null
          ? Number(body.classroom_id)
          : null
        : cur.classroom_id;
    const note =
      body.note !== undefined
        ? body.note
          ? String(body.note)
          : null
        : cur.note;
    const assigned_at =
      body.assigned_at !== undefined
        ? body.assigned_at
          ? String(body.assigned_at)
          : null
        : cur.assigned_at;

    if (classroom_id !== null) {
      const classCheck = await findClassroomById(classroom_id);
      if (!classCheck)
        return res.status(404).json({ message: "Không tìm thấy lớp học" });
    }

    const updated = await updateAllocationById({
      id,
      classroom_id,
      note,
      assigned_at,
    });
    return res.json(updated);
  } catch (err) {
    return res
      .status(500)
      .json({ message: "Không thể cập nhật cấp phát", error: err.message });
  }
}

export async function deleteAllocation(req, res) {
  const id = Number(req.params.id);
  if (!Number.isFinite(id))
    return res.status(400).json({ message: "ID không hợp lệ" });
  try {
    const exist = await getAllocationById(id);
    if (!exist)
      return res
        .status(404)
        .json({ message: "Không tìm thấy bản ghi cấp phát" });
    await deleteAllocationById(id);
    return res.json(exist);
  } catch (err) {
    return res
      .status(500)
      .json({ message: "Không thể xóa cấp phát", error: err.message });
  }
}
