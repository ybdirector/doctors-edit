# 닥터스에딧 (DoctorsEdit) - 병원 전문 화장품 플랫폼

## 프로젝트 개요

닥터스에딧은 병원과 화장품 브랜드를 연결하는 B2B 플랫폼으로, 병원 파트너십 관리부터 면세점/온라인 채널 유통까지 모든 프로세스를 **완전 자동화**합니다.

## 주요 기능

### 🏥 병원 파트너십 관리
- **병원 입점 신청**: 온라인 신청 폼 → 자동 검토 큐 배정
- **병원 심사 및 승인**: 상태 관리 (대기 → 심사 → 승인/거절)
- **자동 계약 생성**: 병원 승인 시 표준 계약서 자동 발행
- **병원 등급 관리**: Standard / Premium / VIP 등급 분류

### 📦 제품 유통 관리
- **제품 등록 및 큐레이션**: 병원 제품 등록 → 전문 심사
- **자동 채널 배정**: 면세점/온라인 자격 기준에 따라 자동 분배
  - 면세점 자격 → 롯데/신라/신세계 면세점 동시 배정
  - 온라인 자격 → 쿠팡/네이버 자동 배정
- **10개 유통 채널**: 면세점 3곳, 온라인 3곳, 소매/수출/병원 포함

### 📄 계약 관리
- 계약서 자동 생성 및 발행
- 전자 서명 워크플로우
- 만료 30일 전 자동 알림
- 계약 자동 갱신 기능

### 🤖 자동화 센터
- 병원 승인 → 계약 자동 생성
- 제품 승인 → 채널 자동 배정
- 일괄 자동 배정 실행
- 만료 계약 일괄 갱신

### 📊 대시보드
- 실시간 KPI 모니터링
- 처리 파이프라인 현황
- 채널별 제품 배정 현황
- 활동 로그

## 기술 스택

- **Backend**: Hono Framework (TypeScript)
- **Runtime**: Cloudflare Workers / Pages
- **Database**: Cloudflare D1 (SQLite)
- **Frontend**: Vanilla JS + Tailwind CSS + Chart.js

## API 엔드포인트

### 병원 관리
- `GET /api/hospitals` - 병원 목록 (검색/필터)
- `GET /api/hospitals/stats` - 통계
- `GET /api/hospitals/:id` - 상세
- `POST /api/hospitals` - 입점 신청
- `PATCH /api/hospitals/:id/status` - 상태 변경 (승인/거절)
- `PUT /api/hospitals/:id` - 정보 수정

### 제품 관리
- `GET /api/products` - 제품 목록
- `GET /api/products/stats` - 통계
- `GET /api/products/categories` - 카테고리 목록
- `POST /api/products` - 제품 등록
- `PATCH /api/products/:id/status` - 상태 변경 (승인 시 자동 채널 배정)
- `PUT /api/products/:id` - 정보 수정

### 계약 관리
- `GET /api/contracts` - 계약 목록
- `GET /api/contracts/expiring` - 만료 예정 계약
- `POST /api/contracts` - 계약 생성
- `PATCH /api/contracts/:id/sign` - 계약 서명
- `PATCH /api/contracts/:id/renew` - 계약 갱신

### 유통 채널
- `GET /api/distributions` - 배정 현황
- `GET /api/distributions/channels` - 채널 목록
- `GET /api/distributions/stats` - 유통 통계
- `POST /api/distributions` - 채널 배정
- `POST /api/distributions/auto-assign` - 일괄 자동 배정

### 대시보드
- `GET /api/dashboard/overview` - 전체 현황
- `GET /api/dashboard/pipeline` - 처리 파이프라인
- `GET /api/dashboard/channel-performance` - 채널 성과

## 데이터 모델

| 테이블 | 설명 |
|--------|------|
| hospitals | 파트너 병원 정보 |
| products | 제품 정보 (공급가/판매가/채널 자격) |
| contracts | 파트너십 계약서 |
| distribution_channels | 유통 채널 (면세점/온라인/소매/수출) |
| product_distributions | 제품-채널 배정 현황 |
| notifications | 시스템 알림 |
| activity_logs | 활동 로그 |

## 배포

- **플랫폼**: Cloudflare Pages
- **상태**: 로컬 개발 환경 실행 중
- **마지막 업데이트**: 2026-02-19
