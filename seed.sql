-- =============================================
-- 닥터스에딧 시드 데이터
-- =============================================

-- 제품 카테고리
INSERT OR IGNORE INTO product_categories (id, name, name_en, description, sort_order) VALUES
(1, '스킨케어', 'Skincare', '피부 케어 제품', 1),
(2, '선케어', 'Sun Care', '자외선 차단 제품', 2),
(3, '화이트닝', 'Whitening', '미백 효과 제품', 3),
(4, '안티에이징', 'Anti-Aging', '노화 방지 제품', 4),
(5, '세정/클렌징', 'Cleansing', '세안 및 클렌징 제품', 5),
(6, '마스크/팩', 'Mask & Pack', '마스크 및 팩 제품', 6),
(7, '아이케어', 'Eye Care', '눈가 케어 제품', 7),
(8, '바디케어', 'Body Care', '바디 케어 제품', 8);

-- 유통 채널
INSERT OR IGNORE INTO distribution_channels (id, name, channel_type, platform, commission_rate) VALUES
(1, '롯데면세점', 'duty_free', '롯데면세점', 0.25),
(2, '신라면세점', 'duty_free', '신라면세점', 0.25),
(3, '신세계면세점', 'duty_free', '신세계면세점', 0.25),
(4, '쿠팡', 'online', '쿠팡', 0.15),
(5, '네이버스마트스토어', 'online', '네이버', 0.05),
(6, '올리브영', 'retail', '올리브영', 0.30),
(7, '의료기기전문몰', 'hospital', '병원전용', 0.10),
(8, '해외수출(일본)', 'export', 'Amazon Japan', 0.20),
(9, '해외수출(중국)', 'export', 'Tmall', 0.18),
(10, '무신사', 'online', '무신사', 0.15);

-- 샘플 병원 데이터
INSERT OR IGNORE INTO hospitals (id, name, registration_number, director_name, specialty, address, city, phone, email, status, tier, partnership_date, contract_expiry) VALUES
(1, '강남피부과의원', '123-45-67890', '김민준', '피부과', '서울 강남구 테헤란로 123', '서울', '02-1234-5678', 'contact@gangnam-derm.com', 'approved', 'premium', '2024-01-15', '2025-01-14'),
(2, '압구정성형외과', '234-56-78901', '이서연', '성형외과', '서울 강남구 압구정로 456', '서울', '02-2345-6789', 'info@apgujeong-ps.com', 'approved', 'vip', '2023-06-01', '2025-05-31'),
(3, '청담피부과', '345-67-89012', '박지훈', '피부과', '서울 강남구 청담동 789', '서울', '02-3456-7890', 'hello@cheongdam-derm.com', 'approved', 'standard', '2024-03-01', '2025-02-28'),
(4, '분당차병원피부과', '456-78-90123', '최수현', '피부과', '경기 성남시 분당구 야탑로 321', '성남', '031-4567-8901', 'bundang@chaderma.com', 'reviewing', 'standard', NULL, NULL),
(5, '부산해운대피부과', '567-89-01234', '정도윤', '피부과', '부산 해운대구 해운대로 654', '부산', '051-5678-9012', 'busan@haeundae-derm.com', 'pending', 'standard', NULL, NULL);

