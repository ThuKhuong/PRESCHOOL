import { pool } from '../../db.js'

export async function fetchSummary() {
  const [
    usersTotalRes, usersByRoleRes, assetsSummaryRes, assetsByCategoryRes,
    classroomsTotalRes, classroomsByYearRes, maintenanceSummaryRes,
    allocationsTotalRes, topClassroomsRes, topExpensiveAssetsRes, topMaintenanceAssetsRes
  ] = await Promise.all([
    pool.query('SELECT COUNT(*)::int AS total FROM "user"'),
    pool.query('SELECT role, COUNT(*)::int AS count FROM "user" GROUP BY role'),
    pool.query('SELECT COUNT(*)::int AS total, SUM(CASE WHEN status=1 THEN 1 ELSE 0 END)::int AS active, SUM(CASE WHEN status=0 THEN 1 ELSE 0 END)::int AS inactive, COALESCE(SUM(unit_cost),0)::numeric AS total_value FROM asset'),
    pool.query("SELECT COALESCE(category, 'Khác') AS category, COUNT(*)::int AS count FROM asset GROUP BY COALESCE(category, 'Khác') ORDER BY count DESC LIMIT 7"),
    pool.query('SELECT COUNT(*)::int AS total FROM classroom'),
    pool.query('SELECT school_year, COUNT(*)::int AS count FROM classroom GROUP BY school_year ORDER BY school_year DESC'),
    pool.query('SELECT COUNT(*)::int AS total_records, COALESCE(SUM(cost),0)::numeric AS total_cost FROM maintenance'),
    pool.query('SELECT COUNT(*)::int AS total FROM asset_allocation'),
    pool.query("SELECT COALESCE(c.name, 'Chưa gán') AS classroom_name, COUNT(*)::int AS count FROM asset_allocation aa LEFT JOIN classroom c ON c.id = aa.classroom_id GROUP BY COALESCE(c.name, 'Chưa gán') ORDER BY count DESC LIMIT 5"),
    pool.query('SELECT name, unit_cost FROM asset WHERE unit_cost IS NOT NULL ORDER BY unit_cost DESC NULLS LAST LIMIT 5'),
    pool.query('SELECT a.name AS asset_name, COALESCE(SUM(m.cost),0)::numeric AS total_cost FROM maintenance m JOIN asset a ON a.id = m.asset_id GROUP BY a.name ORDER BY total_cost DESC LIMIT 5'),
  ])

  const users = {
    total: usersTotalRes.rows[0]?.total || 0,
    by_role: usersByRoleRes.rows,
  }

  const assetsSummaryRow = assetsSummaryRes.rows[0] || { total: 0, active: 0, inactive: 0, total_value: 0 }
  const assets = {
    total: assetsSummaryRow.total || 0,
    active: assetsSummaryRow.active || 0,
    inactive: assetsSummaryRow.inactive || 0,
    total_value: String(assetsSummaryRow.total_value || 0),
    by_category: assetsByCategoryRes.rows,
  }

  const classrooms = {
    total: classroomsTotalRes.rows[0]?.total || 0,
    by_year: classroomsByYearRes.rows,
  }

  const maintenanceRow = maintenanceSummaryRes.rows[0] || { total_records: 0, total_cost: 0 }
  const maintenance = {
    total_records: maintenanceRow.total_records || 0,
    total_cost: String(maintenanceRow.total_cost || 0),
  }

  const allocations = {
    total: allocationsTotalRes.rows[0]?.total || 0,
    top_classrooms: topClassroomsRes.rows,
  }

  const topMetrics = {
    top_expensive_assets: topExpensiveAssetsRes.rows,
    top_maintenance_cost_assets: topMaintenanceAssetsRes.rows,
  }

  const attendance = { available: false, message: 'Chưa triển khai' }
  const health = { available: false, message: 'Chưa triển khai' }
  const finance = {
    total_asset_value: assets.total_value,
    total_maintenance_cost: maintenance.total_cost,
  }

  return { users, assets, classrooms, maintenance, allocations, finance, attendance, health, topMetrics }
}