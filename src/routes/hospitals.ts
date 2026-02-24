import { Hono } from 'hono'

type Bindings = { DB: D1Database }
const hospitals = new Hono<{ Bindings: Bindings }>()

// GET /api/hospitals - 병원 목록 조회
hospitals.get('/', async (c) => {
  const status = c.req.query('status')
  const tier = c.req.query('tier')
  const search = c.req.query('search')
  const page = parseInt(c.req.query('page') || '1')
  const limit = parseInt(c.req.query('limit') || '20')
  const offset = (page - 1) * limit

  let query = 'SELECT * FROM hospitals WHERE 1=1'
  const params: any[] = []

  if (status) { query += ' AND status = ?'; params.push(status) }
  if (tier) { query += ' AND tier = ?'; params.push(tier) }
  if (search) { query += ' AND (name LIKE ? OR director_name LIKE ? OR email LIKE ?)'; params.push(`%${search}%`, `%${search}%`, `%${search}%`) }

  query += ' ORDER BY created_at DESC LIMIT ? OFFSET ?'
  params.push(limit, offset)

  const countQuery = query.replace('SELECT *', 'SELECT COUNT(*) as total').replace(/ LIMIT \? OFFSET \?$/, '')
  const countParams = params.slice(0, -2)

  const [rows, countResult] = await Promise.all([
    c.env.DB.prepare(query).bind(...params).all(),
    c.env.DB.prepare(countQuery).bind(...countParams).first()
  ])

  return c.json({
    data: rows.results,
    pagination: { page, limit, total: (countResult as any)?.total || 0 }
  })
})

// GET /api/hospitals/stats - 병원 통계
hospitals.get('/stats', async (c) => {
  const stats = await c.env.DB.prepare(`
    SELECT
      COUNT(*) as total,
      SUM(CASE WHEN status='approved' THEN 1 ELSE 0 END) as approved,
      SUM(CASE WHEN status='pending' THEN 1 ELSE 0 END) as pending,
      SUM(CASE WHEN status='reviewing' THEN 1 ELSE 0 END) as reviewing,
      SUM(CASE WHEN status='rejected' THEN 1 ELSE 0 END) as rejected,
      SUM(CASE WHEN tier='vip' THEN 1 ELSE 0 END) as vip,
      SUM(CASE WHEN tier='premium' THEN 1 ELSE 0 END) as premium,
      SUM(CASE WHEN tier='standard' THEN 1 ELSE 0 END) as standard
    FROM hospitals
  `).first()
  return c.json(stats)
})

// GET /api/hospitals/:id - 병원 상세 조회
hospitals.get('/:id', async (c) => {
  const id = c.req.param('id')
  const hospital = await c.env.DB.prepare('SELECT * FROM hospitals WHERE id = ?').bind(id).first()
  if (!hospital) return c.json({ error: '병원을 찾을 수 없습니다.' }, 404)

  const products = await c.env.DB.prepare(
    'SELECT id, name, brand, status, price_hospital FROM products WHERE hospital_id = ?'
  ).bind(id).all()

  const contracts = await c.env.DB.prepare(
    'SELECT id, contract_number, contract_type, status, start_date, end_date FROM contracts WHERE hospital_id = ?'
  ).bind(id).all()

  return c.json({ ...hospital, products: products.results, contracts: contracts.results })
})