-- 샘플 제품 데이터
INSERT OR IGNORE INTO products (id, hospital_id, category_id, name, name_en, brand, sku, description, price_hospital, price_duty_free, price_online, price_retail, status, is_duty_free_eligible, is_online_eligible, main_benefit, skin_type) VALUES
(1, 1, 1, '닥터포뮬라 히알루론 세럼', 'Dr.Formula Hyaluronic Serum', '닥터포뮬라', 'DF-HS-001', '피부과 전문의가 개발한 고농축 히알루론산 세럼. 즉각적인 수분 보충과 피부 장벽 강화에 효과적입니다.', 45000, 68000, 62000, 75000, 'approved', 1, 1, 'hydrating', 'all'),
(2, 1, 4, '리쥬브 앤티에이징 크림', 'Rejuve Anti-Aging Cream', '닥터포뮬라', 'DF-AA-002', '레티놀과 펩타이드 복합 성분으로 주름 개선 및 탄력 회복에 탁월한 효과를 보여줍니다.', 78000, 115000, 105000, 130000, 'approved', 1, 1, 'anti-aging', 'dry'),
(3, 2, 3, '브라이트닝 비타C 앰플', 'Brightening Vita-C Ampoule', '압구정라보', 'AP-BC-001', '고농도 비타민C 유도체 함유로 칙칙한 피부톤을 밝혀주고 기미, 잡티 개선에 도움을 줍니다.', 55000, 82000, 75000, 95000, 'approved', 1, 1, 'brightening', 'all'),
(4, 2, 7, '아이리페어 아이크림', 'Eye Repair Eye Cream', '압구정라보', 'AP-EC-002', '눈가 전용 성분으로 다크서클 개선, 눈가 주름 완화, 붓기 감소에 도움을 줍니다.', 42000, 62000, 58000, 70000, 'approved', 0, 1, 'anti-aging', 'sensitive'),
(5, 3, 2, '선스크린 프로 SPF50+', 'Sunscreen Pro SPF50+', '청담더마', 'CD-SS-001', '자외선 A/B 차단은 물론 블루라이트까지 차단하는 피부과 추천 선크림. 백탁 없는 산뜻한 마무리.', 28000, 42000, 38000, 48000, 'reviewing', 1, 1, 'sun protection', 'oily'),
(6, 3, 5, '딥클렌징 에효 폼', 'Deep Cleansing Enzyme Foam', '청담더마', 'CD-CF-002', '효소 성분 함유로 모공 속 피지와 각질을 부드럽게 제거. 피부 자극 없는 저자극 클렌저.', 22000, NULL, 32000, 38000, 'pending', 0, 1, 'cleansing', 'combination');

-- 샘플 계약 데이터
INSERT OR IGNORE INTO contracts (id, hospital_id, contract_number, contract_type, status, start_date, end_date, commission_rate, channels, signed_at) VALUES
(1, 1, 'CONTRACT-2024-001', 'partnership', 'active', '2024-01-15', '2025-01-14', 0.15, '["duty_free","online","hospital"]', '2024-01-12'),
(2, 2, 'CONTRACT-2023-002', 'exclusive', 'active', '2023-06-01', '2025-05-31', 0.12, '["duty_free","online","hospital","export"]', '2023-05-28'),
(3, 3, 'CONTRACT-2024-003', 'distribution', 'active', '2024-03-01', '2025-02-28', 0.15, '["online","hospital"]', '2024-02-25');

-- 제품 유통 배정 데이터
INSERT OR IGNORE INTO product_distributions (product_id, channel_id, status, listing_price, auto_assigned) VALUES
(1, 1, 'active', 68000, 1),  -- 히알루론 세럼 → 롯데면세점
(1, 2, 'active', 68000, 1),  -- 히알루론 세럼 → 신라면세점
(1, 4, 'active', 62000, 1),  -- 히알루론 세럼 → 쿠팡
(1, 5, 'active', 62000, 0),  -- 히알루론 세럼 → 네이버
(2, 1, 'active', 115000, 1), -- 앤티에이징 크림 → 롯데면세점
(2, 3, 'active', 115000, 1), -- 앤티에이징 크림 → 신세계면세점
(2, 4, 'active', 105000, 1), -- 앤티에이징 크림 → 쿠팡
(3, 1, 'active', 82000, 1),  -- 비타C 앰플 → 롯데면세점
(3, 2, 'active', 82000, 1),  -- 비타C 앰플 → 신라면세점
(3, 4, 'active', 75000, 1),  -- 비타C 앰플 → 쿠팡
(3, 8, 'active', 92000, 0),  -- 비타C 앰플 → 해외수출(일본)
(4, 4, 'active', 58000, 0),  -- 아이크림 → 쿠팡
(4, 5, 'active', 58000, 0);  -- 아이크림 → 네이버

-- 샘플 알림 데이터
INSERT OR IGNORE INTO notifications (type, title, message, related_id, related_type) VALUES
('hospital_apply', '새 병원 입점 신청', '부산해운대피부과에서 파트너십 신청을 제출했습니다.', 5, 'hospital'),
('product_submit', '새 제품 등록 요청', '청담피부과에서 딥클렌징 에효 폼 제품 등록을 요청했습니다.', 6, 'product'),
('contract_expiry', '계약 만료 예정', '강남피부과의원 계약이 30일 후 만료됩니다. 갱신을 검토해주세요.', 1, 'contract'),
('product_review', '제품 심사 대기', '선스크린 프로 SPF50+ 제품이 심사 대기 중입니다.', 5, 'product');
