import { Hono } from 'hono'

type Bindings = { DB: D1Database }
const products = new Hono<{ Bindings: Bindings }>()

// GET /api/products - 제품 목록
products.get('/', async (c) => {
  const status = c.req.query('status')
  const hospitalId = c.req.query('hospital_id')
  const categoryId = c.req.query('category_id')
  const search = c.req.query('search')
  const page = parseInt(c.req.query('page') || '1')
  const limit = parseInt(c.req.query('limit') || '20')
  const offset = (page - 1) * limit

  let query = `
    SELECT p.*, h.name as hospital_name, pc.name as category_name
    FROM products p
    LEFT JOIN hospitals h ON p.hospital_id = h.id
    LEFT JOIN product_categories pc ON p.category_id = pc.id
    WHERE 1=1
  `
  const params: any[] = []

  if (status) { query += ' AND p.status = ?'; params.push(status) }
  if (hospitalId) { query += ' AND p.hospital_id = ?'; params.push(hospitalId) }
  if (categoryId) { query += ' AND p.category_id = ?'; params.push(categoryId) }
  if (search) { query += ' AND (p.name LIKE ? OR p.brand LIKE ? OR p.sku LIKE ?)'; params.push(`%${search}%`, `%${search}%`, `%${search}%`) }

  query += ' ORDER BY p.created_at DESC LIMIT ? OFFSET ?'
  params.push(limit, offset)

  const rows = await c.env.DB.prepare(query).bind(...params).all()
  return c.json({ data: rows.results })
})

// GET /api/products/stats
products.get('/stats', async (c) => {
  const stats = await c.env.DB.prepare(`
    SELECT
      COUNT(*) as total,
      SUM(CASE WHEN status='approved' THEN 1 ELSE 0 END) as approved,
      SUM(CASE WHEN status='pending' THEN 1 ELSE 0 END) as pending,
      SUM(CASE WHEN status='reviewing' THEN 1 ELSE 0 END) as reviewing,
      SUM(CASE WHEN is_duty_free_eligible=1 THEN 1 ELSE 0 END) as duty_free_eligible,
      SUM(CASE WHEN is_online_eligible=1 THEN 1 ELSE 0 END) as online_eligible
    FROM products
  `).first()
  return c.json(stats)
})

// GET /api/products/categories
products.get('/categories', async (c) => {
  const rows = await c.env.DB.prepare('SELECT * FROM product_categories ORDER BY sort_order').all()
  return c.json({ data: rows.results })
})

// GET /api/products/:id
products.get('/:id', async (c) => {
  const id = c.req.param('id')
  const product = await c.env.DB.prepare(`
    SELECT p.*, h.name as hospital_name, pc.name as category_name
    FROM products p
    LEFT JOIN hospitals h ON p.hospital_id = h.id
    LEFT JOIN product_categories pc ON p.category_id = pc.id
    WHERE p.id = ?
  `).bind(id).first()

  if (!product) return c.json({ error: '제품을 찾을 수 없습니다.' }, 404)

  const distributions = await c.env.DB.prepare(`
    SELECT pd.*, dc.name as channel_name, dc.channel_type, dc.platform
    FROM product_distributions pd
    JOIN distribution_channels dc ON pd.channel_id = dc.id
    WHERE pd.product_id = ?
  `).bind(id).all()

  return c.json({ ...product, distributions: distributions.results })
})

// POST /api/products - 제품 등록
products.post('/', async (c) => {
  const body = await c.req.json()
  const {
    hospital_id, category_id, name, name_en, brand, sku, description,
    ingredients, usage_instructions, skin_type, main_benefit,
    price_hospital, price_duty_free, price_online, price_retail,
    stock_quantity, min_order_quantity, weight_g, volume_ml,
    country_of_origin, manufacturer, is_duty_free_eligible, is_online_eligible
  } = body

  if (!name || !brand || !sku || !price_hospital) {
    return c.json({ error: '제품명, 브랜드, SKU, 공급가는 필수입니다.' }, 400)
  }

  const existing = await c.env.DB.prepare('SELECT id FROM products WHERE sku = ?').bind(sku).first()
  if (existing) return c.json({ error: '이미 사용 중인 SKU입니다.' }, 409)

  const result = await c.env.DB.prepare(`
    INSERT INTO products (
      hospital_id, category_id, name, name_en, brand, sku, description,
      ingredients, usage_instructions, skin_type, main_benefit,
      price_hospital, price_duty_free, price_online, price_retail,
      stock_quantity, min_order_quantity, weight_g, volume_ml,
      country_of_origin, manufacturer, is_duty_free_eligible, is_online_eligible, status
    ) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,'pending')
  `).bind(
    hospital_id || null, category_id || null, name, name_en || null, brand, sku,
    description || null, ingredients || null, usage_instructions || null,
    skin_type || 'all', main_benefit || null,
    price_hospital, price_duty_free || null, price_online || null, price_retail || null,
    stock_quantity || 0, min_order_quantity || 1, weight_g || null, volume_ml || null,
    country_of_origin || '대한민국', manufacturer || null,
    is_duty_free_eligible ? 1 : 0, is_online_eligible ? 1 : 0
  ).run()

  const productId = result.meta.last_row_id

  await c.env.DB.prepare(`
    INSERT INTO notifications (type, title, message, related_id, related_type)
    VALUES ('product_submit', '새 제품 등록 요청', ?, ?, 'product')
  `).bind(`${name} 제품 등록 검토가 요청되었습니다.`, productId).run()

  return c.json({ id: productId, message: '제품이 등록되었습니다. 검토 후 승인됩니다.' }, 201)
})

