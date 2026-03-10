import { Hono } from 'hono'
import { cors } from 'hono/cors'
import { serveStatic } from 'hono/cloudflare-workers'
import hospitals from './routes/hospitals'
import products from './routes/products'
import contracts from './routes/contracts'
import distributions from './routes/distributions'
import dashboard from './routes/dashboard'
import { getAdminHTML } from './admin'

type Bindings = { DB: D1Database }

const app = new Hono<{ Bindings: Bindings }>()

// CORS
app.use('/api/*', cors())

// Static files
app.use('/static/*', serveStatic({ root: './public' }))

// API Routes
app.route('/api/hospitals', hospitals)
app.route('/api/products', products)
app.route('/api/contracts', contracts)
app.route('/api/distributions', distributions)
app.route('/api/dashboard', dashboard)

// Health check
app.get('/api/health', (c) => c.json({ status: 'ok', timestamp: new Date().toISOString() }))

// DB Init (자동 테이블 생성 - 첫 실행 시)
app.get('/api/init', async (c) => {
  try {
    const tables = [
      `CREATE TABLE IF NOT EXISTS product_categories (id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT NOT NULL, name_en TEXT, parent_id INTEGER, description TEXT, sort_order INTEGER DEFAULT 0, is_active INTEGER DEFAULT 1, created_at DATETIME DEFAULT CURRENT_TIMESTAMP)`,
      `CREATE TABLE IF NOT EXISTS distribution_channels (id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT NOT NULL, channel_type TEXT NOT NULL, platform TEXT, contact_person TEXT, contact_email TEXT, contact_phone TEXT, commission_rate REAL DEFAULT 0.20, payment_cycle TEXT DEFAULT 'monthly', is_active INTEGER DEFAULT 1, notes TEXT, created_at DATETIME DEFAULT CURRENT_TIMESTAMP)`,
      `CREATE TABLE IF NOT EXISTS hospitals (id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT NOT NULL, registration_number TEXT UNIQUE NOT NULL, director_name TEXT NOT NULL, specialty TEXT NOT NULL, address TEXT NOT NULL, city TEXT NOT NULL, phone TEXT NOT NULL, email TEXT UNIQUE NOT NULL, website TEXT, bed_count INTEGER DEFAULT 0, status TEXT DEFAULT 'pending', tier TEXT DEFAULT 'standard', partnership_date TEXT, contract_expiry TEXT, notes TEXT, created_at DATETIME DEFAULT CURRENT_TIMESTAMP, updated_at DATETIME DEFAULT CURRENT_TIMESTAMP)`,
      `CREATE TABLE IF NOT EXISTS hospital_contacts (id INTEGER PRIMARY KEY AUTOINCREMENT, hospital_id INTEGER NOT NULL, name TEXT NOT NULL, position TEXT, phone TEXT, email TEXT, is_primary INTEGER DEFAULT 0, created_at DATETIME DEFAULT CURRENT_TIMESTAMP)`,
      `CREATE TABLE IF NOT EXISTS products (id INTEGER PRIMARY KEY AUTOINCREMENT, hospital_id INTEGER, category_id INTEGER, name TEXT NOT NULL, name_en TEXT, brand TEXT NOT NULL, sku TEXT UNIQUE NOT NULL, description TEXT, ingredients TEXT, usage_instructions TEXT, skin_type TEXT, main_benefit TEXT, price_hospital REAL NOT NULL, price_duty_free REAL, price_online REAL, price_retail REAL, stock_quantity INTEGER DEFAULT 0, min_order_quantity INTEGER DEFAULT 1, weight_g REAL, volume_ml REAL, country_of_origin TEXT DEFAULT 'Korea', manufacturer TEXT, certifications TEXT, images TEXT, status TEXT DEFAULT 'pending', is_duty_free_eligible INTEGER DEFAULT 0, is_online_eligible INTEGER DEFAULT 0, curator_notes TEXT, approved_at DATETIME, approved_by TEXT, created_at DATETIME DEFAULT CURRENT_TIMESTAMP, updated_at DATETIME DEFAULT CURRENT_TIMESTAMP)`,
      `CREATE TABLE IF NOT EXISTS contracts (id INTEGER PRIMARY KEY AUTOINCREMENT, hospital_id INTEGER NOT NULL, contract_number TEXT UNIQUE NOT NULL, contract_type TEXT NOT NULL, status TEXT DEFAULT 'draft', start_date TEXT NOT NULL, end_date TEXT NOT NULL, commission_rate REAL DEFAULT 0.15, minimum_order_value REAL DEFAULT 0, payment_terms TEXT DEFAULT 'net30', territory TEXT, channels TEXT, terms_and_conditions TEXT, auto_renewal INTEGER DEFAULT 1, signed_at DATETIME, signed_by TEXT, document_url TEXT, created_at DATETIME DEFAULT CURRENT_TIMESTAMP, updated_at DATETIME DEFAULT CURRENT_TIMESTAMP)`,
      `CREATE TABLE IF NOT EXISTS product_distributions (id INTEGER PRIMARY KEY AUTOINCREMENT, product_id INTEGER NOT NULL, channel_id INTEGER NOT NULL, status TEXT DEFAULT 'pending', listing_price REAL, listing_date TEXT, delisting_date TEXT, auto_assigned INTEGER DEFAULT 0, notes TEXT, created_at DATETIME DEFAULT CURRENT_TIMESTAMP, updated_at DATETIME DEFAULT CURRENT_TIMESTAMP, UNIQUE(product_id, channel_id))`,
      `CREATE TABLE IF NOT EXISTS notifications (id INTEGER PRIMARY KEY AUTOINCREMENT, type TEXT NOT NULL, title TEXT NOT NULL, message TEXT NOT NULL, related_id INTEGER, related_type TEXT, is_read INTEGER DEFAULT 0, created_at DATETIME DEFAULT CURRENT_TIMESTAMP)`,
      `CREATE TABLE IF NOT EXISTS activity_logs (id INTEGER PRIMARY KEY AUTOINCREMENT, entity_type TEXT NOT NULL, entity_id INTEGER NOT NULL, action TEXT NOT NULL, actor TEXT, details TEXT, created_at DATETIME DEFAULT CURRENT_TIMESTAMP)`,
      `CREATE TABLE IF NOT EXISTS orders (id INTEGER PRIMARY KEY AUTOINCREMENT, order_number TEXT UNIQUE NOT NULL, hospital_id INTEGER, channel_id INTEGER, order_type TEXT NOT NULL, status TEXT DEFAULT 'pending', total_amount REAL NOT NULL, currency TEXT DEFAULT 'KRW', shipping_address TEXT, shipping_method TEXT, tracking_number TEXT, notes TEXT, ordered_at DATETIME DEFAULT CURRENT_TIMESTAMP, confirmed_at DATETIME, shipped_at DATETIME, delivered_at DATETIME)`,
      `CREATE TABLE IF NOT EXISTS order_items (id INTEGER PRIMARY KEY AUTOINCREMENT, order_id INTEGER NOT NULL, product_id INTEGER NOT NULL, quantity INTEGER NOT NULL, unit_price REAL NOT NULL, discount_rate REAL DEFAULT 0, subtotal REAL NOT NULL)`
    ]
    for (const sql of tables) {
      await c.env.DB.prepare(sql).run()
    }
    return c.json({ message: '데이터베이스 초기화 완료' })
  } catch (e: any) {
    return c.json({ error: e.message }, 500)
  }
})

