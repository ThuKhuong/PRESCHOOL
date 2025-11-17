import { fetchSummary } from '../../models/admin/reportsModel.js'

export async function getSummary(req, res) {
  try {
    const summary = await fetchSummary()
    return res.json(summary)
  } catch (err) {
    console.error('[reports] getSummary error:', err?.message || err)
    return res.status(500).json({ message: 'Không thể tải báo cáo tổng hợp', error: err.message })
  }
}