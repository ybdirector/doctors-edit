import { Hono } from 'hono'

type Bindings = { DB: D1Database }
const dashboard = new Hono<{ Bindings: Bindings }>()

// GET /api/dashboard/overview - 메인 대시보드 통계
dashboard.get('/overview', async (c) => {
  const [hospitalStats, productStats, contractStats, distributionStats, recentActivity, notifications] = await Promise.all([
    c.env.DB.prepare(`
      SELECT
        COUNT(*) as total,
        SUM(CASE WHEN status='approved' THEN 1 ELSE 0 END) as approved,
        SUM(CASE WHEN status='pending' THEN 1 ELSE 0 END) as pending,
        SUM(CASE WHEN status='reviewing' THEN 1 ELSE 0 END) as reviewing
      FROM hospitals
    `).first(),

    c.env.DB.prepare(`
      SELECT
        COUNT(*) as total,
        SUM(CASE WHEN status='approved' THEN 1 ELSE 0 END) as approved,
        SUM(CASE WHEN status='pending' THEN 1 ELSE 0 END) as pending,
        SUM(CASE WHEN status='reviewing' THEN 1 ELSE 0 END) as reviewing
      FROM products
    `).first(),

    c.env.DB.prepare(`
      SELECT
        COUNT(*) as total,
        SUM(CASE WHEN status='active' THEN 1 ELSE 0 END) as active,
        SUM(CASE WHEN date(end_date) <= date('now', '+30 days') AND status='active' THEN 1 ELSE 0 END) as expiring_soon
      FROM contracts
    `).first(),

    c.env.DB.prepare(`
      SELECT
        COUNT(DISTINCT product_id) as products_listed,
        COUNT(*) as total_listings,
        SUM(CASE WHEN status='active' THEN 1 ELSE 0 END) as active_listings
      FROM product_distributions
    `).first(),

    c.env.DB.prepare(`
      SELECT entity_type, action, details, created_at
      FROM activity_logs
      ORDER BY created_at DESC
      LIMIT 10
    `).all(),

    c.env.DB.prepare(`
      SELECT * FROM notifications
      WHERE is_read = 0
      ORDER BY created_at DESC
      LIMIT 5
    `).all()
  ])

  return c.json({
    hospitals: hospitalStats,
    products: productStats,
    contracts: contractStats,
    distributions: distributionStats,
    recent_activity: recentActivity.results,
    unread_notifications: notifications.results
  })
})

// GET /api/dashboard/channel-performance - 채널별 성과
dashboard.get('/channel-performance', async (c) => {
  const rows = await c.env.DB.prepare(`
    SELECT
      dc.name,
      dc.channel_type,
      dc.platform,
      COUNT(pd.id) as product_count,
      SUM(CASE WHEN pd.status='active' THEN 1 ELSE 0 END) as active_count,
      AVG(pd.listing_price) as avg_price,
      dc.commission_rate
    FROM distribution_channels dc
    LEFT JOIN product_distributions pd ON dc.id = pd.channel_id
    WHERE dc.is_active = 1
    GROUP BY dc.id
    ORDER BY active_count DESC
  `).all()

  return c.json({ data: rows.results })
})

// GET /api/dashboard/pipeline - 현재 처리 파이프라인
dashboard.get('/pipeline', async (c) => {
  const [pendingHospitals, pendingProducts, draftContracts, expiringContracts] = await Promise.all([
    c.env.DB.prepare(`
      SELECT id, name, specialty, city, created_at FROM hospitals
      WHERE status IN ('pending', 'reviewing')
      ORDER BY created_at ASC LIMIT 5
    `).all(),

    c.env.DB.prepare(`
      SELECT p.id, p.name, p.brand, p.status, h.name as hospital_name, p.created_at
      FROM products p LEFT JOIN hospitals h ON p.hospital_id = h.id
      WHERE p.status IN ('pending', 'reviewing')
      ORDER BY p.created_at ASC LIMIT 5
    `).all(),

    c.env.DB.prepare(`
      SELECT c.id, c.contract_number, c.contract_type, h.name as hospital_name, c.created_at
      FROM contracts c LEFT JOIN hospitals h ON c.hospital_id = h.id
      WHERE c.status = 'draft'
      ORDER BY c.created_at ASC LIMIT 5
    `).all(),

    c.env.DB.prepare(`
      SELECT c.id, c.contract_number, c.end_date, h.name as hospital_name,
             julianday(c.end_date) - julianday('now') as days_remaining
      FROM contracts c LEFT JOIN hospitals h ON c.hospital_id = h.id
      WHERE c.status = 'active'
      AND date(c.end_date) <= date('now', '+30 days')
      ORDER BY c.end_date ASC LIMIT 5
    `).all()
  ])

  return c.json({
    pending_hospitals: pendingHospitals.results,
    pending_products: pendingProducts.results,
    draft_contracts: draftContracts.results,
    expiring_contracts: expiringContracts.results
  })
})

// GET /api/notifications - 알림 목록
dashboard.get('/notifications', async (c) => {
  const rows = await c.env.DB.prepare(`
    SELECT * FROM notifications ORDER BY created_at DESC LIMIT 20
  `).all()
  return c.json({ data: rows.results })
})

// PATCH /api/notifications/:id/read - 알림 읽음 처리
dashboard.patch('/notifications/:id/read', async (c) => {
  const id = c.req.param('id')
  await c.env.DB.prepare('UPDATE notifications SET is_read = 1 WHERE id = ?').bind(id).run()
  return c.json({ message: '알림이 읽음 처리되었습니다.' })
})

// PATCH /api/notifications/read-all - 전체 알림 읽음
dashboard.patch('/notifications/read-all', async (c) => {
  await c.env.DB.prepare('UPDATE notifications SET is_read = 1').run()
  return c.json({ message: '모든 알림이 읽음 처리되었습니다.' })
})

export default dashboard
