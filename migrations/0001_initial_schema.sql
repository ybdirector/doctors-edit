-- =============================================
-- 닥터스에딧 병원 전문 화장품 플랫폼
-- 초기 스키마 생성
-- =============================================

-- 1. 병원 테이블 (Hospital)
CREATE TABLE IF NOT EXISTS hospitals (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  registration_number TEXT UNIQUE NOT NULL,
  director_name TEXT NOT NULL,
  specialty TEXT NOT NULL,        -- 진료과 (피부과, 성형외과 등)
  address TEXT NOT NULL,
  city TEXT NOT NULL,
  phone TEXT NOT NULL,
  email TEXT UNIQUE NOT NULL,
  website TEXT,
  bed_count INTEGER DEFAULT 0,
  status TEXT DEFAULT 'pending',  -- pending, reviewing, approved, rejected, suspended
  tier TEXT DEFAULT 'standard',   -- standard, premium, vip
  partnership_date TEXT,
  contract_expiry TEXT,
  notes TEXT,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- 2. 병원 담당자 테이블
CREATE TABLE IF NOT EXISTS hospital_contacts (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  hospital_id INTEGER NOT NULL,
  name TEXT NOT NULL,
  position TEXT,
  phone TEXT,
  email TEXT,
  is_primary INTEGER DEFAULT 0,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (hospital_id) REFERENCES hospitals(id) ON DELETE CASCADE
);

-- 3. 제품 카테고리 테이블
CREATE TABLE IF NOT EXISTS product_categories (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  name_en TEXT,
  parent_id INTEGER,
  description TEXT,
  sort_order INTEGER DEFAULT 0,
  is_active INTEGER DEFAULT 1,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (parent_id) REFERENCES product_categories(id)
);

-- 4. 제품 테이블 (Product)
CREATE TABLE IF NOT EXISTS products (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  hospital_id INTEGER,
  category_id INTEGER,
  name TEXT NOT NULL,
  name_en TEXT,
  brand TEXT NOT NULL,
  sku TEXT UNIQUE NOT NULL,
  description TEXT,
  ingredients TEXT,
  usage_instructions TEXT,
  skin_type TEXT,               -- 피부 타입 (all, dry, oily, sensitive, combination)
  main_benefit TEXT,            -- 주요 효능 (brightening, anti-aging, hydrating 등)
  price_hospital REAL NOT NULL, -- 병원 공급가
  price_duty_free REAL,         -- 면세점 판매가
  price_online REAL,            -- 온라인 판매가
  price_retail REAL,            -- 일반 소매가
  stock_quantity INTEGER DEFAULT 0,
  min_order_quantity INTEGER DEFAULT 1,
  weight_g REAL,
  volume_ml REAL,
  country_of_origin TEXT DEFAULT '대한민국',
  manufacturer TEXT,
  certifications TEXT,          -- JSON array: 인증 목록
  images TEXT,                  -- JSON array: 이미지 URL 목록
  status TEXT DEFAULT 'pending', -- pending, reviewing, approved, rejected, discontinued
  is_duty_free_eligible INTEGER DEFAULT 0,
  is_online_eligible INTEGER DEFAULT 0,
  curator_notes TEXT,
  approved_at DATETIME,
  approved_by TEXT,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (hospital_id) REFERENCES hospitals(id),
  FOREIGN KEY (category_id) REFERENCES product_categories(id)
);

-- 5. 계약 테이블 (Contract)
CREATE TABLE IF NOT EXISTS contracts (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  hospital_id INTEGER NOT NULL,
  contract_number TEXT UNIQUE NOT NULL,
  contract_type TEXT NOT NULL,   -- partnership, distribution, exclusive
  status TEXT DEFAULT 'draft',   -- draft, sent, signed, active, expired, terminated
  start_date TEXT NOT NULL,
  end_date TEXT NOT NULL,
  commission_rate REAL DEFAULT 0.15,  -- 수수료율
  minimum_order_value REAL DEFAULT 0,
  payment_terms TEXT DEFAULT 'net30', -- 결제 조건
  territory TEXT,                -- 영업 지역
  channels TEXT,                 -- JSON array: 허용 유통 채널
  terms_and_conditions TEXT,
  auto_renewal INTEGER DEFAULT 1,
  signed_at DATETIME,
  signed_by TEXT,
  document_url TEXT,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (hospital_id) REFERENCES hospitals(id)
);

-- 6. 유통 채널 테이블 (Distribution Channel)
CREATE TABLE IF NOT EXISTS distribution_channels (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  channel_type TEXT NOT NULL,    -- duty_free, online, hospital, retail, export
  platform TEXT,                 -- 플랫폼명 (롯데면세점, 신라면세점, 쿠팡 등)
  contact_person TEXT,
  contact_email TEXT,
  contact_phone TEXT,
  commission_rate REAL DEFAULT 0.20,
  payment_cycle TEXT DEFAULT 'monthly',
  is_active INTEGER DEFAULT 1,
  notes TEXT,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- 7. 제품-채널 배정 테이블 (Product Distribution)
CREATE TABLE IF NOT EXISTS product_distributions (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  product_id INTEGER NOT NULL,
  channel_id INTEGER NOT NULL,
  status TEXT DEFAULT 'pending',  -- pending, active, paused, discontinued
  listing_price REAL,
  listing_date TEXT,
  delisting_date TEXT,
  auto_assigned INTEGER DEFAULT 0,  -- 자동 배정 여부
  notes TEXT,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (product_id) REFERENCES products(id),
  FOREIGN KEY (channel_id) REFERENCES distribution_channels(id),
  UNIQUE(product_id, channel_id)
);

-- 8. 주문 테이블 (Order)
CREATE TABLE IF NOT EXISTS orders (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  order_number TEXT UNIQUE NOT NULL,
  hospital_id INTEGER,
  channel_id INTEGER,
  order_type TEXT NOT NULL,      -- hospital_purchase, channel_sale, return
  status TEXT DEFAULT 'pending', -- pending, confirmed, processing, shipped, delivered, cancelled
  total_amount REAL NOT NULL,
  currency TEXT DEFAULT 'KRW',
  shipping_address TEXT,
  shipping_method TEXT,
  tracking_number TEXT,
  notes TEXT,
  ordered_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  confirmed_at DATETIME,
  shipped_at DATETIME,
  delivered_at DATETIME,
  FOREIGN KEY (hospital_id) REFERENCES hospitals(id),
  FOREIGN KEY (channel_id) REFERENCES distribution_channels(id)
);

-- 9. 주문 상세 테이블 (Order Items)
CREATE TABLE IF NOT EXISTS order_items (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  order_id INTEGER NOT NULL,
  product_id INTEGER NOT NULL,
  quantity INTEGER NOT NULL,
  unit_price REAL NOT NULL,
  discount_rate REAL DEFAULT 0,
  subtotal REAL NOT NULL,
  FOREIGN KEY (order_id) REFERENCES orders(id),
  FOREIGN KEY (product_id) REFERENCES products(id)
);

-- 10. 큐레이션 요청 테이블 (Curation Request)
CREATE TABLE IF NOT EXISTS curation_requests (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  product_id INTEGER NOT NULL,
  requested_channels TEXT NOT NULL,  -- JSON array
  priority TEXT DEFAULT 'normal',    -- urgent, high, normal, low
  status TEXT DEFAULT 'pending',     -- pending, in_review, approved, rejected
  requested_by TEXT,
  reviewed_by TEXT,
  review_notes TEXT,
  requested_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  reviewed_at DATETIME,
  FOREIGN KEY (product_id) REFERENCES products(id)
);

-- 11. 알림 테이블 (Notifications)
CREATE TABLE IF NOT EXISTS notifications (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  type TEXT NOT NULL,            -- hospital_apply, product_submit, contract_expiry 등
  title TEXT NOT NULL,
  message TEXT NOT NULL,
  related_id INTEGER,
  related_type TEXT,
  is_read INTEGER DEFAULT 0,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- 12. 활동 로그 테이블 (Activity Log)
CREATE TABLE IF NOT EXISTS activity_logs (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  entity_type TEXT NOT NULL,     -- hospital, product, contract, distribution
  entity_id INTEGER NOT NULL,
  action TEXT NOT NULL,          -- create, update, approve, reject, assign 등
  actor TEXT,
  details TEXT,                  -- JSON object
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- 인덱스 생성
CREATE INDEX IF NOT EXISTS idx_hospitals_status ON hospitals(status);
CREATE INDEX IF NOT EXISTS idx_hospitals_tier ON hospitals(tier);
CREATE INDEX IF NOT EXISTS idx_products_hospital ON products(hospital_id);
CREATE INDEX IF NOT EXISTS idx_products_status ON products(status);
CREATE INDEX IF NOT EXISTS idx_products_category ON products(category_id);
CREATE INDEX IF NOT EXISTS idx_contracts_hospital ON contracts(hospital_id);
CREATE INDEX IF NOT EXISTS idx_contracts_status ON contracts(status);
CREATE INDEX IF NOT EXISTS idx_distributions_product ON product_distributions(product_id);
CREATE INDEX IF NOT EXISTS idx_distributions_channel ON product_distributions(channel_id);
CREATE INDEX IF NOT EXISTS idx_orders_hospital ON orders(hospital_id);
CREATE INDEX IF NOT EXISTS idx_notifications_read ON notifications(is_read);
