import { Hono } from 'hono'

type Bindings = { DB: D1Database }
const contracts = new Hono<{ Bindings: Bindings }>()

// GET /api/contracts - 계약 목록
contracts.get('/', async (c) => {
  const status = c.req.query('status')
  const hospitalId = c.req.query('hospital_id')
  const page = parseInt(c.req.query('page') || '1')
  const limit = parseInt(c.req.query('limit') || '20')
  const offset = (page - 1) * limit

  let query = `
    SELECT c.*, h.name as hospital_name, h.specialty
    FROM contracts c
    LEFT JOIN hospitals h ON c.hospital_id = h.id
    WHERE 1=1
  `
  const params: any[] = []

  if (status) { query += ' AND c.status = ?'; params.push(status) }
  if (hospitalId) { query += ' AND c.hospital_id = ?'; params.push(hospitalId) }
  query += ' ORDER BY c.created_at DESC LIMIT ? OFFSET ?'
  params.push(limit, offset)

  const rows = await c.env.DB.prepare(query).bind(...params).all()
  return c.json({ data: rows.results })
})

// GET /api/contracts/expiring - 만료 예정 계약
contracts.get('/expiring', async (c) => {
  const days = parseInt(c.req.query('days') || '30')
  const rows = await c.env.DB.prepare(`
    SELECT c.*, h.name as hospital_name, h.email as hospital_email
    FROM contracts c
    LEFT JOIN hospitals h ON c.hospital_id = h.id
    WHERE c.status = 'active'
    AND date(c.end_date) <= date('now', '+' || ? || ' days')
    AND date(c.end_date) >= date('now')
    ORDER BY c.end_date ASC
  `).bind(days).all()

  return c.json({ data: rows.results })
})

// GET /api/contracts/:id
contracts.get('/:id', async (c) => {
  const id = c.req.param('id')
  const contract = await c.env.DB.prepare(`
    SELECT c.*, h.name as hospital_name, h.director_name, h.email as hospital_email, h.phone as hospital_phone
    FROM contracts c
    LEFT JOIN hospitals h ON c.hospital_id = h.id
    WHERE c.id = ?
  `).bind(id).first()

  if (!contract) return c.json({ error: '계약을 찾을 수 없습니다.' }, 404)
  return c.json(contract)
})

// POST /api/contracts - 계약 생성
contracts.post('/', async (c) => {
  const body = await c.req.json()
  const {
    hospital_id, contract_type, start_date, end_date,
    commission_rate, minimum_order_value, payment_terms,
    territory, channels, terms_and_conditions, auto_renewal
  } = body

  if (!hospital_id || !contract_type || !start_date || !end_date) {
    return c.json({ error: '병원, 계약 유형, 기간은 필수입니다.' }, 400)
  }

  const hospital = await c.env.DB.prepare('SELECT id FROM hospitals WHERE id = ?').bind(hospital_id).first()
  if (!hospital) return c.json({ error: '병원을 찾을 수 없습니다.' }, 404)

  const contractNumber = `CONTRACT-${new Date().getFullYear()}-${String(Date.now()).slice(-6)}`

  const result = await c.env.DB.prepare(`
    INSERT INTO contracts (
      hospital_id, contract_number, contract_type, status, start_date, end_date,
      commission_rate, minimum_order_value, payment_terms, territory,
      channels, terms_and_conditions, auto_renewal
    ) VALUES (?, ?, ?, 'draft', ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).bind(
    hospital_id, contractNumber, contract_type, start_date, end_date,
    commission_rate || 0.15, minimum_order_value || 0,
    payment_terms || 'net30', territory || null,
    JSON.stringify(channels || ['hospital']),
    terms_and_conditions || null, auto_renewal ? 1 : 0
  ).run()

  await c.env.DB.prepare(`
    INSERT INTO activity_logs (entity_type, entity_id, action, actor, details)
    VALUES ('contract', ?, 'create', 'admin', ?)
  `).bind(result.meta.last_row_id, JSON.stringify({ contract_number: contractNumber, hospital_id })).run()

  return c.json({ id: result.meta.last_row_id, contract_number: contractNumber, message: '계약서가 생성되었습니다.' }, 201)
})

// PATCH /api/contracts/:id/sign - 계약 서명
contracts.patch('/:id/sign', async (c) => {
  const id = c.req.param('id')
  const { signed_by } = await c.req.json()

  await c.env.DB.prepare(`
    UPDATE contracts
    SET status = 'active', signed_at = CURRENT_TIMESTAMP, signed_by = ?, updated_at = CURRENT_TIMESTAMP
    WHERE id = ?
  `).bind(signed_by || 'hospital', id).run()

  await c.env.DB.prepare(`
    INSERT INTO activity_logs (entity_type, entity_id, action, actor, details)
    VALUES ('contract', ?, 'signed', ?, '{}')
  `).bind(id, signed_by || 'hospital').run()

  return c.json({ message: '계약이 서명 완료되었습니다.' })
})

// PATCH /api/contracts/:id/renew - 계약 갱신
contracts.patch('/:id/renew', async (c) => {
  const id = c.req.param('id')
  const contract = await c.env.DB.prepare('SELECT * FROM contracts WHERE id = ?').bind(id).first() as any
  if (!contract) return c.json({ error: '계약을 찾을 수 없습니다.' }, 404)

  const newEndDate = new Date(contract.end_date)
  newEndDate.setFullYear(newEndDate.getFullYear() + 1)

  const newContractNumber = `CONTRACT-${new Date().getFullYear()}-${String(Date.now()).slice(-6)}`
  const result = await c.env.DB.prepare(`
    INSERT INTO contracts (
      hospital_id, contract_number, contract_type, status, start_date, end_date,
      commission_rate, payment_terms, channels, auto_renewal
    ) VALUES (?, ?, ?, 'active', ?, ?, ?, ?, ?, ?)
  `).bind(
    contract.hospital_id, newContractNumber, contract.contract_type,
    contract.end_date, newEndDate.toISOString().split('T')[0],
    contract.commission_rate, contract.payment_terms, contract.channels, contract.auto_renewal
  ).run()

  await c.env.DB.prepare('UPDATE contracts SET status = "expired" WHERE id = ?').bind(id).run()

  return c.json({ id: result.meta.last_row_id, contract_number: newContractNumber, message: '계약이 갱신되었습니다.' })
})

// PATCH /api/contracts/:id/terminate - 계약 해지
contracts.patch('/:id/terminate', async (c) => {
  const id = c.req.param('id')
  const { reason } = await c.req.json()

  await c.env.DB.prepare(`
    UPDATE contracts SET status = 'terminated', updated_at = CURRENT_TIMESTAMP WHERE id = ?
  `).bind(id).run()

  await c.env.DB.prepare(`
    INSERT INTO activity_logs (entity_type, entity_id, action, actor, details)
    VALUES ('contract', ?, 'terminated', 'admin', ?)
  `).bind(id, JSON.stringify({ reason })).run()

  return c.json({ message: '계약이 해지되었습니다.' })
})

export default contracts
