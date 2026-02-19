import { Hono } from 'hono'
import { cors } from 'hono/cors'
import { serveStatic } from 'hono/cloudflare-workers'
import hospitals from './routes/hospitals'
import products from './routes/products'
import contracts from './routes/contracts'
import distributions from './routes/distributions'
import dashboard from './routes/dashboard'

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

// Frontend - Main App
app.get('*', (c) => {
  return c.html(getHTML())
})

function getHTML() {
  return `<!DOCTYPE html>
<html lang="ko">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>닥터스에딧 | 병원 전문 화장품 플랫폼</title>
  <script src="https://cdn.tailwindcss.com"></script>
  <link href="https://cdn.jsdelivr.net/npm/@fortawesome/fontawesome-free@6.4.0/css/all.min.css" rel="stylesheet"/>
  <script src="https://cdn.jsdelivr.net/npm/chart.js"></script>
  <script src="https://cdn.jsdelivr.net/npm/axios@1.6.0/dist/axios.min.js"></script>
  <style>
    * { box-sizing: border-box; }
    body { font-family: 'Segoe UI', -apple-system, BlinkMacSystemFont, sans-serif; background: #f8fafc; }
    .sidebar { width: 260px; min-height: 100vh; background: linear-gradient(180deg, #1e293b 0%, #0f172a 100%); transition: all 0.3s; }
    .sidebar-logo { background: linear-gradient(135deg, #06b6d4, #3b82f6); }
    .nav-item { transition: all 0.2s; border-radius: 8px; margin: 2px 8px; }
    .nav-item:hover, .nav-item.active { background: rgba(99,102,241,0.3); color: #a5b4fc; }
    .nav-item.active { background: rgba(99,102,241,0.4); border-left: 3px solid #6366f1; }
    .card { background: white; border-radius: 12px; box-shadow: 0 1px 3px rgba(0,0,0,0.08); }
    .stat-card { transition: transform 0.2s; }
    .stat-card:hover { transform: translateY(-2px); box-shadow: 0 8px 25px rgba(0,0,0,0.12); }
    .badge { display: inline-flex; align-items: center; padding: 2px 10px; border-radius: 999px; font-size: 12px; font-weight: 600; }
    .badge-pending { background: #fef3c7; color: #d97706; }
    .badge-reviewing { background: #dbeafe; color: #1d4ed8; }
    .badge-approved { background: #d1fae5; color: #065f46; }
    .badge-rejected { background: #fee2e2; color: #dc2626; }
    .badge-active { background: #d1fae5; color: #065f46; }
    .badge-draft { background: #f3f4f6; color: #6b7280; }
    .badge-expired { background: #fee2e2; color: #dc2626; }
    .badge-standard { background: #f3f4f6; color: #6b7280; }
    .badge-premium { background: #ede9fe; color: #7c3aed; }
    .badge-vip { background: #fef3c7; color: #b45309; }
    .btn-primary { background: linear-gradient(135deg, #6366f1, #3b82f6); color: white; border: none; padding: 8px 18px; border-radius: 8px; cursor: pointer; font-weight: 600; transition: all 0.2s; }
    .btn-primary:hover { opacity: 0.9; transform: translateY(-1px); }
    .btn-secondary { background: white; color: #374151; border: 1px solid #d1d5db; padding: 8px 18px; border-radius: 8px; cursor: pointer; font-weight: 500; transition: all 0.2s; }
    .btn-secondary:hover { background: #f9fafb; }
    .btn-success { background: #059669; color: white; border: none; padding: 6px 14px; border-radius: 6px; cursor: pointer; font-size: 13px; }
    .btn-danger { background: #dc2626; color: white; border: none; padding: 6px 14px; border-radius: 6px; cursor: pointer; font-size: 13px; }
    .btn-info { background: #0284c7; color: white; border: none; padding: 6px 14px; border-radius: 6px; cursor: pointer; font-size: 13px; }
    .page { display: none; }
    .page.active { display: block; }
    input, select, textarea { border: 1px solid #d1d5db; border-radius: 8px; padding: 8px 12px; width: 100%; font-size: 14px; outline: none; transition: border-color 0.2s; }
    input:focus, select:focus, textarea:focus { border-color: #6366f1; box-shadow: 0 0 0 3px rgba(99,102,241,0.1); }
    table { width: 100%; border-collapse: collapse; }
    th { background: #f8fafc; font-weight: 600; font-size: 13px; color: #6b7280; text-transform: uppercase; letter-spacing: 0.05em; }
    th, td { padding: 12px 16px; text-align: left; border-bottom: 1px solid #f1f5f9; }
    tr:hover { background: #f8fafc; }
    .modal-overlay { position: fixed; inset: 0; background: rgba(0,0,0,0.5); z-index: 1000; display: none; align-items: center; justify-content: center; }
    .modal-overlay.open { display: flex; }
    .modal { background: white; border-radius: 16px; width: 90%; max-width: 600px; max-height: 90vh; overflow-y: auto; padding: 28px; }
    .pipeline-item { display: flex; align-items: center; padding: 10px 12px; border-radius: 8px; background: #f8fafc; margin-bottom: 6px; }
    .notification-item { padding: 12px; border-radius: 8px; border-left: 3px solid #6366f1; background: #f8fafc; margin-bottom: 8px; cursor: pointer; }
    .notification-item.unread { background: #eef2ff; border-left-color: #6366f1; }
    .notification-item.read { background: #f9fafb; border-left-color: #d1d5db; opacity: 0.7; }
    .channel-tag { display: inline-flex; align-items: center; background: #e0f2fe; color: #0284c7; padding: 2px 8px; border-radius: 4px; font-size: 12px; margin: 2px; }
    .progress-bar { height: 6px; background: #e5e7eb; border-radius: 3px; overflow: hidden; }
    .progress-fill { height: 100%; background: linear-gradient(90deg, #6366f1, #3b82f6); border-radius: 3px; transition: width 0.5s; }
    @media (max-width: 768px) { .sidebar { width: 64px; } .sidebar .nav-label { display: none; } .sidebar .logo-text { display: none; } }
    .loading { display: inline-block; width: 20px; height: 20px; border: 2px solid #e5e7eb; border-top-color: #6366f1; border-radius: 50%; animation: spin 0.8s linear infinite; }
    @keyframes spin { to { transform: rotate(360deg); } }
    .toast { position: fixed; bottom: 24px; right: 24px; z-index: 9999; padding: 12px 20px; border-radius: 10px; color: white; font-weight: 500; animation: slideUp 0.3s ease; }
    .toast.success { background: #059669; }
    .toast.error { background: #dc2626; }
    @keyframes slideUp { from { transform: translateY(20px); opacity: 0; } to { transform: translateY(0); opacity: 1; } }
    .automation-card { background: linear-gradient(135deg, #6366f1 0%, #3b82f6 100%); color: white; border-radius: 12px; padding: 20px; }
    .workflow-step { display: flex; align-items: center; gap: 12px; padding: 12px; background: white; border-radius: 8px; margin-bottom: 8px; border-left: 4px solid #6366f1; }
    .workflow-step .step-icon { width: 36px; height: 36px; border-radius: 50%; background: #eef2ff; color: #6366f1; display: flex; align-items: center; justify-content: center; }
  </style>
</head>
<body class="bg-gray-50">
  <div class="flex h-screen overflow-hidden">
    <!-- Sidebar -->
    <aside class="sidebar flex-shrink-0 flex flex-col">
      <div class="sidebar-logo p-5 mb-4">
        <div class="flex items-center gap-3">
          <div class="w-10 h-10 bg-white bg-opacity-20 rounded-xl flex items-center justify-center text-white font-bold text-lg">D</div>
          <div class="logo-text">
            <div class="text-white font-bold text-lg leading-tight">닥터스에딧</div>
            <div class="text-blue-200 text-xs">병원 전문 화장품 플랫폼</div>
          </div>
        </div>
      </div>
      <nav class="flex-1 px-2">
        <div class="text-gray-500 text-xs font-semibold uppercase px-3 mb-2">메인</div>
        <a class="nav-item active flex items-center gap-3 p-3 cursor-pointer text-gray-300" onclick="showPage('dashboard')">
          <i class="fas fa-chart-line w-5"></i><span class="nav-label">대시보드</span>
        </a>
        <a class="nav-item flex items-center gap-3 p-3 cursor-pointer text-gray-300" onclick="showPage('notifications')">
          <i class="fas fa-bell w-5"></i><span class="nav-label">알림 <span id="notif-badge" class="ml-1 bg-red-500 text-white text-xs px-1.5 py-0.5 rounded-full hidden"></span></span>
        </a>
        <div class="text-gray-500 text-xs font-semibold uppercase px-3 mb-2 mt-4">파트너십</div>
        <a class="nav-item flex items-center gap-3 p-3 cursor-pointer text-gray-300" onclick="showPage('hospitals')">
          <i class="fas fa-hospital w-5"></i><span class="nav-label">병원 관리</span>
        </a>
        <a class="nav-item flex items-center gap-3 p-3 cursor-pointer text-gray-300" onclick="showPage('contracts')">
          <i class="fas fa-file-contract w-5"></i><span class="nav-label">계약 관리</span>
        </a>
        <div class="text-gray-500 text-xs font-semibold uppercase px-3 mb-2 mt-4">제품 & 유통</div>
        <a class="nav-item flex items-center gap-3 p-3 cursor-pointer text-gray-300" onclick="showPage('products')">
          <i class="fas fa-box w-5"></i><span class="nav-label">제품 관리</span>
        </a>
        <a class="nav-item flex items-center gap-3 p-3 cursor-pointer text-gray-300" onclick="showPage('distributions')">
          <i class="fas fa-share-nodes w-5"></i><span class="nav-label">유통 채널</span>
        </a>
        <div class="text-gray-500 text-xs font-semibold uppercase px-3 mb-2 mt-4">자동화</div>
        <a class="nav-item flex items-center gap-3 p-3 cursor-pointer text-gray-300" onclick="showPage('automation')">
          <i class="fas fa-robot w-5"></i><span class="nav-label">자동화 센터</span>
        </a>
        <a class="nav-item flex items-center gap-3 p-3 cursor-pointer text-gray-300" onclick="showPage('apply')">
          <i class="fas fa-plus-circle w-5"></i><span class="nav-label">병원 입점 신청</span>
        </a>
      </nav>
      <div class="p-4 border-t border-gray-700">
        <div class="flex items-center gap-3 text-gray-400">
          <div class="w-8 h-8 bg-indigo-600 rounded-full flex items-center justify-center text-white text-sm font-bold">A</div>
          <div class="nav-label"><div class="text-white text-sm">관리자</div><div class="text-xs">admin@doctorsedit.com</div></div>
        </div>
      </div>
    </aside>

    <!-- Main Content -->
    <main class="flex-1 overflow-y-auto">
      <!-- Header -->
      <header class="bg-white border-b px-6 py-4 flex items-center justify-between sticky top-0 z-10">
        <div>
          <h1 id="page-title" class="text-xl font-bold text-gray-800">대시보드</h1>
          <p id="page-subtitle" class="text-sm text-gray-500">플랫폼 현황 한눈에 보기</p>
        </div>
        <div class="flex items-center gap-3">
          <button class="btn-secondary text-sm" onclick="initAndSeed()">
            <i class="fas fa-database mr-1"></i>데이터 초기화
          </button>
          <button class="relative p-2 text-gray-500 hover:text-gray-700" onclick="showPage('notifications')">
            <i class="fas fa-bell text-lg"></i>
            <span id="header-notif-count" class="absolute -top-1 -right-1 bg-red-500 text-white text-xs w-5 h-5 rounded-full flex items-center justify-center hidden"></span>
          </button>
        </div>
      </header>

      <div class="p-6">

        <!-- 대시보드 페이지 -->
        <div id="page-dashboard" class="page active">
          <div class="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
            <div class="stat-card card p-5">
              <div class="flex items-center justify-between mb-3">
                <div class="w-10 h-10 bg-blue-100 rounded-xl flex items-center justify-center"><i class="fas fa-hospital text-blue-600"></i></div>
                <span class="text-green-500 text-sm font-semibold" id="stat-hospital-badge"></span>
              </div>
              <div class="text-2xl font-bold text-gray-800" id="stat-hospitals">-</div>
              <div class="text-sm text-gray-500">파트너 병원</div>
              <div class="mt-2 text-xs text-gray-400"><span id="stat-hospitals-pending">-</span>개 대기 중</div>
            </div>
            <div class="stat-card card p-5">
              <div class="flex items-center justify-between mb-3">
                <div class="w-10 h-10 bg-purple-100 rounded-xl flex items-center justify-center"><i class="fas fa-box text-purple-600"></i></div>
                <span class="text-green-500 text-sm font-semibold" id="stat-product-badge"></span>
              </div>
              <div class="text-2xl font-bold text-gray-800" id="stat-products">-</div>
              <div class="text-sm text-gray-500">등록 제품</div>
              <div class="mt-2 text-xs text-gray-400"><span id="stat-products-pending">-</span>개 심사 중</div>
            </div>
            <div class="stat-card card p-5">
              <div class="flex items-center justify-between mb-3">
                <div class="w-10 h-10 bg-green-100 rounded-xl flex items-center justify-center"><i class="fas fa-file-contract text-green-600"></i></div>
                <span id="stat-contract-expiring" class="text-yellow-500 text-sm font-semibold"></span>
              </div>
              <div class="text-2xl font-bold text-gray-800" id="stat-contracts">-</div>
              <div class="text-sm text-gray-500">활성 계약</div>
              <div class="mt-2 text-xs text-gray-400"><span id="stat-contracts-expiring">-</span>개 만료 예정</div>
            </div>
            <div class="stat-card card p-5">
              <div class="flex items-center justify-between mb-3">
                <div class="w-10 h-10 bg-cyan-100 rounded-xl flex items-center justify-center"><i class="fas fa-share-nodes text-cyan-600"></i></div>
              </div>
              <div class="text-2xl font-bold text-gray-800" id="stat-listings">-</div>
              <div class="text-sm text-gray-500">유통 배정</div>
              <div class="mt-2 text-xs text-gray-400"><span id="stat-channels">-</span>개 채널 운영</div>
            </div>
          </div>

          <div class="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
            <!-- 파이프라인 -->
            <div class="card p-5">
              <div class="flex items-center justify-between mb-4">
                <h3 class="font-bold text-gray-800">처리 파이프라인</h3>
                <span class="text-xs text-gray-500">실시간 업무 현황</span>
              </div>
              <div id="pipeline-content">
                <div class="flex justify-center py-8"><div class="loading"></div></div>
              </div>
            </div>

            <!-- 채널 성과 -->
            <div class="card p-5">
              <div class="flex items-center justify-between mb-4">
                <h3 class="font-bold text-gray-800">채널별 제품 배정</h3>
                <span class="text-xs text-gray-500">상위 채널</span>
              </div>
              <div id="channel-performance-content">
                <div class="flex justify-center py-8"><div class="loading"></div></div>
              </div>
            </div>
          </div>

          <!-- 최근 활동 -->
          <div class="card p-5">
            <h3 class="font-bold text-gray-800 mb-4">최근 활동 로그</h3>
            <div id="recent-activity-content">
              <div class="flex justify-center py-8"><div class="loading"></div></div>
            </div>
          </div>
        </div>

        <!-- 병원 관리 페이지 -->
        <div id="page-hospitals" class="page">
          <div class="flex justify-between items-center mb-4">
            <div class="flex gap-2">
              <input type="text" id="hospital-search" placeholder="병원명, 원장명 검색..." class="w-64" onkeyup="if(event.key==='Enter')loadHospitals()"/>
              <select id="hospital-status-filter" class="w-36" onchange="loadHospitals()">
                <option value="">전체 상태</option>
                <option value="pending">대기</option>
                <option value="reviewing">심사중</option>
                <option value="approved">승인</option>
                <option value="rejected">거절</option>
              </select>
              <select id="hospital-tier-filter" class="w-32" onchange="loadHospitals()">
                <option value="">전체 등급</option>
                <option value="standard">일반</option>
                <option value="premium">프리미엄</option>
                <option value="vip">VIP</option>
              </select>
            </div>
            <button class="btn-primary" onclick="showPage('apply')"><i class="fas fa-plus mr-2"></i>병원 등록</button>
          </div>
          <div class="card overflow-hidden">
            <table>
              <thead><tr>
                <th>병원명</th><th>진료과</th><th>원장</th><th>지역</th><th>등급</th><th>상태</th><th>파트너십</th><th>작업</th>
              </tr></thead>
              <tbody id="hospitals-table-body">
                <tr><td colspan="8" class="text-center py-8 text-gray-400"><div class="loading mx-auto"></div></td></tr>
              </tbody>
            </table>
          </div>
        </div>

        <!-- 계약 관리 페이지 -->
        <div id="page-contracts" class="page">
          <div class="flex justify-between items-center mb-4">
            <div class="flex gap-2">
              <select id="contract-status-filter" class="w-36" onchange="loadContracts()">
                <option value="">전체 상태</option>
                <option value="draft">초안</option>
                <option value="active">활성</option>
                <option value="expired">만료</option>
                <option value="terminated">해지</option>
              </select>
            </div>
            <button class="btn-primary" onclick="openContractModal()"><i class="fas fa-plus mr-2"></i>계약 생성</button>
          </div>

          <!-- 만료 예정 알림 -->
          <div id="expiring-contracts-alert" class="hidden mb-4"></div>

          <div class="card overflow-hidden">
            <table>
              <thead><tr>
                <th>계약번호</th><th>병원</th><th>유형</th><th>상태</th><th>기간</th><th>수수료율</th><th>채널</th><th>작업</th>
              </tr></thead>
              <tbody id="contracts-table-body">
                <tr><td colspan="8" class="text-center py-8 text-gray-400"><div class="loading mx-auto"></div></td></tr>
              </tbody>
            </table>
          </div>
        </div>

        <!-- 제품 관리 페이지 -->
        <div id="page-products" class="page">
          <div class="flex justify-between items-center mb-4">
            <div class="flex gap-2">
              <input type="text" id="product-search" placeholder="제품명, 브랜드, SKU 검색..." class="w-64" onkeyup="if(event.key==='Enter')loadProducts()"/>
              <select id="product-status-filter" class="w-36" onchange="loadProducts()">
                <option value="">전체 상태</option>
                <option value="pending">대기</option>
                <option value="reviewing">심사중</option>
                <option value="approved">승인</option>
                <option value="rejected">거절</option>
              </select>
              <select id="product-category-filter" class="w-36" onchange="loadProducts()">
                <option value="">전체 카테고리</option>
              </select>
            </div>
            <button class="btn-primary" onclick="openProductModal()"><i class="fas fa-plus mr-2"></i>제품 등록</button>
          </div>
          <div class="card overflow-hidden">
            <table>
              <thead><tr>
                <th>제품명</th><th>브랜드</th><th>SKU</th><th>카테고리</th><th>공급가</th><th>채널</th><th>상태</th><th>작업</th>
              </tr></thead>
              <tbody id="products-table-body">
                <tr><td colspan="8" class="text-center py-8 text-gray-400"><div class="loading mx-auto"></div></td></tr>
              </tbody>
            </table>
          </div>
        </div>

        <!-- 유통 채널 페이지 -->
        <div id="page-distributions" class="page">
          <div class="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-6">
            <div class="card p-5 lg:col-span-2">
              <div class="flex justify-between items-center mb-4">
                <h3 class="font-bold text-gray-800">제품 채널 배정 현황</h3>
                <button class="btn-primary text-sm" onclick="openAssignModal()"><i class="fas fa-plus mr-1"></i>채널 배정</button>
              </div>
              <div id="distributions-content">
                <div class="flex justify-center py-8"><div class="loading"></div></div>
              </div>
            </div>
            <div class="card p-5">
              <h3 class="font-bold text-gray-800 mb-4">채널 목록</h3>
              <div id="channels-list-content">
                <div class="flex justify-center py-8"><div class="loading"></div></div>
              </div>
            </div>
          </div>
        </div>

        <!-- 자동화 센터 -->
        <div id="page-automation" class="page">
          <div class="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
            <!-- 자동화 개요 -->
            <div class="automation-card">
              <div class="flex items-center gap-3 mb-4">
                <div class="w-12 h-12 bg-white bg-opacity-20 rounded-xl flex items-center justify-center">
                  <i class="fas fa-robot text-2xl text-white"></i>
                </div>
                <div>
                  <h3 class="font-bold text-xl">자동화 엔진</h3>
                  <p class="text-blue-100 text-sm">실시간 워크플로우 처리</p>
                </div>
              </div>
              <div class="grid grid-cols-3 gap-3">
                <div class="bg-white bg-opacity-10 rounded-lg p-3 text-center">
                  <div class="text-2xl font-bold" id="auto-assigned-count">-</div>
                  <div class="text-xs text-blue-200">자동 배정 완료</div>
                </div>
                <div class="bg-white bg-opacity-10 rounded-lg p-3 text-center">
                  <div class="text-2xl font-bold text-yellow-300" id="pending-review-count">-</div>
                  <div class="text-xs text-blue-200">심사 대기</div>
                </div>
                <div class="bg-white bg-opacity-10 rounded-lg p-3 text-center">
                  <div class="text-2xl font-bold text-green-300" id="auto-contracts-count">-</div>
                  <div class="text-xs text-blue-200">자동 계약</div>
                </div>
              </div>
            </div>

            <!-- 자동화 워크플로우 -->
            <div class="card p-5">
              <h3 class="font-bold text-gray-800 mb-4">자동화 워크플로우</h3>
              <div class="workflow-step">
                <div class="step-icon"><i class="fas fa-hospital-user text-sm"></i></div>
                <div class="flex-1">
                  <div class="font-semibold text-sm">병원 입점 신청 접수</div>
                  <div class="text-xs text-gray-500">자동 알림 발송 + 서류 검토 큐 배정</div>
                </div>
                <span class="badge badge-active">실행중</span>
              </div>
              <div class="workflow-step">
                <div class="step-icon"><i class="fas fa-file-contract text-sm"></i></div>
                <div class="flex-1">
                  <div class="font-semibold text-sm">병원 승인 시 계약 자동 생성</div>
                  <div class="text-xs text-gray-500">표준 계약서 자동 발행 + 서명 요청</div>
                </div>
                <span class="badge badge-active">실행중</span>
              </div>
              <div class="workflow-step">
                <div class="step-icon"><i class="fas fa-box-open text-sm"></i></div>
                <div class="flex-1">
                  <div class="font-semibold text-sm">제품 승인 시 채널 자동 배정</div>
                  <div class="text-xs text-gray-500">면세점·온라인 자격 기준 자동 분배</div>
                </div>
                <span class="badge badge-active">실행중</span>
              </div>
              <div class="workflow-step">
                <div class="step-icon"><i class="fas fa-rotate text-sm"></i></div>
                <div class="flex-1">
                  <div class="font-semibold text-sm">계약 만료 30일 전 자동 알림</div>
                  <div class="text-xs text-gray-500">갱신 검토 알림 + 자동갱신 처리</div>
                </div>
                <span class="badge badge-active">실행중</span>
              </div>
            </div>
          </div>

          <!-- 자동 채널 배정 도구 -->
          <div class="card p-5 mb-6">
            <div class="flex justify-between items-center mb-4">
              <div>
                <h3 class="font-bold text-gray-800">일괄 자동 채널 배정</h3>
                <p class="text-sm text-gray-500 mt-1">승인된 제품에 자격 조건에 따라 채널을 자동으로 배정합니다</p>
              </div>
              <button class="btn-primary" onclick="runAutoAssign()">
                <i class="fas fa-play mr-2"></i>자동 배정 실행
              </button>
            </div>
            <div id="auto-assign-result" class="hidden"></div>
            <div class="grid grid-cols-1 md:grid-cols-3 gap-4 mt-4">
              <div class="bg-blue-50 rounded-lg p-4">
                <div class="flex items-center gap-2 mb-2">
                  <i class="fas fa-plane text-blue-600"></i>
                  <span class="font-semibold text-sm">면세점 배정 조건</span>
                </div>
                <ul class="text-xs text-gray-600 space-y-1">
                  <li>✓ 승인 완료 상태</li>
                  <li>✓ 면세점 판매 자격 부여</li>
                  <li>✓ 3개 면세점 동시 배정</li>
                </ul>
              </div>
              <div class="bg-green-50 rounded-lg p-4">
                <div class="flex items-center gap-2 mb-2">
                  <i class="fas fa-laptop text-green-600"></i>
                  <span class="font-semibold text-sm">온라인 배정 조건</span>
                </div>
                <ul class="text-xs text-gray-600 space-y-1">
                  <li>✓ 승인 완료 상태</li>
                  <li>✓ 온라인 판매 자격 부여</li>
                  <li>✓ 쿠팡, 네이버 자동 배정</li>
                </ul>
              </div>
              <div class="bg-purple-50 rounded-lg p-4">
                <div class="flex items-center gap-2 mb-2">
                  <i class="fas fa-tag text-purple-600"></i>
                  <span class="font-semibold text-sm">자동 가격 설정</span>
                </div>
                <ul class="text-xs text-gray-600 space-y-1">
                  <li>✓ 면세점: 공급가 × 1.5</li>
                  <li>✓ 온라인: 공급가 × 1.4</li>
                  <li>✓ 입력 가격 우선 적용</li>
                </ul>
              </div>
            </div>
          </div>

          <!-- 처리 현황 -->
          <div class="card p-5">
            <h3 class="font-bold text-gray-800 mb-4">일괄 처리 도구</h3>
            <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div class="border rounded-lg p-4">
                <h4 class="font-semibold mb-2">대기 중인 병원 일괄 검토</h4>
                <p class="text-sm text-gray-500 mb-3">대기/심사 상태 병원을 한번에 검토합니다</p>
                <button class="btn-secondary text-sm w-full" onclick="showPage('hospitals')">
                  <i class="fas fa-arrow-right mr-2"></i>병원 관리로 이동
                </button>
              </div>
              <div class="border rounded-lg p-4">
                <h4 class="font-semibold mb-2">대기 중인 제품 일괄 심사</h4>
                <p class="text-sm text-gray-500 mb-3">대기/심사 상태 제품을 큐레이션합니다</p>
                <button class="btn-secondary text-sm w-full" onclick="showPage('products')">
                  <i class="fas fa-arrow-right mr-2"></i>제품 관리로 이동
                </button>
              </div>
              <div class="border rounded-lg p-4">
                <h4 class="font-semibold mb-2">만료 예정 계약 갱신</h4>
                <p class="text-sm text-gray-500 mb-3">30일 내 만료 계약을 자동 갱신합니다</p>
                <button class="btn-secondary text-sm w-full" onclick="renewExpiringContracts()">
                  <i class="fas fa-rotate mr-2"></i>만료 예정 계약 갱신
                </button>
              </div>
              <div class="border rounded-lg p-4">
                <h4 class="font-semibold mb-2">채널 배정 미완료 제품</h4>
                <p class="text-sm text-gray-500 mb-3">배정되지 않은 승인 제품을 배정합니다</p>
                <button class="btn-secondary text-sm w-full" onclick="runAutoAssign()">
                  <i class="fas fa-robot mr-2"></i>자동 배정 실행
                </button>
              </div>
            </div>
          </div>
        </div>

        <!-- 알림 페이지 -->
        <div id="page-notifications" class="page">
          <div class="flex justify-between items-center mb-4">
            <span class="text-sm text-gray-500" id="notif-count-text"></span>
            <button class="btn-secondary text-sm" onclick="markAllRead()">
              <i class="fas fa-check-double mr-1"></i>전체 읽음
            </button>
          </div>
          <div id="notifications-content">
            <div class="flex justify-center py-8"><div class="loading"></div></div>
          </div>
        </div>

        <!-- 병원 입점 신청 페이지 -->
        <div id="page-apply" class="page">
          <div class="max-w-2xl mx-auto">
            <div class="card p-8">
              <div class="text-center mb-8">
                <div class="w-16 h-16 bg-gradient-to-br from-indigo-500 to-blue-600 rounded-2xl flex items-center justify-center mx-auto mb-4">
                  <i class="fas fa-hospital text-white text-2xl"></i>
                </div>
                <h2 class="text-2xl font-bold text-gray-800">병원 입점 신청</h2>
                <p class="text-gray-500 mt-2">닥터스에딧 파트너 병원으로 등록하세요</p>
              </div>
              <form onsubmit="submitHospitalApply(event)">
                <div class="grid grid-cols-2 gap-4 mb-4">
                  <div>
                    <label class="block text-sm font-medium text-gray-700 mb-1">병원명 *</label>
                    <input type="text" id="apply-name" required placeholder="예: 강남피부과의원"/>
                  </div>
                  <div>
                    <label class="block text-sm font-medium text-gray-700 mb-1">사업자번호 *</label>
                    <input type="text" id="apply-reg" required placeholder="000-00-00000"/>
                  </div>
                  <div>
                    <label class="block text-sm font-medium text-gray-700 mb-1">대표원장명 *</label>
                    <input type="text" id="apply-director" required placeholder="홍길동"/>
                  </div>
                  <div>
                    <label class="block text-sm font-medium text-gray-700 mb-1">진료과 *</label>
                    <select id="apply-specialty" required>
                      <option value="">선택</option>
                      <option value="피부과">피부과</option>
                      <option value="성형외과">성형외과</option>
                      <option value="안과">안과</option>
                      <option value="내과">내과</option>
                      <option value="가정의학과">가정의학과</option>
                      <option value="정형외과">정형외과</option>
                      <option value="기타">기타</option>
                    </select>
                  </div>
                  <div class="col-span-2">
                    <label class="block text-sm font-medium text-gray-700 mb-1">병원 주소 *</label>
                    <input type="text" id="apply-address" required placeholder="서울 강남구 테헤란로 123"/>
                  </div>
                  <div>
                    <label class="block text-sm font-medium text-gray-700 mb-1">도시 *</label>
                    <select id="apply-city" required>
                      <option value="">선택</option>
                      <option>서울</option><option>부산</option><option>인천</option>
                      <option>대구</option><option>대전</option><option>광주</option>
                      <option>수원</option><option>성남</option><option>고양</option><option>기타</option>
                    </select>
                  </div>
                  <div>
                    <label class="block text-sm font-medium text-gray-700 mb-1">전화번호 *</label>
                    <input type="tel" id="apply-phone" required placeholder="02-0000-0000"/>
                  </div>
                  <div>
                    <label class="block text-sm font-medium text-gray-700 mb-1">이메일 *</label>
                    <input type="email" id="apply-email" required placeholder="contact@hospital.com"/>
                  </div>
                  <div>
                    <label class="block text-sm font-medium text-gray-700 mb-1">웹사이트</label>
                    <input type="url" id="apply-website" placeholder="https://hospital.com"/>
                  </div>
                </div>
                <button type="submit" class="btn-primary w-full py-3 text-base mt-2">
                  <i class="fas fa-paper-plane mr-2"></i>입점 신청하기
                </button>
              </form>
            </div>
          </div>
        </div>

      </div>
    </main>
  </div>

  <!-- 병원 상세/승인 모달 -->
  <div id="hospital-modal" class="modal-overlay" onclick="if(event.target===this)closeModal('hospital-modal')">
    <div class="modal">
      <div class="flex justify-between items-center mb-5">
        <h3 class="text-xl font-bold text-gray-800" id="hospital-modal-title">병원 상세</h3>
        <button onclick="closeModal('hospital-modal')" class="text-gray-400 hover:text-gray-600 text-xl"><i class="fas fa-times"></i></button>
      </div>
      <div id="hospital-modal-content"></div>
    </div>
  </div>

  <!-- 제품 등록 모달 -->
  <div id="product-modal" class="modal-overlay" onclick="if(event.target===this)closeModal('product-modal')">
    <div class="modal">
      <div class="flex justify-between items-center mb-5">
        <h3 class="text-xl font-bold text-gray-800">제품 등록</h3>
        <button onclick="closeModal('product-modal')" class="text-gray-400 hover:text-gray-600 text-xl"><i class="fas fa-times"></i></button>
      </div>
      <form onsubmit="submitProduct(event)">
        <div class="grid grid-cols-2 gap-4">
          <div>
            <label class="block text-sm font-medium text-gray-700 mb-1">제품명 *</label>
            <input type="text" id="prod-name" required placeholder="제품명"/>
          </div>
          <div>
            <label class="block text-sm font-medium text-gray-700 mb-1">브랜드 *</label>
            <input type="text" id="prod-brand" required placeholder="브랜드명"/>
          </div>
          <div>
            <label class="block text-sm font-medium text-gray-700 mb-1">SKU *</label>
            <input type="text" id="prod-sku" required placeholder="AB-CD-001"/>
          </div>
          <div>
            <label class="block text-sm font-medium text-gray-700 mb-1">카테고리</label>
            <select id="prod-category">
              <option value="">선택</option>
            </select>
          </div>
          <div>
            <label class="block text-sm font-medium text-gray-700 mb-1">병원 공급가 (원) *</label>
            <input type="number" id="prod-price-hospital" required placeholder="45000"/>
          </div>
          <div>
            <label class="block text-sm font-medium text-gray-700 mb-1">온라인 판매가 (원)</label>
            <input type="number" id="prod-price-online" placeholder="62000"/>
          </div>
          <div>
            <label class="block text-sm font-medium text-gray-700 mb-1">면세점 판매가 (원)</label>
            <input type="number" id="prod-price-duty" placeholder="68000"/>
          </div>
          <div>
            <label class="block text-sm font-medium text-gray-700 mb-1">피부 타입</label>
            <select id="prod-skin">
              <option value="all">모든 피부</option>
              <option value="dry">건성</option>
              <option value="oily">지성</option>
              <option value="sensitive">민감성</option>
              <option value="combination">복합성</option>
            </select>
          </div>
          <div class="col-span-2">
            <label class="block text-sm font-medium text-gray-700 mb-1">제품 설명</label>
            <textarea id="prod-desc" rows="3" placeholder="제품 설명을 입력하세요"></textarea>
          </div>
          <div class="flex items-center gap-4">
            <label class="flex items-center gap-2 cursor-pointer">
              <input type="checkbox" id="prod-duty-free" class="w-4 h-4 text-indigo-600"/>
              <span class="text-sm">면세점 판매 자격</span>
            </label>
          </div>
          <div class="flex items-center gap-4">
            <label class="flex items-center gap-2 cursor-pointer">
              <input type="checkbox" id="prod-online" checked class="w-4 h-4 text-indigo-600"/>
              <span class="text-sm">온라인 판매 자격</span>
            </label>
          </div>
        </div>
        <button type="submit" class="btn-primary w-full mt-4 py-3">
          <i class="fas fa-plus mr-2"></i>제품 등록 신청
        </button>
      </form>
    </div>
  </div>

  <!-- 계약 생성 모달 -->
  <div id="contract-modal" class="modal-overlay" onclick="if(event.target===this)closeModal('contract-modal')">
    <div class="modal">
      <div class="flex justify-between items-center mb-5">
        <h3 class="text-xl font-bold text-gray-800">계약서 생성</h3>
        <button onclick="closeModal('contract-modal')" class="text-gray-400 hover:text-gray-600 text-xl"><i class="fas fa-times"></i></button>
      </div>
      <form onsubmit="submitContract(event)">
        <div class="grid grid-cols-2 gap-4">
          <div class="col-span-2">
            <label class="block text-sm font-medium text-gray-700 mb-1">병원 *</label>
            <select id="contract-hospital" required>
              <option value="">선택</option>
            </select>
          </div>
          <div>
            <label class="block text-sm font-medium text-gray-700 mb-1">계약 유형</label>
            <select id="contract-type">
              <option value="partnership">파트너십</option>
              <option value="distribution">유통</option>
              <option value="exclusive">독점</option>
            </select>
          </div>
          <div>
            <label class="block text-sm font-medium text-gray-700 mb-1">수수료율 (%)</label>
            <input type="number" id="contract-commission" value="15" min="0" max="100" step="0.1"/>
          </div>
          <div>
            <label class="block text-sm font-medium text-gray-700 mb-1">시작일 *</label>
            <input type="date" id="contract-start" required/>
          </div>
          <div>
            <label class="block text-sm font-medium text-gray-700 mb-1">종료일 *</label>
            <input type="date" id="contract-end" required/>
          </div>
        </div>
        <button type="submit" class="btn-primary w-full mt-4 py-3">
          <i class="fas fa-file-contract mr-2"></i>계약서 생성
        </button>
      </form>
    </div>
  </div>

  <!-- 채널 배정 모달 -->
  <div id="assign-modal" class="modal-overlay" onclick="if(event.target===this)closeModal('assign-modal')">
    <div class="modal">
      <div class="flex justify-between items-center mb-5">
        <h3 class="text-xl font-bold text-gray-800">채널 배정</h3>
        <button onclick="closeModal('assign-modal')" class="text-gray-400 hover:text-gray-600 text-xl"><i class="fas fa-times"></i></button>
      </div>
      <form onsubmit="submitAssign(event)">
        <div class="grid grid-cols-1 gap-4">
          <div>
            <label class="block text-sm font-medium text-gray-700 mb-1">제품 *</label>
            <select id="assign-product" required><option value="">선택</option></select>
          </div>
          <div>
            <label class="block text-sm font-medium text-gray-700 mb-1">채널 *</label>
            <select id="assign-channel" required><option value="">선택</option></select>
          </div>
          <div>
            <label class="block text-sm font-medium text-gray-700 mb-1">판매가 (원, 미입력시 자동)</label>
            <input type="number" id="assign-price" placeholder="자동 계산"/>
          </div>
        </div>
        <button type="submit" class="btn-primary w-full mt-4 py-3">
          <i class="fas fa-link mr-2"></i>채널 배정
        </button>
      </form>
    </div>
  </div>

  <script>
    const API = '/api';
    let currentPage = 'dashboard';

    // 페이지 전환
    function showPage(page) {
      document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
      document.querySelectorAll('.nav-item').forEach(n => n.classList.remove('active'));
      document.getElementById('page-' + page).classList.add('active');
      document.querySelectorAll('.nav-item').forEach(n => {
        if(n.getAttribute('onclick') && n.getAttribute('onclick').includes("'"+page+"'")) n.classList.add('active');
      });
      currentPage = page;

      const titles = {
        dashboard: ['대시보드', '플랫폼 현황 한눈에 보기'],
        hospitals: ['병원 관리', '파트너 병원 입점 신청 및 계약 관리'],
        contracts: ['계약 관리', '파트너십 계약서 생성 및 관리'],
        products: ['제품 관리', '병원 제품 큐레이션 및 채널 배정'],
        distributions: ['유통 채널', '제품 유통 채널 배정 현황'],
        automation: ['자동화 센터', '워크플로우 자동화 관리'],
        notifications: ['알림 센터', '시스템 알림 및 업무 요청'],
        apply: ['병원 입점 신청', '닥터스에딧 파트너 병원 신청']
      };
      document.getElementById('page-title').textContent = titles[page]?.[0] || page;
      document.getElementById('page-subtitle').textContent = titles[page]?.[1] || '';

      const loaders = { dashboard: loadDashboard, hospitals: loadHospitals, contracts: loadContracts, products: loadProducts, distributions: loadDistributions, automation: loadAutomation, notifications: loadNotifications };
      if (loaders[page]) loaders[page]();
    }

    // Toast 알림
    function showToast(msg, type='success') {
      const t = document.createElement('div');
      t.className = 'toast ' + type;
      t.innerHTML = '<i class="fas fa-' + (type==='success'?'check-circle':'exclamation-circle') + ' mr-2"></i>' + msg;
      document.body.appendChild(t);
      setTimeout(() => t.remove(), 3000);
    }

    // 모달 열기/닫기
    function openModal(id) { document.getElementById(id).classList.add('open'); }
    function closeModal(id) { document.getElementById(id).classList.remove('open'); }

    // 배지 스타일
    function badge(status, text) {
      return '<span class="badge badge-'+status+'">'+(text||status)+'</span>';
    }
    const statusText = { pending:'대기중', reviewing:'심사중', approved:'승인', rejected:'거절', active:'활성', draft:'초안', expired:'만료', terminated:'해지', suspended:'중지' };
    const tierText = { standard:'일반', premium:'프리미엄', vip:'VIP' };

    // 금액 포맷
    function fmtPrice(n) { return n ? Number(n).toLocaleString() + '원' : '-'; }
    function fmtDate(d) { return d ? d.split('T')[0] : '-'; }

    // DB 초기화 + 시드
    async function initAndSeed() {
      try {
        showToast('초기화 중...', 'success');
        await axios.get(API + '/init');
        await axios.post(API + '/seed');
        showToast('데이터 초기화 완료!', 'success');
        loadDashboard();
      } catch(e) { showToast('초기화 실패: ' + e.message, 'error'); }
    }

    // 대시보드 로드
    async function loadDashboard() {
      try {
        const [overview, pipeline, channelPerf] = await Promise.all([
          axios.get(API + '/dashboard/overview'),
          axios.get(API + '/dashboard/pipeline'),
          axios.get(API + '/dashboard/channel-performance')
        ]);
        const d = overview.data;

        document.getElementById('stat-hospitals').textContent = d.hospitals?.total || 0;
        document.getElementById('stat-hospitals-pending').textContent = (d.hospitals?.pending||0) + (d.hospitals?.reviewing||0);
        document.getElementById('stat-products').textContent = d.products?.total || 0;
        document.getElementById('stat-products-pending').textContent = (d.products?.pending||0) + (d.products?.reviewing||0);
        document.getElementById('stat-contracts').textContent = d.contracts?.active || 0;
        document.getElementById('stat-contracts-expiring').textContent = d.contracts?.expiring_soon || 0;
        document.getElementById('stat-listings').textContent = d.distributions?.active_listings || 0;
        document.getElementById('stat-channels').textContent = '10';

        // 알림 배지
        const notifCount = d.unread_notifications?.length || 0;
        const nb = document.getElementById('notif-badge');
        const hnc = document.getElementById('header-notif-count');
        if (notifCount > 0) {
          nb.textContent = notifCount; nb.classList.remove('hidden');
          hnc.textContent = notifCount; hnc.classList.remove('hidden');
        }
        document.getElementById('notif-count-text');

        // 파이프라인
        const p = pipeline.data;
        let pipeHtml = '';
        if (p.pending_hospitals?.length) {
          pipeHtml += '<div class="text-xs font-semibold text-gray-500 mb-2 mt-3">병원 입점 대기</div>';
          p.pending_hospitals.forEach(h => {
            pipeHtml += '<div class="pipeline-item gap-3"><i class="fas fa-hospital text-blue-500"></i><div class="flex-1"><div class="font-semibold text-sm">'+h.name+'</div><div class="text-xs text-gray-500">'+h.specialty+' · '+h.city+'</div></div>'+badge(h.status || 'pending', statusText[h.status]||h.status)+'</div>';
          });
        }
        if (p.pending_products?.length) {
          pipeHtml += '<div class="text-xs font-semibold text-gray-500 mb-2 mt-3">제품 심사 대기</div>';
          p.pending_products.forEach(pr => {
            pipeHtml += '<div class="pipeline-item gap-3"><i class="fas fa-box text-purple-500"></i><div class="flex-1"><div class="font-semibold text-sm">'+pr.name+'</div><div class="text-xs text-gray-500">'+pr.hospital_name+'</div></div>'+badge(pr.status||'pending', statusText[pr.status]||pr.status)+'</div>';
          });
        }
        if (p.expiring_contracts?.length) {
          pipeHtml += '<div class="text-xs font-semibold text-yellow-600 mb-2 mt-3">⚠️ 만료 예정 계약</div>';
          p.expiring_contracts.forEach(c => {
            pipeHtml += '<div class="pipeline-item gap-3 border-l-4 border-yellow-400"><i class="fas fa-file-contract text-yellow-500"></i><div class="flex-1"><div class="font-semibold text-sm">'+c.hospital_name+'</div><div class="text-xs text-gray-500">만료까지 '+Math.round(c.days_remaining||0)+'일</div></div></div>';
          });
        }
        if (!pipeHtml) pipeHtml = '<div class="text-center py-8 text-gray-400 text-sm">처리 대기 중인 항목이 없습니다</div>';
        document.getElementById('pipeline-content').innerHTML = pipeHtml;

        // 채널 성과
        let chHtml = '';
        (channelPerf.data?.data || []).slice(0, 6).forEach(ch => {
          const pct = Math.min(100, (ch.active_count / Math.max(ch.product_count||1, 1)) * 100);
          const typeColors = { duty_free: 'text-cyan-600', online: 'text-blue-600', retail: 'text-green-600', export: 'text-purple-600', hospital: 'text-orange-600' };
          chHtml += '<div class="mb-3"><div class="flex justify-between text-sm mb-1"><span class="font-semibold">'+ch.name+'</span><span class="text-gray-500">'+ch.active_count+'개 활성</span></div><div class="progress-bar"><div class="progress-fill" style="width:'+pct+'%"></div></div></div>';
        });
        if (!chHtml) chHtml = '<div class="text-center py-8 text-gray-400 text-sm">데이터 없음</div>';
        document.getElementById('channel-performance-content').innerHTML = chHtml;

        // 최근 활동
        let actHtml = '';
        (d.recent_activity || []).forEach(a => {
          const icons = { hospital:'hospital', product:'box', contract:'file-contract', distribution:'share-nodes' };
          const icon = icons[a.entity_type] || 'circle-info';
          actHtml += '<div class="flex items-start gap-3 py-3 border-b last:border-0"><div class="w-8 h-8 bg-indigo-100 rounded-full flex items-center justify-center flex-shrink-0"><i class="fas fa-'+icon+' text-indigo-600 text-xs"></i></div><div class="flex-1"><div class="text-sm font-semibold">['+a.entity_type+'] '+a.action+'</div><div class="text-xs text-gray-500">'+fmtDate(a.created_at)+'</div></div></div>';
        });
        if (!actHtml) actHtml = '<div class="text-center py-8 text-gray-400 text-sm">활동 기록 없음</div>';
        document.getElementById('recent-activity-content').innerHTML = actHtml;
      } catch(e) {
        console.error(e);
      }
    }

    // 병원 목록 로드
    async function loadHospitals() {
      const search = document.getElementById('hospital-search')?.value || '';
      const status = document.getElementById('hospital-status-filter')?.value || '';
      const tier = document.getElementById('hospital-tier-filter')?.value || '';
      try {
        const res = await axios.get(API + '/hospitals', { params: { search, status, tier } });
        const hospitals = res.data.data || [];
        let html = '';
        hospitals.forEach(h => {
          html += '<tr>';
          html += '<td><div class="font-semibold">'+h.name+'</div><div class="text-xs text-gray-500">'+h.email+'</div></td>';
          html += '<td>'+h.specialty+'</td>';
          html += '<td>'+h.director_name+'</td>';
          html += '<td>'+h.city+'</td>';
          html += '<td>'+badge(h.tier, tierText[h.tier]||h.tier)+'</td>';
          html += '<td>'+badge(h.status, statusText[h.status]||h.status)+'</td>';
          html += '<td class="text-sm">'+(h.partnership_date ? h.partnership_date.split('T')[0] : '-')+'</td>';
          html += '<td class="flex gap-1 flex-wrap">';
          html += '<button class="btn-info text-xs" onclick="viewHospital('+h.id+')">상세</button>';
          if (h.status === 'pending' || h.status === 'reviewing') {
            html += '<button class="btn-success text-xs" data-hid="'+h.id+'" data-hname="'+encodeURIComponent(h.name)+'" onclick="approveHospital(this.dataset.hid,decodeURIComponent(this.dataset.hname))">승인</button>';
            html += '<button class="btn-danger text-xs" onclick="rejectHospital('+h.id+')">거절</button>';
          }
          html += '</td></tr>';
        });
        if (!html) html = '<tr><td colspan="8" class="text-center py-8 text-gray-400">등록된 병원이 없습니다</td></tr>';
        document.getElementById('hospitals-table-body').innerHTML = html;
      } catch(e) { showToast('병원 목록 로드 실패', 'error'); }
    }

    async function viewHospital(id) {
      try {
        const res = await axios.get(API + '/hospitals/' + id);
        const h = res.data;
        let html = '<div class="space-y-4">';
        html += '<div class="grid grid-cols-2 gap-3">';
        html += '<div><label class="text-xs text-gray-500">병원명</label><div class="font-semibold">'+h.name+'</div></div>';
        html += '<div><label class="text-xs text-gray-500">진료과</label><div>'+h.specialty+'</div></div>';
        html += '<div><label class="text-xs text-gray-500">원장</label><div>'+h.director_name+'</div></div>';
        html += '<div><label class="text-xs text-gray-500">연락처</label><div>'+h.phone+'</div></div>';
        html += '<div><label class="text-xs text-gray-500">이메일</label><div>'+h.email+'</div></div>';
        html += '<div><label class="text-xs text-gray-500">등급</label><div>'+badge(h.tier, tierText[h.tier])+'</div></div>';
        html += '<div class="col-span-2"><label class="text-xs text-gray-500">주소</label><div>'+h.address+'</div></div>';
        html += '</div>';

        if (h.products?.length) {
          html += '<div><div class="font-semibold mb-2">등록 제품 ('+h.products.length+')</div>';
          h.products.forEach(p => { html += '<div class="text-sm py-1 border-b">'+p.name+' · '+badge(p.status, statusText[p.status])+'</div>'; });
          html += '</div>';
        }
        if (h.contracts?.length) {
          html += '<div><div class="font-semibold mb-2">계약 현황</div>';
          h.contracts.forEach(c => { html += '<div class="text-sm py-1 border-b">'+c.contract_number+' · '+badge(c.status, statusText[c.status])+'</div>'; });
          html += '</div>';
        }

        if (h.status === 'pending' || h.status === 'reviewing') {
          html += '<div class="flex gap-3 mt-4">';
          html += '<button class="btn-success flex-1 py-2" data-hid="'+h.id+'" data-hname="'+encodeURIComponent(h.name)+'" onclick="approveHospital(this.dataset.hid,decodeURIComponent(this.dataset.hname));document.getElementById(&quot;hospital-modal&quot;).classList.remove(&quot;open&quot;)"> 승인</button>';
          html += '<button class="btn-danger flex-1 py-2" data-hid="'+h.id+'" onclick="rejectHospital(this.dataset.hid);document.getElementById(&quot;hospital-modal&quot;).classList.remove(&quot;open&quot;)"> 거절</button>';
          html += '</div>';
        }
        html += '</div>';

        document.getElementById('hospital-modal-title').textContent = h.name;
        document.getElementById('hospital-modal-content').innerHTML = html;
        openModal('hospital-modal');
      } catch(e) { showToast('상세 조회 실패', 'error'); }
    }

    async function approveHospital(id, name) {
      try {
        await axios.patch(API + '/hospitals/' + id + '/status', { status: 'approved', tier: 'standard' });
        showToast(name + ' 승인 완료! 계약서가 자동 생성되었습니다.');
        loadHospitals();
        if (currentPage === 'dashboard') loadDashboard();
      } catch(e) { showToast('승인 실패', 'error'); }
    }

    async function rejectHospital(id) {
      if (!confirm('이 병원을 거절하시겠습니까?')) return;
      try {
        await axios.patch(API + '/hospitals/' + id + '/status', { status: 'rejected' });
        showToast('거절 처리 완료', 'success');
        loadHospitals();
      } catch(e) { showToast('처리 실패', 'error'); }
    }

    // 계약 목록 로드
    async function loadContracts() {
      const status = document.getElementById('contract-status-filter')?.value || '';
      try {
        const [contracts, expiring] = await Promise.all([
          axios.get(API + '/contracts', { params: { status } }),
          axios.get(API + '/contracts/expiring', { params: { days: 30 } })
        ]);

        if (expiring.data.data?.length) {
          const alert = document.getElementById('expiring-contracts-alert');
          let ah = '<div class="bg-yellow-50 border border-yellow-200 rounded-lg p-4"><div class="flex items-center gap-2 mb-2"><i class="fas fa-triangle-exclamation text-yellow-600"></i><span class="font-semibold text-yellow-800">만료 예정 계약 '+expiring.data.data.length+'건</span></div>';
          expiring.data.data.forEach(c => {
            ah += '<div class="text-sm text-yellow-700">• '+c.hospital_name+' - '+c.end_date.split('T')[0]+' 만료 <button class="ml-2 underline" onclick="renewContract('+c.id+')">갱신하기</button></div>';
          });
          ah += '</div>';
          alert.innerHTML = ah;
          alert.classList.remove('hidden');
        }

        const list = contracts.data.data || [];
        let html = '';
        list.forEach(c => {
          const types = { partnership: '파트너십', distribution: '유통', exclusive: '독점' };
          const channels = JSON.parse(c.channels || '[]').map(ch => '<span class="channel-tag">'+ch+'</span>').join('');
          html += '<tr>';
          html += '<td class="text-sm font-mono">'+c.contract_number+'</td>';
          html += '<td class="font-semibold">'+c.hospital_name+'</td>';
          html += '<td>'+(types[c.contract_type]||c.contract_type)+'</td>';
          html += '<td>'+badge(c.status, statusText[c.status]||c.status)+'</td>';
          html += '<td class="text-sm">'+fmtDate(c.start_date)+' ~ '+fmtDate(c.end_date)+'</td>';
          html += '<td>'+(c.commission_rate*100).toFixed(1)+'%</td>';
          html += '<td>'+channels+'</td>';
          html += '<td class="flex gap-1 flex-wrap">';
          if (c.status === 'draft') html += '<button class="btn-success text-xs" onclick="signContract('+c.id+')">서명</button>';
          if (c.status === 'active') html += '<button class="btn-info text-xs" onclick="renewContract('+c.id+')">갱신</button>';
          html += '</td></tr>';
        });
        if (!html) html = '<tr><td colspan="8" class="text-center py-8 text-gray-400">계약 없음</td></tr>';
        document.getElementById('contracts-table-body').innerHTML = html;
      } catch(e) { showToast('계약 목록 로드 실패', 'error'); }
    }

    async function signContract(id) {
      try {
        await axios.patch(API + '/contracts/' + id + '/sign', { signed_by: 'admin' });
        showToast('계약 서명 완료!');
        loadContracts();
      } catch(e) { showToast('서명 실패', 'error'); }
    }

    async function renewContract(id) {
      try {
        await axios.patch(API + '/contracts/' + id + '/renew');
        showToast('계약 갱신 완료!');
        loadContracts();
      } catch(e) { showToast('갱신 실패', 'error'); }
    }

    async function renewExpiringContracts() {
      try {
        const res = await axios.get(API + '/contracts/expiring', { params: { days: 30 } });
        const expiring = res.data.data || [];
        if (!expiring.length) { showToast('갱신할 계약이 없습니다'); return; }
        for (const c of expiring) {
          await axios.patch(API + '/contracts/' + c.id + '/renew');
        }
        showToast(expiring.length + '개 계약 갱신 완료!');
        loadContracts();
      } catch(e) { showToast('갱신 실패', 'error'); }
    }

    function openContractModal() {
      // 병원 목록 로드
      axios.get(API + '/hospitals?status=approved').then(res => {
        const select = document.getElementById('contract-hospital');
        select.innerHTML = '<option value="">선택</option>';
        (res.data.data || []).forEach(h => {
          select.innerHTML += '<option value="'+h.id+'">'+h.name+'</option>';
        });
      });
      const today = new Date().toISOString().split('T')[0];
      const nextYear = new Date(Date.now() + 365*24*60*60*1000).toISOString().split('T')[0];
      document.getElementById('contract-start').value = today;
      document.getElementById('contract-end').value = nextYear;
      openModal('contract-modal');
    }

    async function submitContract(e) {
      e.preventDefault();
      try {
        await axios.post(API + '/contracts', {
          hospital_id: parseInt(document.getElementById('contract-hospital').value),
          contract_type: document.getElementById('contract-type').value,
          start_date: document.getElementById('contract-start').value,
          end_date: document.getElementById('contract-end').value,
          commission_rate: parseFloat(document.getElementById('contract-commission').value) / 100
        });
        showToast('계약서가 생성되었습니다!');
        closeModal('contract-modal');
        loadContracts();
      } catch(e) { showToast('계약 생성 실패: ' + (e.response?.data?.error || e.message), 'error'); }
    }

    // 제품 목록 로드
    async function loadProducts() {
      const search = document.getElementById('product-search')?.value || '';
      const status = document.getElementById('product-status-filter')?.value || '';
      const categoryId = document.getElementById('product-category-filter')?.value || '';
      try {
        const res = await axios.get(API + '/products', { params: { search, status, category_id: categoryId } });
        const list = res.data.data || [];
        let html = '';
        list.forEach(p => {
          const channels = [];
          if (p.is_duty_free_eligible) channels.push('<span class="channel-tag"><i class="fas fa-plane mr-1"></i>면세점</span>');
          if (p.is_online_eligible) channels.push('<span class="channel-tag"><i class="fas fa-laptop mr-1"></i>온라인</span>');
          html += '<tr>';
          html += '<td><div class="font-semibold">'+p.name+'</div><div class="text-xs text-gray-500">'+(p.hospital_name||'-')+'</div></td>';
          html += '<td>'+p.brand+'</td>';
          html += '<td class="text-sm font-mono">'+p.sku+'</td>';
          html += '<td>'+(p.category_name||'-')+'</td>';
          html += '<td class="font-semibold">'+fmtPrice(p.price_hospital)+'</td>';
          html += '<td>'+channels.join('')+'</td>';
          html += '<td>'+badge(p.status, statusText[p.status]||p.status)+'</td>';
          html += '<td class="flex gap-1 flex-wrap">';
          if (p.status === 'pending' || p.status === 'reviewing') {
            html += '<button class="btn-success text-xs" data-pid="'+p.id+'" data-pname="'+encodeURIComponent(p.name)+'" onclick="approveProduct(this.dataset.pid,decodeURIComponent(this.dataset.pname))">승인</button>';
            html += '<button class="btn-danger text-xs" onclick="rejectProduct('+p.id+')">거절</button>';
          }
          html += '</td></tr>';
        });
        if (!html) html = '<tr><td colspan="8" class="text-center py-8 text-gray-400">등록된 제품이 없습니다</td></tr>';
        document.getElementById('products-table-body').innerHTML = html;
      } catch(e) { showToast('제품 목록 로드 실패', 'error'); }
    }

    async function approveProduct(id, name) {
      try {
        await axios.patch(API + '/products/' + id + '/status', { status: 'approved', approved_by: 'admin' });
        showToast(name + ' 승인 완료! 자격 채널에 자동 배정되었습니다.');
        loadProducts();
      } catch(e) { showToast('승인 실패', 'error'); }
    }

    async function rejectProduct(id) {
      if (!confirm('이 제품을 거절하시겠습니까?')) return;
      try {
        await axios.patch(API + '/products/' + id + '/status', { status: 'rejected' });
        showToast('거절 처리 완료');
        loadProducts();
      } catch(e) { showToast('처리 실패', 'error'); }
    }

    function openProductModal() {
      axios.get(API + '/products/categories').then(res => {
        const select = document.getElementById('prod-category');
        select.innerHTML = '<option value="">선택</option>';
        (res.data.data || []).forEach(c => { select.innerHTML += '<option value="'+c.id+'">'+c.name+'</option>'; });
      });
      openModal('product-modal');
    }

    async function submitProduct(e) {
      e.preventDefault();
      try {
        await axios.post(API + '/products', {
          name: document.getElementById('prod-name').value,
          brand: document.getElementById('prod-brand').value,
          sku: document.getElementById('prod-sku').value,
          category_id: document.getElementById('prod-category').value || null,
          price_hospital: parseFloat(document.getElementById('prod-price-hospital').value),
          price_online: parseFloat(document.getElementById('prod-price-online').value) || null,
          price_duty_free: parseFloat(document.getElementById('prod-price-duty').value) || null,
          description: document.getElementById('prod-desc').value,
          skin_type: document.getElementById('prod-skin').value,
          is_duty_free_eligible: document.getElementById('prod-duty-free').checked ? 1 : 0,
          is_online_eligible: document.getElementById('prod-online').checked ? 1 : 0
        });
        showToast('제품이 등록되었습니다!');
        closeModal('product-modal');
        loadProducts();
      } catch(e) { showToast('등록 실패: ' + (e.response?.data?.error || e.message), 'error'); }
    }

    // 유통 채널 로드
    async function loadDistributions() {
      try {
        const [dists, channels] = await Promise.all([
          axios.get(API + '/distributions?status=active'),
          axios.get(API + '/distributions/channels')
        ]);

        const list = dists.data.data || [];
        const typeColors = { duty_free: '#0e7490', online: '#1d4ed8', retail: '#065f46', export: '#7c3aed', hospital: '#c2410c' };
        const typeNames = { duty_free: '면세점', online: '온라인', retail: '소매', export: '수출', hospital: '병원' };

        let html = '<table><thead><tr><th>제품</th><th>브랜드</th><th>채널</th><th>유형</th><th>판매가</th><th>배정방법</th><th>상태</th></tr></thead><tbody>';
        list.forEach(d => {
          const colorStyle = 'color:' + (typeColors[d.channel_type] || '#374151');
          html += '<tr>';
          html += '<td><div class="font-semibold text-sm">'+d.product_name+'</div><div class="text-xs text-gray-500">'+d.sku+'</div></td>';
          html += '<td class="text-sm">'+d.brand+'</td>';
          html += '<td class="font-semibold text-sm">'+d.channel_name+'</td>';
          html += '<td><span class="text-xs font-semibold" style="'+colorStyle+'">'+(typeNames[d.channel_type]||d.channel_type)+'</span></td>';
          html += '<td class="font-semibold">'+fmtPrice(d.listing_price)+'</td>';
          html += '<td><span class="text-xs '+(d.auto_assigned?'text-indigo-600':'text-gray-500')+'">'+(d.auto_assigned?'🤖 자동':'수동')+'</span></td>';
          html += '<td>'+badge(d.status, statusText[d.status]||d.status)+'</td>';
          html += '</tr>';
        });
        html += '</tbody></table>';
        document.getElementById('distributions-content').innerHTML = html;

        let chHtml = '';
        (channels.data.data || []).forEach(ch => {
          const icons = { duty_free: 'plane', online: 'laptop', retail: 'store', export: 'globe', hospital: 'hospital' };
          const colors = { duty_free: 'cyan', online: 'blue', retail: 'green', export: 'purple', hospital: 'orange' };
          const color = colors[ch.channel_type] || 'gray';
          chHtml += '<div class="flex items-center gap-3 p-3 rounded-lg border mb-2 hover:bg-gray-50">';
          chHtml += '<div class="w-8 h-8 bg-'+color+'-100 rounded-lg flex items-center justify-center"><i class="fas fa-'+(icons[ch.channel_type]||'tag')+' text-'+color+'-600 text-sm"></i></div>';
          chHtml += '<div class="flex-1"><div class="font-semibold text-sm">'+ch.name+'</div><div class="text-xs text-gray-500">'+(ch.platform||'-')+'</div></div>';
          chHtml += '<div class="text-right"><div class="text-sm font-bold text-gray-800">'+(ch.commission_rate*100).toFixed(0)+'%</div><div class="text-xs text-gray-400">수수료</div></div>';
          chHtml += '</div>';
        });
        document.getElementById('channels-list-content').innerHTML = chHtml;
      } catch(e) { showToast('유통 현황 로드 실패', 'error'); }
    }

    // 자동화 센터 로드
    async function loadAutomation() {
      try {
        const [distStats, prodStats] = await Promise.all([
          axios.get(API + '/distributions/stats'),
          axios.get(API + '/products/stats')
        ]);
        document.getElementById('auto-assigned-count').textContent = distStats.data.summary?.auto_assigned || 0;
        document.getElementById('pending-review-count').textContent = (prodStats.data?.pending||0) + (prodStats.data?.reviewing||0);
        document.getElementById('auto-contracts-count').textContent = '-';
      } catch(e) {}
    }

    async function runAutoAssign() {
      try {
        const prodRes = await axios.get(API + '/products?status=approved&limit=100');
        const approvedIds = (prodRes.data.data || []).map(p => p.id);
        if (!approvedIds.length) { showToast('승인된 제품이 없습니다'); return; }

        const res = await axios.post(API + '/distributions/auto-assign', { product_ids: approvedIds });
        const results = res.data.results || [];
        const success = results.filter(r => r.success).length;
        const totalAssigned = results.reduce((sum, r) => sum + (r.channels_assigned||0), 0);

        showToast(success + '개 제품, ' + totalAssigned + '개 채널 배정 완료!');

        const resultDiv = document.getElementById('auto-assign-result');
        if (resultDiv) {
          resultDiv.className = 'bg-green-50 border border-green-200 rounded-lg p-4';
          resultDiv.innerHTML = '<div class="text-green-800 font-semibold mb-2">✅ 자동 배정 완료</div><div class="text-sm text-green-700">• 처리 제품: '+success+'개<br>• 배정된 채널: '+totalAssigned+'개</div>';
          resultDiv.classList.remove('hidden');
        }
        loadAutomation();
      } catch(e) { showToast('자동 배정 실패: ' + e.message, 'error'); }
    }

    // 알림 로드
    async function loadNotifications() {
      try {
        const res = await axios.get(API + '/dashboard/notifications');
        const list = res.data.data || [];
        const unread = list.filter(n => !n.is_read).length;
        document.getElementById('notif-count-text').textContent = '전체 '+list.length+'개 · 미읽음 '+unread+'개';

        let html = '';
        list.forEach(n => {
          const icons = { hospital_apply: 'hospital', product_submit: 'box', contract_expiry: 'file-contract', product_review: 'magnifying-glass' };
          html += '<div class="notification-item '+(n.is_read?'read':'unread')+'" onclick="readNotif('+n.id+', this)">';
          html += '<div class="flex items-start gap-3">';
          html += '<i class="fas fa-'+(icons[n.type]||'bell')+' text-indigo-500 mt-0.5"></i>';
          html += '<div class="flex-1"><div class="font-semibold text-sm">'+n.title+'</div>';
          html += '<div class="text-sm text-gray-600 mt-0.5">'+n.message+'</div>';
          html += '<div class="text-xs text-gray-400 mt-1">'+fmtDate(n.created_at)+'</div></div>';
          if (!n.is_read) html += '<div class="w-2 h-2 bg-indigo-600 rounded-full mt-1 flex-shrink-0"></div>';
          html += '</div></div>';
        });
        if (!html) html = '<div class="text-center py-12 text-gray-400"><i class="fas fa-bell-slash text-3xl mb-3 block"></i>알림이 없습니다</div>';
        document.getElementById('notifications-content').innerHTML = html;
      } catch(e) {}
    }

    async function readNotif(id, el) {
      await axios.patch(API + '/dashboard/notifications/' + id + '/read').catch(() => {});
      el.classList.remove('unread');
      el.classList.add('read');
    }

    async function markAllRead() {
      await axios.patch(API + '/dashboard/notifications/read-all');
      showToast('전체 읽음 처리 완료');
      loadNotifications();
    }

    // 채널 배정 모달
    async function openAssignModal() {
      const [prods, channels] = await Promise.all([
        axios.get(API + '/products?status=approved&limit=100'),
        axios.get(API + '/distributions/channels')
      ]);
      const ps = document.getElementById('assign-product');
      ps.innerHTML = '<option value="">선택</option>';
      (prods.data.data || []).forEach(p => { ps.innerHTML += '<option value="'+p.id+'">'+p.name+' ('+p.brand+')</option>'; });
      const cs = document.getElementById('assign-channel');
      cs.innerHTML = '<option value="">선택</option>';
      (channels.data.data || []).forEach(c => { cs.innerHTML += '<option value="'+c.id+'">'+c.name+' ('+c.platform+')</option>'; });
      openModal('assign-modal');
    }

    async function submitAssign(e) {
      e.preventDefault();
      try {
        await axios.post(API + '/distributions', {
          product_id: parseInt(document.getElementById('assign-product').value),
          channel_id: parseInt(document.getElementById('assign-channel').value),
          listing_price: parseFloat(document.getElementById('assign-price').value) || null
        });
        showToast('채널 배정 완료!');
        closeModal('assign-modal');
        loadDistributions();
      } catch(e) { showToast('배정 실패: ' + (e.response?.data?.error || e.message), 'error'); }
    }

    // 병원 입점 신청
    async function submitHospitalApply(e) {
      e.preventDefault();
      try {
        await axios.post(API + '/hospitals', {
          name: document.getElementById('apply-name').value,
          registration_number: document.getElementById('apply-reg').value,
          director_name: document.getElementById('apply-director').value,
          specialty: document.getElementById('apply-specialty').value,
          address: document.getElementById('apply-address').value,
          city: document.getElementById('apply-city').value,
          phone: document.getElementById('apply-phone').value,
          email: document.getElementById('apply-email').value,
          website: document.getElementById('apply-website').value || null
        });
        showToast('입점 신청이 완료되었습니다! 검토 후 연락드리겠습니다.');
        e.target.reset();
        showPage('hospitals');
      } catch(e) { showToast('신청 실패: ' + (e.response?.data?.error || e.message), 'error'); }
    }

    // 초기 로드
    document.addEventListener('DOMContentLoaded', () => {
      initAndSeed().then(() => loadDashboard());

      // 카테고리 필터 로드
      axios.get(API + '/products/categories').then(res => {
        const select = document.getElementById('product-category-filter');
        if (select) {
          select.innerHTML = '<option value="">전체 카테고리</option>';
          (res.data.data || []).forEach(c => { select.innerHTML += '<option value="'+c.id+'">'+c.name+'</option>'; });
        }
      });
    });
  </script>
</body>
</html>`;
}

export default app
