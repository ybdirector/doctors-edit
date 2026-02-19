import { Hono } from 'hono'

type Bindings = { DB: D1Database }
const distributions = new Hono<{ Bindings: Bindings }>()

// GET /api/distributions/channels - 채널 목록
distributions.get('/channels', async (c) => {
  const channelType = c.req.query('type')
  let query = 'SELECT * FROM distribution_channels WHERE is_active = 1'
  const params: any[] = []

  if (channelType) { query += ' AND channel_type = ?'; params.push(channelType) }
  query += ' ORDER BY channel_type, name'

  const rows = await c.env.DB.prepare(query).bind(...params).all()
  return c.json({ data: rows.results })
})

// GET /api/distributions - 제품 유통 배정 목록
distributions.get('/', async (c) => {
  const productId = c.req.query('product_id')
  const channelId = c.req.query('channel_id')
  const status = c.req.query('status')
  const page = parseInt(c.req.query('page') || '1')
  const limit = parseInt(c.req.query('limit') || '20')
  const offset = (page - 1) * limit

  let query = `
    SELECT pd.*, p.name as product_name, p.brand, p.sku,
           dc.name as channel_name, dc.channel_type, dc.platform
    FROM product_distributions pd
    JOIN products p ON pd.product_id = p.id
    JOIN distribution_channels dc ON pd.channel_id = dc.id
    WHERE 1=1
  `
  const params: any[] = []

  if (productId) { query += ' AND pd.product_id = ?'; params.push(productId) }
  if (channelId) { query += ' AND pd.channel_id = ?'; params.push(channelId) }
  if (status) { query += ' AND pd.status = ?'; params.push(status) }
  query += ' ORDER BY pd.created_at DESC LIMIT ? OFFSET ?'
  params.push(limit, offset)

  const rows = await c.env.DB.prepare(query).bind(...params).all()
  return c.json({ data: rows.results })
})

// GET /api/distributions/stats - 유통 통계
distributions.get('/stats', async (c) => {
  const stats = await c.env.DB.prepare(`
    SELECT
      COUNT(DISTINCT pd.product_id) as total_products,
      COUNT(*) as total_assignments,
      SUM(CASE WHEN pd.status='active' THEN 1 ELSE 0 END) as active_assignments,
      SUM(CASE WHEN pd.auto_assigned=1 THEN 1 ELSE 0 END) as auto_assigned,
      COUNT(DISTINCT pd.channel_id) as active_channels
    FROM product_distributions pd
  `).first()

  const channelStats = await c.env.DB.prepare(`
    SELECT dc.name, dc.channel_type, dc.platform,
           COUNT(pd.id) as product_count,
           SUM(CASE WHEN pd.status='active' THEN 1 ELSE 0 END) as active_count
    FROM distribution_channels dc
    LEFT JOIN product_distributions pd ON dc.id = pd.channel_id
    WHERE dc.is_active = 1
    GROUP BY dc.id
    ORDER BY product_count DESC
  `).all()

  return c.json({ summary: stats, by_channel: channelStats.results })
})

// POST /api/distributions - 제품 채널 배정
distributions.post('/', async (c) => {
  const body = await c.req.json()
  const { product_id, channel_id, listing_price } = body

  if (!product_id || !channel_id) {
    return c.json({ error: '제품과 채널은 필수입니다.' }, 400)
  }

  const product = await c.env.DB.prepare('SELECT * FROM products WHERE id = ?').bind(product_id).first() as any
  if (!product) return c.json({ error: '제품을 찾을 수 없습니다.' }, 404)
  if (product.status !== 'approved') return c.json({ error: '승인된 제품만 채널에 배정할 수 있습니다.' }, 400)

  const existing = await c.env.DB.prepare(
    'SELECT id FROM product_distributions WHERE product_id = ? AND channel_id = ?'
  ).bind(product_id, channel_id).first()
  if (existing) return c.json({ error: '이미 해당 채널에 배정된 제품입니다.' }, 409)

  const channel = await c.env.DB.prepare('SELECT * FROM distribution_channels WHERE id = ?').bind(channel_id).first() as any

  // 채널별 가격 자동 계산
  let price = listing_price
  if (!price) {
    if (channel.channel_type === 'duty_free') price = product.price_duty_free || product.price_hospital * 1.5
    else if (channel.channel_type === 'online') price = product.price_online || product.price_hospital * 1.4
    else if (channel.channel_type === 'retail') price = product.price_retail || product.price_hospital * 1.6
    else price = product.price_hospital * 1.3
  }

  const result = await c.env.DB.prepare(`
    INSERT INTO product_distributions (product_id, channel_id, status, listing_price, auto_assigned)
    VALUES (?, ?, 'active', ?, 0)
  `).bind(product_id, channel_id, price).run()

  await c.env.DB.prepare(`
    INSERT INTO activity_logs (entity_type, entity_id, action, actor, details)
    VALUES ('product', ?, 'channel_assign', 'admin', ?)
  `).bind(product_id, JSON.stringify({ channel_id, channel_name: channel.name })).run()

  return c.json({ id: result.meta.last_row_id, message: '채널 배정이 완료되었습니다.' }, 201)
})

// POST /api/distributions/auto-assign - 자동 일괄 채널 배정
distributions.post('/auto-assign', async (c) => {
  const { product_ids } = await c.req.json()

  const results: any[] = []

  for (const productId of (product_ids || [])) {
    const product = await c.env.DB.prepare('SELECT * FROM products WHERE id = ? AND status = "approved"')
      .bind(productId).first() as any

    if (!product) {
      results.push({ product_id: productId, success: false, reason: '승인된 제품이 아닙니다.' })
      continue
    }

    let assigned = 0

    if (product.is_duty_free_eligible) {
      for (const channelId of [1, 2, 3]) {
        const price = product.price_duty_free || product.price_hospital * 1.5
        await c.env.DB.prepare(`
          INSERT OR IGNORE INTO product_distributions (product_id, channel_id, status, listing_price, auto_assigned)
          VALUES (?, ?, 'active', ?, 1)
        `).bind(productId, channelId, price).run()
        assigned++
      }
    }

    if (product.is_online_eligible) {
      for (const channelId of [4, 5]) {
        const price = product.price_online || product.price_hospital * 1.4
        await c.env.DB.prepare(`
          INSERT OR IGNORE INTO product_distributions (product_id, channel_id, status, listing_price, auto_assigned)
          VALUES (?, ?, 'active', ?, 1)
        `).bind(productId, channelId, price).run()
        assigned++
      }
    }

    results.push({ product_id: productId, success: true, channels_assigned: assigned })
  }

  return c.json({ results, message: '자동 채널 배정이 완료되었습니다.' })
})

// PATCH /api/distributions/:id/status - 유통 배정 상태 변경
distributions.patch('/:id/status', async (c) => {
  const id = c.req.param('id')
  const { status, notes } = await c.req.json()

  await c.env.DB.prepare(`
    UPDATE product_distributions SET status = ?, notes = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?
  `).bind(status, notes || null, id).run()

  return c.json({ message: `유통 배정 상태가 ${status}로 변경되었습니다.` })
})

// DELETE /api/distributions/:id - 배정 해제
distributions.delete('/:id', async (c) => {
  const id = c.req.param('id')
  await c.env.DB.prepare('DELETE FROM product_distributions WHERE id = ?').bind(id).run()
  return c.json({ message: '채널 배정이 해제되었습니다.' })
})

export default distributions