// Seed Data
app.post('/api/seed', async (c) => {
  try {
    // Categories
    const categories = [
      [1,'스킨케어','Skincare',1], [2,'선케어','Sun Care',2], [3,'화이트닝','Whitening',3],
      [4,'안티에이징','Anti-Aging',4], [5,'세정/클렌징','Cleansing',5], [6,'마스크/팩','Mask & Pack',6],
      [7,'아이케어','Eye Care',7], [8,'바디케어','Body Care',8]
    ]
    for (const [id, name, name_en, sort] of categories) {
      await c.env.DB.prepare('INSERT OR IGNORE INTO product_categories (id, name, name_en, sort_order) VALUES (?,?,?,?)')
        .bind(id, name, name_en, sort).run()
    }

    // Distribution Channels
    const channels = [
      [1,'롯데면세점','duty_free','롯데면세점',0.25],[2,'신라면세점','duty_free','신라면세점',0.25],
      [3,'신세계면세점','duty_free','신세계면세점',0.25],[4,'쿠팡','online','쿠팡',0.15],
      [5,'네이버스마트스토어','online','네이버',0.05],[6,'올리브영','retail','올리브영',0.30],
      [7,'의료기기전문몰','hospital','병원전용',0.10],[8,'해외수출(일본)','export','Amazon Japan',0.20],
      [9,'해외수출(중국)','export','Tmall',0.18],[10,'무신사','online','무신사',0.15]
    ]
    for (const [id, name, type, platform, rate] of channels) {
      await c.env.DB.prepare('INSERT OR IGNORE INTO distribution_channels (id, name, channel_type, platform, commission_rate) VALUES (?,?,?,?,?)')
        .bind(id, name, type, platform, rate).run()
    }

    // Hospitals
    const hospitals_data = [
      [1,'강남피부과의원','123-45-67890','김민준','피부과','서울 강남구 테헤란로 123','서울','02-1234-5678','contact@gangnam-derm.com','approved','premium','2024-01-15','2025-01-14'],
      [2,'압구정성형외과','234-56-78901','이서연','성형외과','서울 강남구 압구정로 456','서울','02-2345-6789','info@apgujeong-ps.com','approved','vip','2023-06-01','2025-05-31'],
      [3,'청담피부과','345-67-89012','박지훈','피부과','서울 강남구 청담동 789','서울','02-3456-7890','hello@cheongdam-derm.com','approved','standard','2024-03-01','2025-02-28'],
      [4,'분당차병원피부과','456-78-90123','최수현','피부과','경기 성남시 분당구 야탑로 321','성남','031-4567-8901','bundang@chaderma.com','reviewing','standard',null,null],
      [5,'부산해운대피부과','567-89-01234','정도윤','피부과','부산 해운대구 해운대로 654','부산','051-5678-9012','busan@haeundae-derm.com','pending','standard',null,null]
    ]
    for (const [id,name,reg,dir,spec,addr,city,phone,email,status,tier,pdate,cdate] of hospitals_data) {
      await c.env.DB.prepare('INSERT OR IGNORE INTO hospitals (id,name,registration_number,director_name,specialty,address,city,phone,email,status,tier,partnership_date,contract_expiry) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?)')
        .bind(id,name,reg,dir,spec,addr,city,phone,email,status,tier,pdate,cdate).run()
    }

    // Products
    const prods = [
      [1,1,1,'닥터포뮬라 히알루론 세럼','Dr.Formula Hyaluronic Serum','닥터포뮬라','DF-HS-001',45000,68000,62000,75000,'approved',1,1,'hydrating','all'],
      [2,1,4,'리쥬브 앤티에이징 크림','Rejuve Anti-Aging Cream','닥터포뮬라','DF-AA-002',78000,115000,105000,130000,'approved',1,1,'anti-aging','dry'],
      [3,2,3,'브라이트닝 비타C 앰플','Brightening Vita-C Ampoule','압구정라보','AP-BC-001',55000,82000,75000,95000,'approved',1,1,'brightening','all'],
      [4,2,7,'아이리페어 아이크림','Eye Repair Eye Cream','압구정라보','AP-EC-002',42000,null,58000,70000,'approved',0,1,'anti-aging','sensitive'],
      [5,3,2,'선스크린 프로 SPF50+','Sunscreen Pro SPF50+','청담더마','CD-SS-001',28000,42000,38000,48000,'reviewing',1,1,'sun protection','oily'],
      [6,3,5,'딥클렌징 에효 폼','Deep Cleansing Enzyme Foam','청담더마','CD-CF-002',22000,null,32000,38000,'pending',0,1,'cleansing','combination']
    ]
    for (const [id,hid,cid,name,name_en,brand,sku,ph,pdf,po,pr,status,dfe,oe,benefit,skin] of prods) {
      await c.env.DB.prepare('INSERT OR IGNORE INTO products (id,hospital_id,category_id,name,name_en,brand,sku,price_hospital,price_duty_free,price_online,price_retail,status,is_duty_free_eligible,is_online_eligible,main_benefit,skin_type) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)')
        .bind(id,hid,cid,name,name_en,brand,sku,ph,pdf,po,pr,status,dfe,oe,benefit,skin).run()
    }

    // Contracts
    await c.env.DB.prepare("INSERT OR IGNORE INTO contracts (id,hospital_id,contract_number,contract_type,status,start_date,end_date,commission_rate,channels,signed_at) VALUES (1,1,'CONTRACT-2024-001','partnership','active','2024-01-15','2025-01-14',0.15,'[\"duty_free\",\"online\",\"hospital\"]','2024-01-12')").run()
    await c.env.DB.prepare("INSERT OR IGNORE INTO contracts (id,hospital_id,contract_number,contract_type,status,start_date,end_date,commission_rate,channels,signed_at) VALUES (2,2,'CONTRACT-2023-002','exclusive','active','2023-06-01','2025-05-31',0.12,'[\"duty_free\",\"online\",\"hospital\",\"export\"]','2023-05-28')").run()
    await c.env.DB.prepare("INSERT OR IGNORE INTO contracts (id,hospital_id,contract_number,contract_type,status,start_date,end_date,commission_rate,channels,signed_at) VALUES (3,3,'CONTRACT-2024-003','distribution','active','2024-03-01','2025-02-28',0.15,'[\"online\",\"hospital\"]','2024-02-25')").run()

    // Distributions
    const distData = [
      [1,1,68000],[1,2,68000],[1,4,62000],[1,5,62000],
      [2,1,115000],[2,3,115000],[2,4,105000],
      [3,1,82000],[3,2,82000],[3,4,75000],[3,8,92000],
      [4,4,58000],[4,5,58000]
    ]
    for (const [pid, cid, price] of distData) {
      await c.env.DB.prepare('INSERT OR IGNORE INTO product_distributions (product_id,channel_id,status,listing_price,auto_assigned) VALUES (?,?,\'active\',?,1)')
        .bind(pid, cid, price).run()
    }

    // Notifications
    await c.env.DB.prepare("INSERT OR IGNORE INTO notifications (id,type,title,message,related_id,related_type) VALUES (1,'hospital_apply','새 병원 입점 신청','부산해운대피부과에서 파트너십 신청을 제출했습니다.',5,'hospital')").run()
    await c.env.DB.prepare("INSERT OR IGNORE INTO notifications (id,type,title,message,related_id,related_type) VALUES (2,'product_submit','새 제품 등록 요청','청담피부과에서 딥클렌징 에효 폼 제품 등록을 요청했습니다.',6,'product')").run()
    await c.env.DB.prepare("INSERT OR IGNORE INTO notifications (id,type,title,message,related_id,related_type) VALUES (3,'contract_expiry','계약 만료 예정','강남피부과의원 계약이 30일 후 만료됩니다. 갱신을 검토해주세요.',1,'contract')").run()
    await c.env.DB.prepare("INSERT OR IGNORE INTO notifications (id,type,title,message,related_id,related_type) VALUES (4,'product_review','제품 심사 대기','선스크린 프로 SPF50+ 제품이 심사 대기 중입니다.',5,'product')").run()

    return c.json({ message: '샘플 데이터 시드 완료' })
  } catch (e: any) {
    return c.json({ error: e.message }, 500)
  }
})

// Admin Dashboard (내부 관리자 전용)
app.get('/admin', (c) => c.html(getAdminHTML()))
app.get('/admin/*', (c) => c.html(getAdminHTML()))

// Frontend - Landing Page (홈페이지) - DB 자동 초기화 포함
app.get('*', async (c) => {
  // DB 테이블 자동 생성 (없으면 생성, 있으면 무시)
  try {
    const tables = [
      `CREATE TABLE IF NOT EXISTS product_categories (id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT NOT NULL, name_en TEXT, parent_id INTEGER, description TEXT, sort_order INTEGER DEFAULT 0, is_active INTEGER DEFAULT 1, created_at DATETIME DEFAULT CURRENT_TIMESTAMP)`,
      `CREATE TABLE IF NOT EXISTS distribution_channels (id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT NOT NULL, channel_type TEXT NOT NULL, platform TEXT, contact_person TEXT, contact_email TEXT, contact_phone TEXT, commission_rate REAL DEFAULT 0.20, payment_cycle TEXT DEFAULT 'monthly', is_active INTEGER DEFAULT 1, notes TEXT, created_at DATETIME DEFAULT CURRENT_TIMESTAMP)`,
      `CREATE TABLE IF NOT EXISTS hospitals (id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT NOT NULL, registration_number TEXT UNIQUE NOT NULL, director_name TEXT NOT NULL, specialty TEXT NOT NULL, address TEXT NOT NULL, city TEXT NOT NULL, phone TEXT NOT NULL, email TEXT UNIQUE NOT NULL, website TEXT, bed_count INTEGER DEFAULT 0, status TEXT DEFAULT 'pending', tier TEXT DEFAULT 'standard', partnership_date TEXT, contract_expiry TEXT, notes TEXT, created_at DATETIME DEFAULT CURRENT_TIMESTAMP, updated_at DATETIME DEFAULT CURRENT_TIMESTAMP)`,
      `CREATE TABLE IF NOT EXISTS notifications (id INTEGER PRIMARY KEY AUTOINCREMENT, type TEXT NOT NULL, title TEXT NOT NULL, message TEXT NOT NULL, related_id INTEGER, related_type TEXT, is_read INTEGER DEFAULT 0, created_at DATETIME DEFAULT CURRENT_TIMESTAMP)`,
      `CREATE TABLE IF NOT EXISTS activity_logs (id INTEGER PRIMARY KEY AUTOINCREMENT, entity_type TEXT NOT NULL, entity_id INTEGER NOT NULL, action TEXT NOT NULL, actor TEXT, details TEXT, created_at DATETIME DEFAULT CURRENT_TIMESTAMP)`
    ]
    for (const sql of tables) {
      await c.env.DB.prepare(sql).run()
    }
  } catch(_) {}
  return c.html(getLandingHTML())
})