// PATCH /api/products/:id/status - 제품 상태 변경
products.patch('/:id/status', async (c) => {
  const id = c.req.param('id')
  const { status, curator_notes, approved_by } = await c.req.json()

  const product = await c.env.DB.prepare('SELECT * FROM products WHERE id = ?').bind(id).first() as any
  if (!product) return c.json({ error: '제품을 찾을 수 없습니다.' }, 404)

  let updateQuery = 'UPDATE products SET status = ?, updated_at = CURRENT_TIMESTAMP'
  const params: any[] = [status]

  if (curator_notes) { updateQuery += ', curator_notes = ?'; params.push(curator_notes) }
  if (status === 'approved') {
    updateQuery += ', approved_at = CURRENT_TIMESTAMP, approved_by = ?'
    params.push(approved_by || 'admin')
  }
  updateQuery += ' WHERE id = ?'
  params.push(id)

  await c.env.DB.prepare(updateQuery).bind(...params).run()

  // 승인 시 자동 채널 배정
  if (status === 'approved') {
    await autoAssignChannels(c.env.DB, product, id)
  }

  return c.json({ message: `제품 상태가 ${status}로 변경되었습니다.` })
})

// PUT /api/products/:id - 제품 정보 수정
products.put('/:id', async (c) => {
  const id = c.req.param('id')
  const body = await c.req.json()

  const fields = ['name', 'name_en', 'brand', 'description', 'ingredients', 'usage_instructions',
    'skin_type', 'main_benefit', 'price_hospital', 'price_duty_free', 'price_online', 'price_retail',
    'stock_quantity', 'is_duty_free_eligible', 'is_online_eligible', 'category_id']

  const updates: string[] = []
  const params: any[] = []

  fields.forEach(field => {
    if (body[field] !== undefined) {
      updates.push(`${field} = ?`)
      params.push(body[field])
    }
  })

  if (updates.length === 0) return c.json({ error: '수정할 내용이 없습니다.' }, 400)

  updates.push('updated_at = CURRENT_TIMESTAMP')
  params.push(id)

  await c.env.DB.prepare(`UPDATE products SET ${updates.join(', ')} WHERE id = ?`).bind(...params).run()

  return c.json({ message: '제품 정보가 수정되었습니다.' })
})

// 자동 채널 배정 함수
async function autoAssignChannels(db: D1Database, product: any, productId: any) {
  const channelsToAssign: { channelId: number; price: number }[] = []

  if (product.is_duty_free_eligible) {
    // 면세점 채널 자동 배정
    channelsToAssign.push(
      { channelId: 1, price: product.price_duty_free || product.price_hospital * 1.5 },
      { channelId: 2, price: product.price_duty_free || product.price_hospital * 1.5 },
      { channelId: 3, price: product.price_duty_free || product.price_hospital * 1.5 }
    )
  }

  if (product.is_online_eligible) {
    // 온라인 채널 자동 배정
    channelsToAssign.push(
      { channelId: 4, price: product.price_online || product.price_hospital * 1.4 },
      { channelId: 5, price: product.price_online || product.price_hospital * 1.4 }
    )
  }

  for (const ch of channelsToAssign) {
    await db.prepare(`
      INSERT OR IGNORE INTO product_distributions (product_id, channel_id, status, listing_price, auto_assigned)
      VALUES (?, ?, 'active', ?, 1)
    `).bind(productId, ch.channelId, ch.price).run()
  }

  if (channelsToAssign.length > 0) {
    await db.prepare(`
      INSERT INTO activity_logs (entity_type, entity_id, action, actor, details)
      VALUES ('product', ?, 'auto_channel_assign', 'system', ?)
    `).bind(productId, JSON.stringify({ channels: channelsToAssign.map(c => c.channelId) })).run()
  }
}

export default products