// POST /api/hospitals - 병원 입점 신청
hospitals.post('/', async (c) => {
  const body = await c.req.json()
  const { name, registration_number, director_name, specialty, address, city, phone, email, website, bed_count } = body

  if (!name || !registration_number || !director_name || !specialty || !address || !phone || !email) {
    return c.json({ error: '필수 정보를 모두 입력해주세요. (병원명, 사업자번호, 원장명, 전문과, 주소, 전화, 이메일)' }, 400)
  }
  // city가 없으면 address 앞부분에서 추출
  const resolvedCity = city || (address.split(' ')[0]) || '기타'

  const existing = await c.env.DB.prepare('SELECT id FROM hospitals WHERE email = ? OR registration_number = ?')
    .bind(email, registration_number).first()
  if (existing) return c.json({ error: '이미 등록된 이메일 또는 사업자번호입니다.' }, 409)

  const result = await c.env.DB.prepare(`
    INSERT INTO hospitals (name, registration_number, director_name, specialty, address, city, phone, email, website, bed_count, status)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending')
  `).bind(name, registration_number, director_name, specialty, address, resolvedCity, phone, email, website || null, bed_count || 0).run()

  // 알림/로그는 실패해도 신청은 성공으로 처리
  try {
    await c.env.DB.prepare(`
      INSERT INTO notifications (type, title, message, related_id, related_type)
      VALUES ('hospital_apply', '새 병원 입점 신청', ?, ?, 'hospital')
    `).bind(`${name}에서 파트너십 신청을 제출했습니다.`, result.meta.last_row_id).run()
  } catch(_) {}

  try {
    await c.env.DB.prepare(`
      INSERT INTO activity_logs (entity_type, entity_id, action, actor, details)
      VALUES ('hospital', ?, 'create', 'system', ?)
    `).bind(result.meta.last_row_id, JSON.stringify({ name, email })).run()
  } catch(_) {}

  return c.json({ id: result.meta.last_row_id, message: '입점 신청이 완료되었습니다.' }, 201)
})

// PATCH /api/hospitals/:id/status - 병원 상태 변경 (승인/거절)
hospitals.patch('/:id/status', async (c) => {
  const id = c.req.param('id')
  const { status, notes, tier } = await c.req.json()

  const validStatuses = ['pending', 'reviewing', 'approved', 'rejected', 'suspended']
  if (!validStatuses.includes(status)) return c.json({ error: '유효하지 않은 상태입니다.' }, 400)

  const hospital = await c.env.DB.prepare('SELECT * FROM hospitals WHERE id = ?').bind(id).first() as any
  if (!hospital) return c.json({ error: '병원을 찾을 수 없습니다.' }, 404)

  let updateQuery = 'UPDATE hospitals SET status = ?, updated_at = CURRENT_TIMESTAMP'
  const params: any[] = [status]

  if (status === 'approved') {
    updateQuery += ', partnership_date = date("now"), contract_expiry = date("now", "+1 year")'
  }
  if (tier) { updateQuery += ', tier = ?'; params.push(tier) }
  if (notes) { updateQuery += ', notes = ?'; params.push(notes) }

  updateQuery += ' WHERE id = ?'
  params.push(id)

  await c.env.DB.prepare(updateQuery).bind(...params).run()

  // 승인 시 자동 계약 생성
  if (status === 'approved') {
    const contractNumber = `CONTRACT-${new Date().getFullYear()}-${String(Date.now()).slice(-6)}`
    const startDate = new Date().toISOString().split('T')[0]
    const endDate = new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString().split('T')[0]

    await c.env.DB.prepare(`
      INSERT INTO contracts (hospital_id, contract_number, contract_type, status, start_date, end_date, commission_rate, channels)
      VALUES (?, ?, 'partnership', 'active', ?, ?, 0.15, '["hospital","online"]')
    `).bind(id, contractNumber, startDate, endDate).run()
  }

  await c.env.DB.prepare(`
    INSERT INTO activity_logs (entity_type, entity_id, action, actor, details)
    VALUES ('hospital', ?, ?, 'admin', ?)
  `).bind(id, `status_${status}`, JSON.stringify({ previous: hospital.status, new: status })).run()

  return c.json({ message: `병원 상태가 ${status}로 변경되었습니다.` })
})

// PUT /api/hospitals/:id - 병원 정보 수정
hospitals.put('/:id', async (c) => {
  const id = c.req.param('id')
  const body = await c.req.json()
  const { name, director_name, specialty, address, city, phone, website, bed_count, tier } = body

  await c.env.DB.prepare(`
    UPDATE hospitals SET name=?, director_name=?, specialty=?, address=?, city=?, phone=?, website=?, bed_count=?, tier=?, updated_at=CURRENT_TIMESTAMP
    WHERE id=?
  `).bind(name, director_name, specialty, address, city, phone, website, bed_count, tier, id).run()

  return c.json({ message: '병원 정보가 수정되었습니다.' })
})

export default hospitals