function getLandingHTML() {
  return `<!DOCTYPE html>
<html lang="ko">
<head>
  <meta charset="UTF-8"/>
  <meta name="viewport" content="width=device-width, initial-scale=1.0"/>
  <title>닥터스에딧 | 병원 전문 화장품 플랫폼</title>
  <link rel="preconnect" href="https://fonts.googleapis.com"/>
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin/>
  <link href="https://fonts.googleapis.com/css2?family=Noto+Sans+KR:wght@400;500;600;700;800&display=swap" rel="stylesheet"/>
  <script src="https://cdn.tailwindcss.com"></script>
  <link href="https://cdn.jsdelivr.net/npm/@fortawesome/fontawesome-free@6.4.0/css/all.min.css" rel="stylesheet"/>
  <script src="https://cdn.jsdelivr.net/npm/axios@1.6.0/dist/axios.min.js"></script>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    html { scroll-behavior: smooth; }
    body { font-family: 'Noto Sans KR', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; color: #1a1a2e; }

    /* Nav */
    .nav-wrap { position: fixed; top: 0; width: 100%; z-index: 100; transition: all 0.3s; }
    .nav-wrap.scrolled { background: rgba(255,255,255,0.95); backdrop-filter: blur(12px); box-shadow: 0 1px 20px rgba(0,0,0,0.08); }
    .nav-inner { max-width: 1200px; margin: 0 auto; padding: 0 24px; height: 72px; display: flex; align-items: center; justify-content: space-between; }
    .nav-logo { font-size: 22px; font-weight: 800; background: linear-gradient(135deg, #1e3a5f, #0ea5e9); -webkit-background-clip: text; -webkit-text-fill-color: transparent; }
    .nav-links { display: flex; gap: 32px; align-items: center; }
    .nav-links a { font-size: 15px; font-weight: 500; color: #374151; text-decoration: none; transition: color 0.2s; }
    .nav-links a:hover { color: #0ea5e9; }
    .nav-cta { background: linear-gradient(135deg, #1e3a5f, #0ea5e9); color: white !important; padding: 10px 24px; border-radius: 50px; font-weight: 600 !important; transition: all 0.2s !important; }
    .nav-cta:hover { transform: translateY(-2px); box-shadow: 0 8px 20px rgba(14,165,233,0.4) !important; }

    /* Hero */
    .hero { min-height: 100vh; background: linear-gradient(160deg, #0f172a 0%, #1e3a5f 40%, #0c4a6e 70%, #0e7490 100%); position: relative; overflow: hidden; display: flex; align-items: center; }
    .hero::before { content: ''; position: absolute; inset: 0; background: url("data:image/svg+xml,%3Csvg width='60' height='60' viewBox='0 0 60 60' xmlns='http://www.w3.org/2000/svg'%3E%3Cg fill='none' fill-rule='evenodd'%3E%3Cg fill='%23ffffff' fill-opacity='0.03'%3E%3Cpath d='M36 34v-4h-2v4h-4v2h4v4h2v-4h4v-2h-4zm0-30V0h-2v4h-4v2h4v4h2V6h4V4h-4zM6 34v-4H4v4H0v2h4v4h2v-4h4v-2H6zM6 4V0H4v4H0v2h4v4h2V6h4V4H6z'/%3E%3C/g%3E%3C/g%3E%3C/svg%3E"); }
    .hero-blob1 { position: absolute; width: 600px; height: 600px; border-radius: 50%; background: radial-gradient(circle, rgba(14,165,233,0.15) 0%, transparent 70%); top: -100px; right: -100px; }
    .hero-blob2 { position: absolute; width: 400px; height: 400px; border-radius: 50%; background: radial-gradient(circle, rgba(99,102,241,0.12) 0%, transparent 70%); bottom: -50px; left: 100px; }
    .hero-content { max-width: 1200px; margin: 0 auto; padding: 120px 24px 80px; position: relative; z-index: 2; display: grid; grid-template-columns: 1fr 1fr; gap: 80px; align-items: center; }
    .hero-badge { display: inline-flex; align-items: center; gap: 8px; background: rgba(255,255,255,0.1); border: 1px solid rgba(255,255,255,0.2); color: #7dd3fc; padding: 6px 16px; border-radius: 50px; font-size: 13px; font-weight: 500; margin-bottom: 24px; }
    .hero-title { font-size: 52px; font-weight: 800; color: white; line-height: 1.2; margin-bottom: 20px; }
    .hero-title span { background: linear-gradient(135deg, #38bdf8, #818cf8); -webkit-background-clip: text; -webkit-text-fill-color: transparent; }
    .hero-desc { font-size: 18px; color: rgba(255,255,255,0.7); line-height: 1.8; margin-bottom: 40px; }
    .hero-btns { display: flex; gap: 16px; flex-wrap: wrap; }
    .btn-hero-primary { background: linear-gradient(135deg, #0ea5e9, #6366f1); color: white; padding: 16px 36px; border-radius: 50px; font-size: 16px; font-weight: 700; border: none; cursor: pointer; transition: all 0.3s; text-decoration: none; display: inline-flex; align-items: center; gap: 8px; }
    .btn-hero-primary:hover { transform: translateY(-3px); box-shadow: 0 16px 40px rgba(14,165,233,0.5); }
    .btn-hero-outline { background: transparent; color: white; padding: 16px 36px; border-radius: 50px; font-size: 16px; font-weight: 600; border: 2px solid rgba(255,255,255,0.3); cursor: pointer; transition: all 0.3s; text-decoration: none; display: inline-flex; align-items: center; gap: 8px; }
    .btn-hero-outline:hover { background: rgba(255,255,255,0.1); border-color: white; }
    .hero-stats { display: grid; grid-template-columns: repeat(3, 1fr); gap: 20px; margin-top: 48px; padding-top: 40px; border-top: 1px solid rgba(255,255,255,0.1); }
    .hero-stat-num { font-size: 32px; font-weight: 800; color: white; }
    .hero-stat-label { font-size: 13px; color: rgba(255,255,255,0.5); margin-top: 4px; }
    .hero-visual { position: relative; }
    .hero-card { background: rgba(255,255,255,0.07); backdrop-filter: blur(20px); border: 1px solid rgba(255,255,255,0.12); border-radius: 20px; padding: 24px; color: white; }
    .hero-card-main { margin-bottom: 16px; }
    .hero-card-sm { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; }
    .hero-card-sm-item { background: rgba(255,255,255,0.05); border-radius: 12px; padding: 16px; text-align: center; }
    .product-tag { display: inline-flex; align-items: center; gap: 6px; background: rgba(14,165,233,0.2); border: 1px solid rgba(14,165,233,0.3); color: #7dd3fc; padding: 4px 12px; border-radius: 20px; font-size: 12px; margin: 3px; }
    .pulse-dot { width: 8px; height: 8px; border-radius: 50%; background: #34d399; animation: pulse 2s infinite; }
    @keyframes pulse { 0%,100% { opacity: 1; transform: scale(1); } 50% { opacity: 0.5; transform: scale(1.3); } }

    /* Sections */
    section { padding: 100px 0; }
    .container { max-width: 1200px; margin: 0 auto; padding: 0 24px; }
    .section-tag { display: inline-block; background: #e0f2fe; color: #0284c7; padding: 6px 16px; border-radius: 50px; font-size: 13px; font-weight: 600; margin-bottom: 16px; }
    .section-title { font-size: 40px; font-weight: 800; color: #0f172a; line-height: 1.25; margin-bottom: 16px; }
    .section-title span { color: #0ea5e9; }
    .section-desc { font-size: 17px; color: #64748b; line-height: 1.8; max-width: 560px; }

    /* Process */
    .process-bg { background: #f8fafc; }
    .process-grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 0; margin-top: 64px; position: relative; }
    .process-grid::before { content: ''; position: absolute; top: 40px; left: 12%; right: 12%; height: 2px; background: linear-gradient(90deg, #0ea5e9, #6366f1); z-index: 0; }
    .process-item { text-align: center; padding: 0 20px; position: relative; z-index: 1; }
    .process-icon { width: 80px; height: 80px; border-radius: 50%; background: white; border: 3px solid #0ea5e9; display: flex; align-items: center; justify-content: center; margin: 0 auto 20px; font-size: 28px; box-shadow: 0 8px 24px rgba(14,165,233,0.2); }
    .process-num { position: absolute; top: -8px; right: calc(50% - 48px); background: #0ea5e9; color: white; width: 24px; height: 24px; border-radius: 50%; font-size: 12px; font-weight: 700; display: flex; align-items: center; justify-content: center; }
    .process-title { font-size: 17px; font-weight: 700; color: #0f172a; margin-bottom: 8px; }
    .process-desc { font-size: 14px; color: #64748b; line-height: 1.6; }

    /* Benefits */
    .benefit-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 28px; margin-top: 64px; }
    .benefit-card { background: white; border-radius: 20px; padding: 36px 28px; box-shadow: 0 4px 20px rgba(0,0,0,0.06); border: 1px solid #f1f5f9; transition: all 0.3s; }
    .benefit-card:hover { transform: translateY(-6px); box-shadow: 0 20px 40px rgba(0,0,0,0.12); border-color: #bae6fd; }
    .benefit-icon { width: 56px; height: 56px; border-radius: 14px; display: flex; align-items: center; justify-content: center; font-size: 24px; margin-bottom: 20px; }
    .benefit-title { font-size: 20px; font-weight: 700; color: #0f172a; margin-bottom: 10px; }
    .benefit-desc { font-size: 15px; color: #64748b; line-height: 1.7; }

    /* Partners */
    .partners-bg { background: linear-gradient(135deg, #0f172a, #1e3a5f); }
    .channel-grid { display: grid; grid-template-columns: repeat(5, 1fr); gap: 16px; margin-top: 48px; }
    .channel-card { background: rgba(255,255,255,0.07); border: 1px solid rgba(255,255,255,0.12); border-radius: 16px; padding: 20px 16px; text-align: center; transition: all 0.3s; }
    .channel-card:hover { background: rgba(255,255,255,0.12); transform: translateY(-4px); }
    .channel-icon { font-size: 28px; margin-bottom: 10px; }
    .channel-name { font-size: 14px; font-weight: 600; color: white; margin-bottom: 4px; }
    .channel-type { font-size: 12px; color: rgba(255,255,255,0.5); }

    /* Testimonials */
    .testimonial-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 28px; margin-top: 64px; }
    .testimonial-card { background: white; border-radius: 20px; padding: 32px; box-shadow: 0 4px 20px rgba(0,0,0,0.06); border: 1px solid #f1f5f9; }
    .testimonial-stars { color: #f59e0b; margin-bottom: 16px; font-size: 16px; }
    .testimonial-text { font-size: 15px; color: #374151; line-height: 1.8; margin-bottom: 20px; font-style: italic; }
    .testimonial-author { display: flex; align-items: center; gap: 12px; }
    .testimonial-avatar { width: 44px; height: 44px; border-radius: 50%; background: linear-gradient(135deg, #0ea5e9, #6366f1); display: flex; align-items: center; justify-content: center; color: white; font-weight: 700; font-size: 16px; }
    .testimonial-name { font-weight: 700; color: #0f172a; font-size: 15px; }
    .testimonial-role { font-size: 13px; color: #94a3b8; }

    /* Apply Form */
    .apply-bg { background: linear-gradient(135deg, #f0f9ff, #e0f2fe, #f0fdf4); }
    .apply-wrap { display: grid; grid-template-columns: 1fr 1.4fr; gap: 80px; align-items: start; }
    .apply-info h2 { font-size: 38px; font-weight: 800; color: #0f172a; line-height: 1.3; margin-bottom: 20px; }
    .apply-info h2 span { color: #0ea5e9; }
    .apply-info p { font-size: 16px; color: #64748b; line-height: 1.8; margin-bottom: 32px; }
    .apply-checklist { list-style: none; }
    .apply-checklist li { display: flex; align-items: flex-start; gap: 12px; padding: 10px 0; border-bottom: 1px solid #e2e8f0; font-size: 15px; color: #374151; }
    .apply-checklist li:last-child { border: none; }
    .apply-checklist li i { color: #10b981; margin-top: 2px; flex-shrink: 0; }
    .form-card { background: white; border-radius: 24px; padding: 40px; box-shadow: 0 20px 60px rgba(0,0,0,0.1); }
    .form-card h3 { font-size: 22px; font-weight: 800; color: #0f172a; margin-bottom: 8px; }
    .form-card p { font-size: 14px; color: #94a3b8; margin-bottom: 28px; }
    .form-group { margin-bottom: 18px; }
    .form-row { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; }
    label { display: block; font-size: 13px; font-weight: 600; color: #374151; margin-bottom: 6px; }
    label span { color: #ef4444; }
    input, select, textarea { width: 100%; border: 1.5px solid #e2e8f0; border-radius: 10px; padding: 11px 14px; font-size: 14px; font-family: inherit; color: #0f172a; outline: none; transition: all 0.2s; background: #fafafa; }
    input:focus, select:focus, textarea:focus { border-color: #0ea5e9; background: white; box-shadow: 0 0 0 3px rgba(14,165,233,0.1); }
    .form-agree { display: flex; align-items: flex-start; gap: 10px; font-size: 13px; color: #64748b; }
    .form-agree input[type=checkbox] { width: 16px; height: 16px; margin-top: 2px; flex-shrink: 0; }
    .btn-submit { width: 100%; background: linear-gradient(135deg, #1e3a5f, #0ea5e9); color: white; border: none; padding: 16px; border-radius: 12px; font-size: 16px; font-weight: 700; cursor: pointer; transition: all 0.3s; margin-top: 8px; display: flex; align-items: center; justify-content: center; gap: 10px; }
    .btn-submit:hover { transform: translateY(-2px); box-shadow: 0 12px 30px rgba(14,165,233,0.4); }
    .btn-submit:disabled { opacity: 0.6; cursor: not-allowed; transform: none; }

    /* Success */
    .success-box { display: none; text-align: center; padding: 40px 20px; }
    .success-box.show { display: block; }
    .success-icon { width: 80px; height: 80px; background: linear-gradient(135deg, #10b981, #34d399); border-radius: 50%; display: flex; align-items: center; justify-content: center; margin: 0 auto 20px; font-size: 36px; color: white; }
    .success-box h3 { font-size: 24px; font-weight: 800; color: #0f172a; margin-bottom: 12px; }
    .success-box p { font-size: 15px; color: #64748b; line-height: 1.7; }

    /* FAQ */
    .faq-item { border-bottom: 1px solid #e2e8f0; }
    .faq-q { width: 100%; background: none; border: none; padding: 20px 0; display: flex; justify-content: space-between; align-items: center; font-size: 16px; font-weight: 600; color: #0f172a; cursor: pointer; text-align: left; }
    .faq-q i { transition: transform 0.3s; color: #0ea5e9; flex-shrink: 0; }
    .faq-q.open i { transform: rotate(180deg); }
    .faq-a { font-size: 15px; color: #64748b; line-height: 1.8; padding-bottom: 20px; display: none; }
    .faq-a.open { display: block; }

    /* Footer */
    footer { background: #0f172a; color: white; padding: 60px 0 32px; }
    .footer-inner { max-width: 1200px; margin: 0 auto; padding: 0 24px; }
    .footer-top { display: grid; grid-template-columns: 2fr 1fr 1fr 1fr; gap: 48px; margin-bottom: 48px; }
    .footer-logo { font-size: 22px; font-weight: 800; background: linear-gradient(135deg, #38bdf8, #818cf8); -webkit-background-clip: text; -webkit-text-fill-color: transparent; margin-bottom: 16px; }
    .footer-desc { font-size: 14px; color: rgba(255,255,255,0.5); line-height: 1.8; }
    .footer-col h4 { font-size: 14px; font-weight: 700; color: rgba(255,255,255,0.8); margin-bottom: 16px; letter-spacing: 0.05em; text-transform: uppercase; }
    .footer-col ul { list-style: none; }
    .footer-col ul li { margin-bottom: 10px; }
    .footer-col ul li a { font-size: 14px; color: rgba(255,255,255,0.5); text-decoration: none; transition: color 0.2s; }
    .footer-col ul li a:hover { color: #38bdf8; }
    .footer-bottom { border-top: 1px solid rgba(255,255,255,0.1); padding-top: 24px; display: flex; justify-content: space-between; align-items: center; }
    .footer-bottom p { font-size: 13px; color: rgba(255,255,255,0.4); }

    /* Toast */
    .toast { position: fixed; bottom: 28px; right: 28px; z-index: 99999; background: #059669; color: white; padding: 16px 28px; border-radius: 14px; font-weight: 600; font-size: 15px; display: flex; align-items: center; gap: 10px; box-shadow: 0 12px 32px rgba(0,0,0,0.3); animation: slideUp 0.3s ease; max-width: 420px; line-height: 1.5; }
    .toast.error { background: #dc2626; box-shadow: 0 12px 32px rgba(220,38,38,0.4); }
    @keyframes slideUp { from { transform: translateY(30px); opacity: 0; } to { transform: translateY(0); opacity: 1; } }

    /* Mobile */
    @media (max-width: 768px) {
      .hero-content { grid-template-columns: 1fr; gap: 48px; text-align: center; }
      .hero-visual { display: none; }
      .hero-title { font-size: 36px; }
      .hero-stats { grid-template-columns: repeat(3, 1fr); }
      .process-grid { grid-template-columns: 1fr 1fr; }
      .process-grid::before { display: none; }
      .benefit-grid { grid-template-columns: 1fr; }
      .channel-grid { grid-template-columns: repeat(2, 1fr); }
      .testimonial-grid { grid-template-columns: 1fr; }
      .apply-wrap { grid-template-columns: 1fr; gap: 40px; }
      .form-row { grid-template-columns: 1fr; }
      .footer-top { grid-template-columns: 1fr; gap: 32px; }
      .nav-links { display: none; }
      .section-title { font-size: 30px; }
    }
  </style>
</head>
<body>

<!-- Navigation -->
<nav class="nav-wrap" id="navbar">
  <div class="nav-inner">
    <div class="nav-logo">DoctorsEdit</div>
    <!-- (주)아이디어퍼스트 -->
    <div class="nav-links">
      <a href="#about">소개</a>
      <a href="#process">입점 과정</a>
      <a href="#benefits">파트너 혜택</a>
      <a href="#channels">유통 채널</a>
      <a href="#faq">FAQ</a>
      <a href="#apply" class="nav-cta">입점 신청하기</a>
    </div>
    <a href="#apply" class="nav-cta" style="display:none" id="mobile-cta">신청</a>
  </div>
</nav>

<!-- Hero -->
<section class="hero" id="home">
  <div class="hero-blob1"></div>
  <div class="hero-blob2"></div>
  <div class="hero-content">
    <div>
      <div class="hero-badge">
        <div class="pulse-dot"></div>
        병원 전문 화장품 유통 플랫폼
      </div>
      <h1 class="hero-title">
        병원의 신뢰가<br/>
        <span>전 채널로 이어지는</span><br/>
        새로운 방식
      </h1>
      <p class="hero-desc">
        닥터스에딧은 피부과·성형외과 등 의료 기관이 개발·큐레이션한 화장품을<br/>
        면세점, 온라인 커머스, 해외까지 자동으로 유통합니다.
      </p>
      <div class="hero-btns">
        <a href="#apply" class="btn-hero-primary">
          <i class="fas fa-hospital"></i> 병원 입점 신청
        </a>
        <a href="#process" class="btn-hero-outline">
          <i class="fas fa-play-circle"></i> 플랫폼 알아보기
        </a>
      </div>
      <div class="hero-stats">
        <div>
          <div class="hero-stat-num">150+</div>
          <div class="hero-stat-label">파트너 병원</div>
        </div>
        <div>
          <div class="hero-stat-num">10</div>
          <div class="hero-stat-label">유통 채널</div>
        </div>
        <div>
          <div class="hero-stat-num">98%</div>
          <div class="hero-stat-label">파트너 만족도</div>
        </div>
      </div>
    </div>
    <div class="hero-visual">
      <div class="hero-card">
        <div class="hero-card-main" style="margin-bottom:16px">
          <div style="display:flex;align-items:center;gap:10px;margin-bottom:12px">
            <div style="width:36px;height:36px;background:linear-gradient(135deg,#0ea5e9,#6366f1);border-radius:10px;display:flex;align-items:center;justify-content:center;color:white;font-size:16px">✓</div>
            <div>
              <div style="color:white;font-weight:700;font-size:14px">강남피부과 제품 승인 완료</div>
              <div style="color:rgba(255,255,255,0.5);font-size:12px">방금 전 · 3개 채널 자동 배정됨</div>
            </div>
          </div>
          <div>
            <span class="product-tag"><i class="fas fa-plane" style="font-size:10px"></i> 롯데면세점</span>
            <span class="product-tag"><i class="fas fa-plane" style="font-size:10px"></i> 신라면세점</span>
            <span class="product-tag"><i class="fas fa-laptop" style="font-size:10px"></i> 쿠팡</span>
            <span class="product-tag"><i class="fas fa-laptop" style="font-size:10px"></i> 네이버</span>
          </div>
        </div>
        <div class="hero-card-sm">
          <div class="hero-card-sm-item">
            <div style="font-size:28px;font-weight:800;color:#38bdf8">47</div>
            <div style="font-size:12px;color:rgba(255,255,255,0.5)">이번 달 신규 제품</div>
          </div>
          <div class="hero-card-sm-item">
            <div style="font-size:28px;font-weight:800;color:#a78bfa">12</div>
            <div style="font-size:12px;color:rgba(255,255,255,0.5)">신규 파트너 병원</div>
          </div>
          <div class="hero-card-sm-item">
            <div style="font-size:28px;font-weight:800;color:#34d399">98%</div>
            <div style="font-size:12px;color:rgba(255,255,255,0.5)">자동 배정율</div>
          </div>
          <div class="hero-card-sm-item">
            <div style="font-size:28px;font-weight:800;color:#fb923c">5.2억</div>
            <div style="font-size:12px;color:rgba(255,255,255,0.5)">월 유통 금액</div>
          </div>
        </div>
      </div>
    </div>
  </div>
</section>

<!-- About -->
<section id="about" style="background:white">
  <div class="container">
    <div style="display:grid;grid-template-columns:1fr 1fr;gap:80px;align-items:center">
      <div>
        <span class="section-tag">플랫폼 소개</span>
        <h2 class="section-title">병원이 만든 화장품,<br/><span>올바르게 유통합니다</span></h2>
        <p class="section-desc">
          의료진이 직접 개발하거나 검증한 화장품은 신뢰도가 높지만, 유통 채널 진입은 복잡합니다.
          닥터스에딧은 병원과 소비자 사이의 모든 유통 과정을 단일 플랫폼에서 자동화합니다.
        </p>
        <div style="margin-top:36px;display:grid;grid-template-columns:1fr 1fr;gap:20px">
          <div style="padding:20px;background:#f0f9ff;border-radius:14px;border-left:4px solid #0ea5e9">
            <div style="font-size:22px;font-weight:800;color:#0ea5e9">3일</div>
            <div style="font-size:14px;color:#374151;margin-top:4px">평균 입점 심사 기간</div>
          </div>
          <div style="padding:20px;background:#f0fdf4;border-radius:14px;border-left:4px solid #10b981">
            <div style="font-size:22px;font-weight:800;color:#10b981">자동</div>
            <div style="font-size:14px;color:#374151;margin-top:4px">채널 배정 및 계약 관리</div>
          </div>
          <div style="padding:20px;background:#faf5ff;border-radius:14px;border-left:4px solid #8b5cf6">
            <div style="font-size:22px;font-weight:800;color:#8b5cf6">10곳</div>
            <div style="font-size:14px;color:#374151;margin-top:4px">면세점·온라인 유통 채널</div>
          </div>
          <div style="padding:20px;background:#fff7ed;border-radius:14px;border-left:4px solid #f97316">
            <div style="font-size:22px;font-weight:800;color:#f97316">전담</div>
            <div style="font-size:14px;color:#374151;margin-top:4px">파트너 매니저 배정</div>
          </div>
        </div>
      </div>
      <div style="position:relative">
        <div style="background:linear-gradient(135deg,#f0f9ff,#e0f2fe);border-radius:24px;padding:40px">
          <div style="background:white;border-radius:16px;padding:24px;margin-bottom:16px;box-shadow:0 4px 16px rgba(0,0,0,0.06)">
            <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:16px">
              <span style="font-weight:700;color:#0f172a">유통 자동화 흐름</span>
              <span style="font-size:12px;color:#10b981;background:#d1fae5;padding:3px 10px;border-radius:20px">● 실시간 처리</span>
            </div>
            <div style="display:flex;flex-direction:column;gap:10px">
              <div style="display:flex;align-items:center;gap:12px;padding:10px 14px;background:#f8fafc;border-radius:10px">
                <span style="font-size:18px">🏥</span>
                <span style="font-size:14px;color:#374151">병원이 제품 등록</span>
                <span style="margin-left:auto;font-size:11px;color:#0ea5e9;background:#e0f2fe;padding:2px 8px;border-radius:20px">Step 1</span>
              </div>
              <div style="display:flex;align-items:center;justify-content:center;color:#94a3b8;font-size:18px">↓</div>
              <div style="display:flex;align-items:center;gap:12px;padding:10px 14px;background:#f8fafc;border-radius:10px">
                <span style="font-size:18px">🔍</span>
                <span style="font-size:14px;color:#374151">큐레이터 심사·승인</span>
                <span style="margin-left:auto;font-size:11px;color:#8b5cf6;background:#f3e8ff;padding:2px 8px;border-radius:20px">Step 2</span>
              </div>
              <div style="display:flex;align-items:center;justify-content:center;color:#94a3b8;font-size:18px">↓</div>
              <div style="display:flex;align-items:center;gap:12px;padding:10px 14px;background:#d1fae5;border-radius:10px;border:1px solid #a7f3d0">
                <span style="font-size:18px">🤖</span>
                <span style="font-size:14px;font-weight:600;color:#065f46">전 채널 자동 배정 완료!</span>
                <span style="margin-left:auto;font-size:11px;color:#10b981;background:#d1fae5;padding:2px 8px;border-radius:20px;border:1px solid #a7f3d0">Step 3</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</section>

<!-- Process -->
<section id="process" class="process-bg">
  <div class="container">
    <div style="text-align:center;margin-bottom:16px">
      <span class="section-tag">입점 프로세스</span>
    </div>
    <h2 class="section-title" style="text-align:center">4단계로 완성되는<br/><span>파트너십</span></h2>
    <div class="process-grid">
      <div class="process-item">
        <div class="process-icon" style="position:relative">
          🏥
          <div class="process-num">1</div>
        </div>
        <div class="process-title">입점 신청</div>
        <div class="process-desc">온라인 신청서 작성<br/>서류 간편 제출</div>
      </div>
      <div class="process-item">
        <div class="process-icon" style="position:relative">
          📋
          <div class="process-num">2</div>
        </div>
        <div class="process-title">서류 심사</div>
        <div class="process-desc">영업일 3일 이내<br/>전담 담당자 배정</div>
      </div>
      <div class="process-item">
        <div class="process-icon" style="position:relative">
          ✍️
          <div class="process-num">3</div>
        </div>
        <div class="process-title">계약 체결</div>
        <div class="process-desc">전자 계약서<br/>자동 발행·서명</div>
      </div>
      <div class="process-item">
        <div class="process-icon" style="position:relative">
          🚀
          <div class="process-num">4</div>
        </div>
        <div class="process-title">유통 시작</div>
        <div class="process-desc">전 채널 자동 배정<br/>즉시 판매 개시</div>
      </div>
    </div>
  </div>
</section>

<!-- Benefits -->
<section id="benefits" style="background:white">
  <div class="container">
    <span class="section-tag">파트너 혜택</span>
    <h2 class="section-title">병원이 선택하는<br/><span>5가지 이유</span></h2>
    <div class="benefit-grid">
      <div class="benefit-card">
        <div class="benefit-icon" style="background:#e0f2fe"><span style="font-size:26px">🤖</span></div>
        <div class="benefit-title">완전 자동화 유통</div>
        <div class="benefit-desc">제품 승인 즉시 면세점·온라인 전 채널에 자동 배정됩니다. 별도 업무 없이 유통이 시작됩니다.</div>
      </div>
      <div class="benefit-card">
        <div class="benefit-icon" style="background:#f0fdf4"><span style="font-size:26px">✈️</span></div>
        <div class="benefit-title">프리미엄 면세점 입점</div>
        <div class="benefit-desc">롯데·신라·신세계 3대 면세점 동시 입점. 국내외 관광객에게 병원 브랜드를 알립니다.</div>
      </div>
      <div class="benefit-card">
        <div class="benefit-icon" style="background:#faf5ff"><span style="font-size:26px">📊</span></div>
        <div class="benefit-title">실시간 통합 대시보드</div>
        <div class="benefit-desc">모든 채널의 판매·재고 현황을 하나의 화면에서 실시간으로 확인하세요.</div>
      </div>
      <div class="benefit-card">
        <div class="benefit-icon" style="background:#fff7ed"><span style="font-size:26px">📝</span></div>
        <div class="benefit-title">계약 자동 관리</div>
        <div class="benefit-desc">계약 생성부터 갱신까지 자동화. 만료 30일 전 자동 알림으로 놓치는 일이 없습니다.</div>
      </div>
      <div class="benefit-card">
        <div class="benefit-icon" style="background:#fef2f2"><span style="font-size:26px">🌏</span></div>
        <div class="benefit-title">글로벌 수출 지원</div>
        <div class="benefit-desc">일본 Amazon, 중국 Tmall 등 글로벌 플랫폼으로 수출을 지원합니다.</div>
      </div>
      <div class="benefit-card">
        <div class="benefit-icon" style="background:#f0fdf4"><span style="font-size:26px">👨‍💼</span></div>
        <div class="benefit-title">전담 파트너 매니저</div>
        <div class="benefit-desc">입점부터 운영까지 전담 매니저가 1:1로 지원합니다. 언제든 빠른 응대를 약속합니다.</div>
      </div>
    </div>
  </div>
</section>

<!-- Channels -->
<section id="channels" class="partners-bg">
  <div class="container">
    <div style="text-align:center;margin-bottom:16px">
      <span style="display:inline-block;background:rgba(255,255,255,0.1);color:#7dd3fc;padding:6px 16px;border-radius:50px;font-size:13px;font-weight:600">유통 채널 네트워크</span>
    </div>
    <h2 class="section-title" style="text-align:center;color:white">10개 프리미엄 채널<br/><span style="color:#38bdf8">동시 유통</span></h2>
    <div class="channel-grid">
      <div class="channel-card">
        <div class="channel-icon">✈️</div>
        <div class="channel-name">롯데면세점</div>
        <div class="channel-type">Duty Free</div>
      </div>
      <div class="channel-card">
        <div class="channel-icon">✈️</div>
        <div class="channel-name">신라면세점</div>
        <div class="channel-type">Duty Free</div>
      </div>
      <div class="channel-card">
        <div class="channel-icon">✈️</div>
        <div class="channel-name">신세계면세점</div>
        <div class="channel-type">Duty Free</div>
      </div>
      <div class="channel-card">
        <div class="channel-icon">🛒</div>
        <div class="channel-name">쿠팡</div>
        <div class="channel-type">Online</div>
      </div>
      <div class="channel-card">
        <div class="channel-icon">🟢</div>
        <div class="channel-name">네이버쇼핑</div>
        <div class="channel-type">Online</div>
      </div>
      <div class="channel-card">
        <div class="channel-icon">💚</div>
        <div class="channel-name">올리브영</div>
        <div class="channel-type">Retail</div>
      </div>
      <div class="channel-card">
        <div class="channel-icon">🏥</div>
        <div class="channel-name">병원 전용몰</div>
        <div class="channel-type">Hospital</div>
      </div>
      <div class="channel-card">
        <div class="channel-icon">⚫</div>
        <div class="channel-name">무신사</div>
        <div class="channel-type">Online</div>
      </div>
      <div class="channel-card">
        <div class="channel-icon">🇯🇵</div>
        <div class="channel-name">Amazon Japan</div>
        <div class="channel-type">Export</div>
      </div>
      <div class="channel-card">
        <div class="channel-icon">🇨🇳</div>
        <div class="channel-name">Tmall 天猫</div>
        <div class="channel-type">Export</div>
      </div>
    </div>
  </div>
</section>

<!-- Testimonials -->
<section id="reviews" style="background:#f8fafc">
  <div class="container">
    <div style="text-align:center;margin-bottom:16px">
      <span class="section-tag">파트너 후기</span>
    </div>
    <h2 class="section-title" style="text-align:center">파트너 병원이<br/><span>말합니다</span></h2>
    <div class="testimonial-grid">
      <div class="testimonial-card">
        <div class="testimonial-stars">★★★★★</div>
        <div class="testimonial-text">"제품 등록만 하면 면세점 입점까지 알아서 처리해줘서 정말 편합니다. 처음엔 반신반의했는데 실제로 열흘 만에 롯데면세점 온라인에 올라갔어요."</div>
        <div class="testimonial-author">
          <div class="testimonial-avatar">김</div>
          <div>
            <div class="testimonial-name">김민준 원장</div>
            <div class="testimonial-role">강남피부과의원 · 피부과 전문의</div>
          </div>
        </div>
      </div>
      <div class="testimonial-card">
        <div class="testimonial-stars">★★★★★</div>
        <div class="testimonial-text">"계약서 관리, 채널별 가격 관리를 일일이 하다가 지쳐있었는데, 닥터스에딧 입점 후 그런 행정 업무가 거의 사라졌습니다. 진료에만 집중할 수 있게 됐어요."</div>
        <div class="testimonial-author">
          <div class="testimonial-avatar">이</div>
          <div>
            <div class="testimonial-name">이서연 원장</div>
            <div class="testimonial-role">압구정성형외과 · 성형외과 전문의</div>
          </div>
        </div>
      </div>
      <div class="testimonial-card">
        <div class="testimonial-stars">★★★★★</div>
        <div class="testimonial-text">"중국 Tmall 진출을 꿈꿨는데 혼자서는 너무 복잡했습니다. 닥터스에딧을 통해 국내 승인 이후 해외 수출까지 한 번에 연결되니 정말 감사합니다."</div>
        <div class="testimonial-author">
          <div class="testimonial-avatar">박</div>
          <div>
            <div class="testimonial-name">박지훈 원장</div>
            <div class="testimonial-role">청담피부과 · 피부과 전문의</div>
          </div>
        </div>
      </div>
    </div>
  </div>
</section>

<!-- Apply Form -->
<section id="apply" class="apply-bg">
  <div class="container">
    <div class="apply-wrap">
      <div class="apply-info">
        <span class="section-tag">병원 파트너십 신청</span>
        <h2>지금 신청하고<br/><span>3일 안에</span><br/>답변 받으세요</h2>
        <p>입점 신청서 작성 후 영업일 기준 3일 이내 담당자가 직접 연락드립니다. 모든 과정이 무료입니다.</p>
        <ul class="apply-checklist">
          <li><i class="fas fa-check-circle"></i> <span>입점 심사 및 컨설팅 <strong>완전 무료</strong></span></li>
          <li><i class="fas fa-check-circle"></i> <span>전담 파트너 매니저 <strong>1:1 배정</strong></span></li>
          <li><i class="fas fa-check-circle"></i> <span>승인 즉시 <strong>전 채널 자동 배정</strong></span></li>
          <li><i class="fas fa-check-circle"></i> <span>계약서 자동 생성, <strong>전자 서명</strong> 지원</span></li>
          <li><i class="fas fa-check-circle"></i> <span>면세점·온라인·해외 <strong>10개 채널</strong> 동시 입점</span></li>
          <li><i class="fas fa-check-circle"></i> <span>실시간 대시보드로 <strong>통합 현황 관리</strong></span></li>
        </ul>
      </div>
      <div>
        <div class="form-card" id="form-card">
          <h3>병원 입점 신청서</h3>
          <p>아래 정보를 입력하시면 담당자가 3일 내 연락드립니다.</p>
          <form id="apply-form" onsubmit="submitApply(event)">
            <div class="form-row">
              <div class="form-group">
                <label>병원명 <span>*</span></label>
                <input type="text" id="f-name" placeholder="예: 강남피부과의원"/>
              </div>
              <div class="form-group">
                <label>진료과 <span>*</span></label>
                <select id="f-spec">
                  <option value="">선택해주세요</option>
                  <option>피부과</option>
                  <option>성형외과</option>
                  <option>안과</option>
                  <option>내과</option>
                  <option>가정의학과</option>
                  <option>정형외과</option>
                  <option>한의원</option>
                  <option>기타</option>
                </select>
              </div>
            </div>
            <div class="form-row">
              <div class="form-group">
                <label>대표원장명 <span>*</span></label>
                <input type="text" id="f-dir" placeholder="홍길동"/>
              </div>
              <div class="form-group">
                <label>사업자등록번호 <span>*</span></label>
                <input type="text" id="f-reg" placeholder="000-00-00000"/>
              </div>
            </div>
            <div class="form-row">
              <div class="form-group">
                <label>연락처 <span>*</span></label>
                <input type="tel" id="f-phone" placeholder="02-0000-0000"/>
              </div>
              <div class="form-group">
                <label>이메일 <span>*</span></label>
                <input type="text" id="f-email" placeholder="contact@hospital.com"/>
              </div>
            </div>
            <div class="form-row">
              <div class="form-group">
                <label>지역 <span>*</span></label>
                <select id="f-city">
                  <option value="">선택</option>
                  <option>서울</option><option>부산</option><option>인천</option>
                  <option>대구</option><option>대전</option><option>광주</option>
                  <option>수원</option><option>성남</option><option>기타</option>
                </select>
              </div>
              <div class="form-group">
                <label>병원 주소 <span>*</span></label>
                <input type="text" id="f-addr" placeholder="강남구 테헤란로 123"/>
              </div>
            </div>
            <div class="form-group">
              <label>병원 웹사이트 (선택)</label>
              <input type="text" id="f-web" placeholder="https://hospital.com (선택사항)"/>
            </div>
            <div class="form-group">
              <label>유통 희망 채널 (선택)</label>
              <div style="display:flex;flex-wrap:wrap;gap:8px;margin-top:6px">
                <label style="display:inline-flex;align-items:center;gap:6px;font-weight:400;font-size:13px;color:#374151;cursor:pointer"><input type="checkbox" name="ch" value="duty_free" style="width:14px;height:14px"> 면세점</label>
                <label style="display:inline-flex;align-items:center;gap:6px;font-weight:400;font-size:13px;color:#374151;cursor:pointer"><input type="checkbox" name="ch" value="online" style="width:14px;height:14px"> 온라인 커머스</label>
                <label style="display:inline-flex;align-items:center;gap:6px;font-weight:400;font-size:13px;color:#374151;cursor:pointer"><input type="checkbox" name="ch" value="retail" style="width:14px;height:14px"> 오프라인 소매</label>
                <label style="display:inline-flex;align-items:center;gap:6px;font-weight:400;font-size:13px;color:#374151;cursor:pointer"><input type="checkbox" name="ch" value="export" style="width:14px;height:14px"> 해외 수출</label>
              </div>
            </div>
            <div class="form-group">
              <label>추가 문의사항 (선택)</label>
              <textarea id="f-note" rows="3" placeholder="궁금한 점이나 특이사항을 자유롭게 적어주세요"></textarea>
            </div>
            <div class="form-agree">
              <input type="checkbox" id="f-agree" style="width:16px;height:16px;margin-top:2px;flex-shrink:0"/>
              <label for="f-agree" style="font-weight:400;font-size:13px;color:#64748b;cursor:pointer">
                개인정보 수집·이용에 동의합니다. 수집된 정보는 입점 심사 목적으로만 사용되며, 심사 완료 후 파기됩니다.
              </label>
            </div>
            <div id="form-error" style="display:none;background:#fef2f2;border:1px solid #fecaca;border-radius:10px;padding:12px 16px;margin-bottom:12px;font-size:14px;color:#dc2626;font-weight:500"></div>
            <button type="button" onclick="submitApply(event)" class="btn-submit" id="submit-btn">
              <i class="fas fa-paper-plane"></i> 입점 신청하기
            </button>
          </form>
          <div class="success-box" id="success-box">
            <div class="success-icon">✓</div>
            <h3>신청이 완료되었습니다!</h3>
            <p>입점 신청서가 정상적으로 접수되었습니다.<br/>영업일 기준 3일 이내 담당자가 <strong id="success-email"></strong>으로 연락드립니다.</p>
            <button onclick="resetForm()" style="margin-top:20px;background:#0ea5e9;color:white;border:none;padding:12px 28px;border-radius:10px;font-size:15px;font-weight:600;cursor:pointer">
              추가 신청하기
            </button>
          </div>
        </div>
      </div>
    </div>
  </div>
</section>

<!-- FAQ -->
<section id="faq" style="background:white">
  <div class="container">
    <div style="max-width:720px;margin:0 auto">
      <div style="text-align:center;margin-bottom:16px">
        <span class="section-tag">자주 묻는 질문</span>
      </div>
      <h2 class="section-title" style="text-align:center">FAQ</h2>
      <div style="margin-top:48px">
        <div class="faq-item">
          <button class="faq-q" onclick="toggleFaq(this)">
            입점 비용이 발생하나요?
            <i class="fas fa-chevron-down"></i>
          </button>
          <div class="faq-a">입점 심사, 계약 체결, 채널 배정 등 모든 초기 과정은 완전 무료입니다. 유통 발생 시 채널별 수수료가 발생하며, 이는 계약 체결 시 상세히 안내드립니다.</div>
        </div>
        <div class="faq-item">
          <button class="faq-q" onclick="toggleFaq(this)">
            입점 심사 기간은 얼마나 걸리나요?
            <i class="fas fa-chevron-down"></i>
          </button>
          <div class="faq-a">신청서 접수 후 영업일 기준 3일 이내 담당자가 연락드립니다. 서류 검토 및 계약 완료까지 통상 1~2주 소요됩니다.</div>
        </div>
        <div class="faq-item">
          <button class="faq-q" onclick="toggleFaq(this)">
            병원에서 판매하는 모든 화장품을 등록할 수 있나요?
            <i class="fas fa-chevron-down"></i>
          </button>
          <div class="faq-a">병원 자체 개발 제품 또는 의료진이 공식 큐레이션한 제품을 우선 등록할 수 있습니다. 전문 큐레이터가 성분·효능·안전성을 검토 후 승인합니다. 일반 리셀 제품은 제한될 수 있습니다.</div>
        </div>
        <div class="faq-item">
          <button class="faq-q" onclick="toggleFaq(this)">
            채널별 가격 관리는 어떻게 하나요?
            <i class="fas fa-chevron-down"></i>
          </button>
          <div class="faq-a">공급가를 등록하시면 채널별 권장 판매가가 자동 산정됩니다. 원하시면 직접 채널별 가격을 설정하실 수도 있으며, 대시보드에서 실시간 조정이 가능합니다.</div>
        </div>
        <div class="faq-item">
          <button class="faq-q" onclick="toggleFaq(this)">
            계약 해지는 어떻게 하나요?
            <i class="fas fa-chevron-down"></i>
          </button>
          <div class="faq-a">계약 만료일 30일 전 해지 의사를 통보하시면 자동 갱신 없이 계약이 종료됩니다. 위약금은 없으며, 진행 중인 주문은 정상 처리 후 종료됩니다.</div>
        </div>
      </div>
    </div>
  </div>
</section>

<!-- Footer -->
<footer>
  <div class="footer-inner">
    <div class="footer-top">
      <div>
        <div class="footer-logo">DoctorsEdit</div>
        <div style="font-size:13px;color:rgba(255,255,255,0.7);font-weight:600;margin-bottom:6px">(주)아이디어퍼스트</div>
        <div class="footer-desc">병원이 만든 신뢰를,<br/>모든 채널로 전달합니다.<br/><br/>닥터스에딧은 의료 기관과 소비자를 잇는<br/>병원 전문 화장품 유통 플랫폼입니다.</div>
      </div>
      <div class="footer-col">
        <h4>플랫폼</h4>
        <ul>
          <li><a href="#about">소개</a></li>
          <li><a href="#process">입점 프로세스</a></li>
          <li><a href="#benefits">파트너 혜택</a></li>
          <li><a href="#channels">유통 채널</a></li>
        </ul>
      </div>
      <div class="footer-col">
        <h4>지원</h4>
        <ul>
          <li><a href="#faq">FAQ</a></li>
          <li><a href="#apply">입점 신청</a></li>
          <li><a href="tel:02-3445-3333">파트너 문의</a></li>
        </ul>
      </div>
      <div class="footer-col">
        <h4>연락처</h4>
        <ul>
          <li><a href="tel:02-3445-3333">02-3445-3333</a></li>
          <li><a href="#">서울특별시 강남구 영동대로 602 6층</a></li>
        </ul>
      </div>
    </div>
    <div class="footer-bottom">
      <p>© 2026 DoctorsEdit. All rights reserved.</p>
      <p style="font-size:13px;color:rgba(255,255,255,0.3)">사업자등록번호: 261-81-05797</p>
    </div>
  </div>
</footer>

<script>
  // Navbar scroll effect
  window.addEventListener('scroll', () => {
    const nav = document.getElementById('navbar');
    if (window.scrollY > 60) nav.classList.add('scrolled');
    else nav.classList.remove('scrolled');
  });

  // FAQ toggle
  function toggleFaq(btn) {
    btn.classList.toggle('open');
    const ans = btn.nextElementSibling;
    ans.classList.toggle('open');
  }

  // Toast
  function showToast(msg, type='success') {
    // 기존 toast 제거
    document.querySelectorAll('.toast').forEach(el => el.remove());
    const t = document.createElement('div');
    t.className = 'toast ' + (type === 'error' ? 'error' : '');
    t.innerHTML = (type==='success' ? '✅ ' : '❌ ') + msg;
    // 클릭하면 닫기
    t.style.cursor = 'pointer';
    t.onclick = () => t.remove();
    document.body.appendChild(t);
    // 성공은 5초, 에러는 8초
    const duration = type === 'error' ? 8000 : 5000;
    setTimeout(() => { if(t.parentNode) t.remove(); }, duration);
  }

  // 폼 인라인 에러 표시
  function showFormError(msg) {
    const el = document.getElementById('form-error');
    if (!el) return;
    el.textContent = '⚠️ ' + msg;
    el.style.display = 'block';
    el.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }
  function hideFormError() {
    const el = document.getElementById('form-error');
    if (el) el.style.display = 'none';
  }

  // Submit apply form (type=button으로 브라우저 기본 검사 우회)
  async function submitApply(e) {
    if (e && e.preventDefault) e.preventDefault();
    hideFormError();

    const btn = document.getElementById('submit-btn');
    const name    = (document.getElementById('f-name')?.value || '').trim();
    const email   = (document.getElementById('f-email')?.value || '').trim();
    const regNum  = (document.getElementById('f-reg')?.value || '').trim();
    const dirName = (document.getElementById('f-dir')?.value || '').trim();
    const spec    = (document.getElementById('f-spec')?.value || '').trim();
    const addr    = (document.getElementById('f-addr')?.value || '').trim();
    const city    = (document.getElementById('f-city')?.value || '').trim();
    const phone   = (document.getElementById('f-phone')?.value || '').trim();
    const website = (document.getElementById('f-web')?.value || '').trim() || null;
    const agreed  = document.getElementById('f-agree')?.checked;

    // 필수 항목 검사
    const missing = [];
    if (!name)    missing.push('병원명');
    if (!spec)    missing.push('진료과');
    if (!dirName) missing.push('대표원장명');
    if (!regNum)  missing.push('사업자등록번호');
    if (!phone)   missing.push('연락처');
    if (!email)   missing.push('이메일');
    if (!city)    missing.push('지역');
    if (!addr)    missing.push('병원 주소');
    if (!agreed)  missing.push('개인정보 동의');

    if (missing.length > 0) {
      showFormError('다음 항목을 입력/확인해주세요: ' + missing.join(', '));
      showToast('필수 항목을 모두 입력해주세요.', 'error');
      return;
    }

    // 이메일 형식 검사
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      showFormError('올바른 이메일 형식이 아닙니다. (예: contact@hospital.com)');
      showToast('이메일 형식을 확인해주세요.', 'error');
      return;
    }

    btn.disabled = true;
    btn.innerHTML = '<span style="display:inline-block;width:18px;height:18px;border:2px solid white;border-top-color:transparent;border-radius:50%;animation:spin 0.8s linear infinite;margin-right:8px;vertical-align:middle"></span> 제출 중...';

    try {
      const res = await axios.post('/api/hospitals', {
        name, registration_number: regNum, director_name: dirName,
        specialty: spec, address: addr, city, phone, email, website
      });

      document.getElementById('apply-form').style.display = 'none';
      document.getElementById('success-email').textContent = email;
      document.getElementById('success-box').classList.add('show');
      showToast(name + ' 입점 신청이 완료되었습니다! 🎉');
    } catch(err) {
      let msg = '신청 처리 중 오류가 발생했습니다. 잠시 후 다시 시도해주세요.';
      if (err.response) {
        const serverErr = err.response.data?.error || '';
        if (serverErr.includes('이미 등록된')) {
          msg = '이미 등록된 이메일 또는 사업자번호입니다.\n이미 신청하셨거나 등록된 정보입니다. 문의: 02-3445-3333';
        } else if (serverErr) {
          msg = serverErr;
        } else if (err.response.status >= 500) {
          msg = '서버 오류가 발생했습니다. 잠시 후 다시 시도해주세요.';
        }
      } else if (!window.navigator.onLine) {
        msg = '인터넷 연결을 확인해주세요.';
      }
      showFormError(msg);
      showToast(msg.split('\n')[0], 'error');
      btn.disabled = false;
      btn.innerHTML = '<i class="fas fa-paper-plane"></i> 입점 신청하기';
    }
  }

  function resetForm() {
    document.getElementById('apply-form').reset();
    document.getElementById('apply-form').style.display = 'block';
    document.getElementById('success-box').classList.remove('show');
    document.getElementById('submit-btn').disabled = false;
    document.getElementById('submit-btn').innerHTML = '<i class="fas fa-paper-plane"></i> 입점 신청하기';
    hideFormError();
  }

  // Scroll animation
  const observer = new IntersectionObserver((entries) => {
    entries.forEach(e => {
      if (e.isIntersecting) {
        e.target.style.opacity = '1';
        e.target.style.transform = 'translateY(0)';
      }
    });
  }, { threshold: 0.1 });

  document.querySelectorAll('.benefit-card, .testimonial-card, .process-item, .channel-card').forEach(el => {
    el.style.opacity = '0';
    el.style.transform = 'translateY(20px)';
    el.style.transition = 'opacity 0.5s ease, transform 0.5s ease';
    observer.observe(el);
  });
</script>

<style>
  @keyframes spin { to { transform: rotate(360deg); } }
</style>
</body>
</html>`;
}

export default app
