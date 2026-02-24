export function getAdminHTML(): string {
  return `<!DOCTYPE html>
<html lang="ko">
<head>
  <meta charset="UTF-8"/>
  <meta name="viewport" content="width=device-width, initial-scale=1.0"/>
  <title>닥터스에딧 | 관리자 대시보드</title>
  <link href="https://cdn.jsdelivr.net/npm/@fortawesome/fontawesome-free@6.4.0/css/all.min.css" rel="stylesheet"/>
  <script src="https://cdn.jsdelivr.net/npm/axios@1.6.0/dist/axios.min.js"></script>
  <style>
    @import url('https://fonts.googleapis.com/css2?family=Noto+Sans+KR:wght@300;400;500;600;700;800&display=swap');
    *{box-sizing:border-box;margin:0;padding:0}
    body{font-family:'Noto Sans KR',sans-serif;background:#f0f4f8;color:#1e293b;display:flex;min-height:100vh}
    .sidebar{width:240px;min-width:240px;background:#0f172a;display:flex;flex-direction:column;position:fixed;top:0;left:0;height:100vh;z-index:50;overflow-y:auto}
    .sidebar-logo{padding:24px 20px 16px;border-bottom:1px solid rgba(255,255,255,0.08)}
    .logo-text{font-size:18px;font-weight:800;background:linear-gradient(135deg,#38bdf8,#818cf8);-webkit-background-clip:text;-webkit-text-fill-color:transparent}
    .logo-sub{font-size:11px;color:rgba(255,255,255,0.4);margin-top:3px}
    .logo-badge{display:inline-block;background:rgba(239,68,68,0.2);color:#fca5a5;font-size:10px;font-weight:600;padding:2px 8px;border-radius:10px;margin-top:4px;border:1px solid rgba(239,68,68,0.3)}
    .sidebar-menu{padding:16px 0;flex:1}
    .menu-section{padding:8px 16px 4px;font-size:10px;font-weight:700;color:rgba(255,255,255,0.3);letter-spacing:0.1em;text-transform:uppercase}
    .nav-item{display:flex;align-items:center;gap:10px;padding:10px 20px;color:rgba(255,255,255,0.6);cursor:pointer;transition:all 0.2s;font-size:14px;font-weight:500;border-left:3px solid transparent}
    .nav-item:hover{background:rgba(255,255,255,0.06);color:white}
    .nav-item.active{background:rgba(56,189,248,0.12);color:#38bdf8;border-left-color:#38bdf8}
    .nav-item i{width:18px;text-align:center;font-size:15px}
    .nav-badge{margin-left:auto;background:#ef4444;color:white;font-size:10px;font-weight:700;padding:1px 6px;border-radius:10px;display:none}
    .sidebar-footer{padding:16px 20px;border-top:1px solid rgba(255,255,255,0.08)}
    .sidebar-footer a{font-size:13px;color:rgba(255,255,255,0.4);text-decoration:none;display:flex;align-items:center;gap:8px;transition:color 0.2s}
    .sidebar-footer a:hover{color:#38bdf8}
    .main{margin-left:240px;flex:1;display:flex;flex-direction:column;min-height:100vh}
    .topbar{background:white;padding:0 32px;height:64px;display:flex;align-items:center;justify-content:space-between;border-bottom:1px solid #e2e8f0;position:sticky;top:0;z-index:40}
    .topbar-title h1{font-size:20px;font-weight:700;color:#0f172a}
    .topbar-title p{font-size:13px;color:#64748b;margin-top:2px}
    .topbar-right{display:flex;align-items:center;gap:16px}
    .topbar-btn{width:36px;height:36px;border-radius:10px;background:#f1f5f9;border:none;cursor:pointer;display:flex;align-items:center;justify-content:center;color:#64748b;transition:all 0.2s;position:relative}
    .topbar-btn:hover{background:#e2e8f0;color:#0f172a}
    .notif-dot{position:absolute;top:6px;right:6px;width:8px;height:8px;background:#ef4444;border-radius:50%;border:2px solid white;display:none}
    .admin-avatar{width:36px;height:36px;border-radius:10px;background:linear-gradient(135deg,#0ea5e9,#6366f1);display:flex;align-items:center;justify-content:center;color:white;font-size:13px;font-weight:700}
    .content{padding:28px 32px;flex:1}
    .page{display:none}
    .page.active{display:block}
    .stats-grid{display:grid;grid-template-columns:repeat(4,1fr);gap:20px;margin-bottom:28px}
    .stat-card{background:white;border-radius:16px;padding:22px 24px;border:1px solid #e8edf4;transition:all 0.2s;position:relative;overflow:hidden}
    .stat-card::before{content:'';position:absolute;top:0;left:0;right:0;height:3px}
    .stat-card.blue::before{background:linear-gradient(90deg,#0ea5e9,#38bdf8)}
    .stat-card.green::before{background:linear-gradient(90deg,#10b981,#34d399)}
    .stat-card.purple::before{background:linear-gradient(90deg,#8b5cf6,#a78bfa)}
    .stat-card.orange::before{background:linear-gradient(90deg,#f59e0b,#fbbf24)}
    .stat-card:hover{transform:translateY(-2px);box-shadow:0 8px 24px rgba(0,0,0,0.08)}
    .stat-icon{width:44px;height:44px;border-radius:12px;display:flex;align-items:center;justify-content:center;font-size:18px;margin-bottom:14px}
    .stat-icon.blue{background:#eff6ff;color:#0ea5e9}
    .stat-icon.green{background:#f0fdf4;color:#10b981}
    .stat-icon.purple{background:#f5f3ff;color:#8b5cf6}
    .stat-icon.orange{background:#fffbeb;color:#f59e0b}
    .stat-num{font-size:28px;font-weight:800;color:#0f172a;line-height:1}
    .stat-label{font-size:13px;color:#64748b;margin-top:6px}
    .stat-change{font-size:12px;margin-top:8px;font-weight:600;color:#10b981}
    .card{background:white;border-radius:16px;border:1px solid #e8edf4;overflow:hidden;margin-bottom:24px}
    .card-header{padding:18px 24px;border-bottom:1px solid #f1f5f9;display:flex;align-items:center;justify-content:space-between}
    .card-title{font-size:15px;font-weight:700;color:#0f172a;display:flex;align-items:center;gap:8px}
    .card-footer{padding:14px 24px;border-top:1px solid #f1f5f9;background:#fafbfc;font-size:13px;color:#64748b}
    .table-wrap{overflow-x:auto}
    table{width:100%;border-collapse:collapse}
    thead tr{background:#f8fafc}
    th{padding:11px 16px;text-align:left;font-size:12px;font-weight:700;color:#64748b;letter-spacing:0.05em;text-transform:uppercase;white-space:nowrap}
    td{padding:13px 16px;font-size:14px;color:#374151;border-bottom:1px solid #f1f5f9;vertical-align:middle}
    tr:last-child td{border-bottom:none}
    tr:hover td{background:#f8fafc}
    .td-name{font-weight:600;color:#0f172a}
    .td-sub{font-size:12px;color:#94a3b8;margin-top:2px}
    .badge{display:inline-flex;align-items:center;gap:4px;padding:3px 10px;border-radius:20px;font-size:12px;font-weight:600}
    .badge-pending{background:#fef3c7;color:#92400e}
    .badge-reviewing{background:#dbeafe;color:#1e40af}
    .badge-approved{background:#d1fae5;color:#065f46}
    .badge-rejected{background:#fee2e2;color:#991b1b}
    .badge-active{background:#d1fae5;color:#065f46}
    .badge-draft{background:#f1f5f9;color:#475569}
    .badge-expired{background:#fee2e2;color:#991b1b}
    .badge-terminated{background:#fef3c7;color:#92400e}
    .badge-standard{background:#f1f5f9;color:#475569}
    .badge-premium{background:#fef3c7;color:#92400e}
    .badge-vip{background:#fde68a;color:#78350f}
    .badge-inactive{background:#f1f5f9;color:#94a3b8}
    .btn{display:inline-flex;align-items:center;gap:6px;padding:8px 16px;border-radius:8px;font-size:13px;font-weight:600;cursor:pointer;border:none;transition:all 0.2s;text-decoration:none;font-family:inherit}
    .btn-sm{padding:5px 10px;font-size:12px}
    .btn-primary{background:linear-gradient(135deg,#0ea5e9,#6366f1);color:white}
    .btn-primary:hover{transform:translateY(-1px);box-shadow:0 4px 12px rgba(14,165,233,0.4)}
    .btn-success{background:#10b981;color:white}
    .btn-success:hover{background:#059669}
    .btn-danger{background:#ef4444;color:white}
    .btn-danger:hover{background:#dc2626}
    .btn-secondary{background:#f1f5f9;color:#475569;border:1px solid #e2e8f0}
    .btn-secondary:hover{background:#e2e8f0}
    .btn-warning{background:#f59e0b;color:white}
    .btn-warning:hover{background:#d97706}
    .btn-ghost{background:transparent;color:#64748b;padding:6px 10px;border:none}
    .btn-ghost:hover{background:#f1f5f9;color:#0f172a}
    .action-btns{display:flex;gap:6px;flex-wrap:wrap}
    .filter-bar{display:flex;gap:10px;align-items:center;flex-wrap:wrap;padding:16px 24px;border-bottom:1px solid #f1f5f9;background:#fafbfc}
    .filter-bar input,.filter-bar select{padding:8px 14px;border:1px solid #e2e8f0;border-radius:8px;font-size:13px;color:#374151;background:white;font-family:inherit;outline:none;transition:border 0.2s}
    .filter-bar input:focus,.filter-bar select:focus{border-color:#0ea5e9}
    .filter-bar input{min-width:200px}
    .modal-overlay{position:fixed;inset:0;background:rgba(15,23,42,0.6);backdrop-filter:blur(4px);z-index:200;display:flex;align-items:center;justify-content:center;opacity:0;pointer-events:none;transition:opacity 0.2s}
    .modal-overlay.open{opacity:1;pointer-events:all}
    .modal{background:white;border-radius:20px;width:90%;max-width:640px;max-height:90vh;overflow-y:auto;transform:translateY(20px);transition:transform 0.2s;box-shadow:0 24px 80px rgba(0,0,0,0.2)}
    .modal-overlay.open .modal{transform:translateY(0)}
    .modal-header{padding:20px 24px;border-bottom:1px solid #f1f5f9;display:flex;align-items:center;justify-content:space-between;position:sticky;top:0;background:white;z-index:1}
    .modal-title{font-size:16px;font-weight:700;color:#0f172a}
    .modal-close{width:32px;height:32px;border-radius:8px;background:#f1f5f9;border:none;cursor:pointer;display:flex;align-items:center;justify-content:center;color:#64748b;font-size:16px;transition:all 0.2s}
    .modal-close:hover{background:#e2e8f0;color:#0f172a}
    .modal-body{padding:24px}
    .modal-footer{padding:16px 24px;border-top:1px solid #f1f5f9;display:flex;justify-content:flex-end;gap:10px}
    .info-grid{display:grid;grid-template-columns:1fr 1fr;gap:14px}
    .info-item{display:flex;flex-direction:column;gap:4px}
    .info-item.full{grid-column:1/-1}
    .info-label{font-size:12px;font-weight:600;color:#94a3b8;text-transform:uppercase;letter-spacing:0.05em}
    .info-value{font-size:14px;color:#0f172a;padding:8px 12px;background:#f8fafc;border-radius:8px;min-height:36px;display:flex;align-items:center}
    .form-grid{display:grid;grid-template-columns:1fr 1fr;gap:16px}
    .form-group{display:flex;flex-direction:column;gap:6px}
    .form-group.full{grid-column:1/-1}
    .form-label{font-size:13px;font-weight:600;color:#374151}
    .form-label .req{color:#ef4444}
    .form-input{padding:9px 14px;border:1px solid #e2e8f0;border-radius:8px;font-size:14px;color:#0f172a;font-family:inherit;outline:none;transition:border 0.2s}
    .form-input:focus{border-color:#0ea5e9;box-shadow:0 0 0 3px rgba(14,165,233,0.1)}
    textarea.form-input{resize:vertical;min-height:80px}
    .pipeline{display:grid;grid-template-columns:repeat(4,1fr);gap:16px;margin-bottom:24px}
    .pipeline-col{background:white;border-radius:14px;border:1px solid #e8edf4;overflow:hidden}
    .pipeline-header{padding:14px 16px;font-size:13px;font-weight:700;display:flex;justify-content:space-between;align-items:center}
    .ph-pending{background:#fffbeb;color:#92400e}
    .ph-reviewing{background:#eff6ff;color:#1e40af}
    .ph-approved{background:#f0fdf4;color:#065f46}
    .ph-rejected{background:#fef2f2;color:#991b1b}
    .pipeline-count{background:rgba(0,0,0,0.1);padding:2px 8px;border-radius:10px;font-size:12px}
    .p-card{margin:8px;padding:12px;background:#f8fafc;border-radius:10px;cursor:pointer;transition:all 0.2s;border:1px solid transparent}
    .p-card:hover{background:white;border-color:#e2e8f0;box-shadow:0 2px 8px rgba(0,0,0,0.06)}
    .p-card-name{font-size:13px;font-weight:600;color:#0f172a}
    .p-card-meta{font-size:11px;color:#94a3b8;margin-top:3px}
    .chart-grid{display:grid;grid-template-columns:2fr 1fr;gap:20px;margin-bottom:24px}
    .mini-chart{height:180px;display:flex;align-items:flex-end;gap:8px;padding:16px 24px}
    .bar{flex:1;border-radius:6px 6px 0 0;background:linear-gradient(to top,#0ea5e9,#38bdf8);cursor:pointer}
    .bar:hover{opacity:0.8}
    .bar-label{font-size:10px;color:#94a3b8;text-align:center;margin-top:4px}
    .activity-list{padding:8px 0}
    .activity-item{padding:12px 24px;display:flex;align-items:flex-start;gap:14px;border-bottom:1px solid #f1f5f9}
    .activity-item:last-child{border-bottom:none}
    .activity-icon{width:36px;height:36px;border-radius:10px;display:flex;align-items:center;justify-content:center;font-size:14px;flex-shrink:0}
    .ai-green{background:#f0fdf4;color:#10b981}
    .ai-blue{background:#eff6ff;color:#3b82f6}
    .ai-orange{background:#fffbeb;color:#f59e0b}
    .activity-content{flex:1}
    .activity-title{font-size:14px;font-weight:600;color:#0f172a}
    .activity-desc{font-size:13px;color:#64748b;margin-top:2px}
    .activity-time{font-size:11px;color:#94a3b8;margin-top:4px}
    .auto-card{background:white;border-radius:14px;border:1px solid #e8edf4;padding:20px 24px;display:flex;align-items:center;gap:20px;margin-bottom:14px}
    .auto-icon{width:48px;height:48px;border-radius:14px;display:flex;align-items:center;justify-content:center;font-size:20px;flex-shrink:0}
    .auto-content{flex:1}
    .auto-title{font-size:15px;font-weight:700;color:#0f172a}
    .auto-desc{font-size:13px;color:#64748b;margin-top:4px}
    .auto-meta{font-size:12px;color:#94a3b8;margin-top:6px}
    .toggle{width:44px;height:24px;border-radius:12px;background:#e2e8f0;position:relative;cursor:pointer;transition:background 0.2s;flex-shrink:0;border:none}
    .toggle.on{background:#10b981}
    .toggle::after{content:'';position:absolute;top:2px;left:2px;width:20px;height:20px;border-radius:50%;background:white;transition:left 0.2s;box-shadow:0 1px 4px rgba(0,0,0,0.2)}
    .toggle.on::after{left:22px}
    .section-hd{font-size:16px;font-weight:700;color:#0f172a;margin-bottom:16px;padding-left:12px;border-left:4px solid #0ea5e9}
    #toast-wrap{position:fixed;bottom:24px;right:24px;z-index:9999;display:flex;flex-direction:column;gap:8px}
    .t-item{padding:12px 20px;border-radius:10px;font-size:14px;font-weight:500;color:white;box-shadow:0 8px 24px rgba(0,0,0,0.15);display:flex;align-items:center;gap:10px;max-width:320px;animation:tslide 0.3s ease}
    .t-success{background:#10b981}.t-error{background:#ef4444}.t-info{background:#3b82f6}
    @keyframes tslide{from{transform:translateX(100%);opacity:0}to{transform:translateX(0);opacity:1}}
    .empty-state{padding:48px 24px;text-align:center;color:#94a3b8}
    .empty-state i{font-size:36px;margin-bottom:12px;display:block;opacity:0.4}
    @media(max-width:1024px){.stats-grid{grid-template-columns:repeat(2,1fr)}.chart-grid{grid-template-columns:1fr}.pipeline{grid-template-columns:repeat(2,1fr)}}
  </style>
</head>
<body>

<aside class="sidebar">
  <div class="sidebar-logo">
    <div class="logo-text">DoctorsEdit</div>
    <div class="logo-sub">(주)아이디어퍼스트</div>
    <div class="logo-badge">ADMIN</div>
  </div>
  <nav class="sidebar-menu">
    <div class="menu-section">메인</div>
    <div class="nav-item active" id="nav-dashboard" onclick="showPage('dashboard')"><i class="fas fa-th-large"></i> 대시보드</div>
    <div class="menu-section">관리</div>
    <div class="nav-item" id="nav-hospitals" onclick="showPage('hospitals')"><i class="fas fa-hospital"></i> 병원 관리 <span class="nav-badge" id="badge-h">0</span></div>
    <div class="nav-item" id="nav-products" onclick="showPage('products')"><i class="fas fa-flask"></i> 제품 관리 <span class="nav-badge" id="badge-p">0</span></div>
    <div class="nav-item" id="nav-contracts" onclick="showPage('contracts')"><i class="fas fa-file-contract"></i> 계약 관리</div>
    <div class="nav-item" id="nav-distributions" onclick="showPage('distributions')"><i class="fas fa-store"></i> 유통 채널</div>
    <div class="menu-section">시스템</div>
    <div class="nav-item" id="nav-automation" onclick="showPage('automation')"><i class="fas fa-robot"></i> 자동화</div>
    <div class="nav-item" id="nav-notifications" onclick="showPage('notifications')"><i class="fas fa-bell"></i> 알림</div>
  </nav>
  <div class="sidebar-footer">
    <a href="/"><i class="fas fa-arrow-left"></i> 홈페이지로</a>
  </div>
</aside>

<div class="main">
  <div class="topbar">
    <div class="topbar-title">
      <h1 id="page-title">대시보드</h1>
      <p id="page-sub">플랫폼 현황 한눈에 보기</p>
    </div>
    <div class="topbar-right">
      <button class="topbar-btn" onclick="showPage('notifications')" title="알림">
        <i class="fas fa-bell"></i>
        <span class="notif-dot" id="notif-dot"></span>
      </button>
      <button class="topbar-btn" onclick="initDB()" title="DB 초기화">
        <i class="fas fa-database"></i>
      </button>
      <div class="admin-avatar">AD</div>
    </div>
  </div>

  <div class="content">

    <!-- DASHBOARD -->
    <div class="page active" id="page-dashboard">
      <div class="stats-grid">
        <div class="stat-card blue"><div class="stat-icon blue"><i class="fas fa-hospital"></i></div><div class="stat-num" id="ds-h">-</div><div class="stat-label">파트너 병원</div><div class="stat-change" id="ds-h2"></div></div>
        <div class="stat-card green"><div class="stat-icon green"><i class="fas fa-flask"></i></div><div class="stat-num" id="ds-p">-</div><div class="stat-label">등록 제품</div><div class="stat-change" id="ds-p2"></div></div>
        <div class="stat-card purple"><div class="stat-icon purple"><i class="fas fa-file-contract"></i></div><div class="stat-num" id="ds-c">-</div><div class="stat-label">활성 계약</div><div class="stat-change" id="ds-c2"></div></div>
        <div class="stat-card orange"><div class="stat-icon orange"><i class="fas fa-store"></i></div><div class="stat-num" id="ds-d">-</div><div class="stat-label">유통 배정</div><div class="stat-change" id="ds-d2"></div></div>
      </div>
      <div class="section-hd">입점 신청 파이프라인</div>
      <div class="pipeline">
        <div class="pipeline-col"><div class="pipeline-header ph-pending">대기중 <span class="pipeline-count" id="pc-pending">0</span></div><div id="pl-pending"></div></div>
        <div class="pipeline-col"><div class="pipeline-header ph-reviewing">검토중 <span class="pipeline-count" id="pc-reviewing">0</span></div><div id="pl-reviewing"></div></div>
        <div class="pipeline-col"><div class="pipeline-header ph-approved">승인 <span class="pipeline-count" id="pc-approved">0</span></div><div id="pl-approved"></div></div>
        <div class="pipeline-col"><div class="pipeline-header ph-rejected">거절 <span class="pipeline-count" id="pc-rejected">0</span></div><div id="pl-rejected"></div></div>
      </div>
      <div class="chart-grid">
        <div class="card">
          <div class="card-header"><span class="card-title"><i class="fas fa-chart-bar"></i> 월별 신청 현황</span></div>
          <div class="mini-chart" id="month-chart"></div>
        </div>
        <div class="card">
          <div class="card-header"><span class="card-title"><i class="fas fa-clock"></i> 최근 활동</span></div>
          <div class="activity-list" id="recent-activity"></div>
        </div>
      </div>
    </div>

    <!-- HOSPITALS -->
    <div class="page" id="page-hospitals">
      <div class="card">
        <div class="card-header">
          <span class="card-title"><i class="fas fa-hospital"></i> 병원 목록</span>
          <button class="btn btn-primary" onclick="openAddHospital()"><i class="fas fa-plus"></i> 병원 추가</button>
        </div>
        <div class="filter-bar">
          <input type="text" id="h-search" placeholder="병원명, 원장명 검색..." oninput="loadHospitals()"/>
          <select id="h-status" onchange="loadHospitals()">
            <option value="">전체 상태</option>
            <option value="pending">대기중</option>
            <option value="reviewing">검토중</option>
            <option value="approved">승인</option>
            <option value="rejected">거절</option>
          </select>
          <select id="h-tier" onchange="loadHospitals()">
            <option value="">전체 등급</option>
            <option value="standard">Standard</option>
            <option value="premium">Premium</option>
            <option value="vip">VIP</option>
          </select>
        </div>
        <div class="table-wrap">
          <table>
            <thead><tr><th>병원명</th><th>원장</th><th>전문과</th><th>지역</th><th>등급</th><th>상태</th><th>신청일</th><th>관리</th></tr></thead>
            <tbody id="h-tbody"></tbody>
          </table>
        </div>
        <div class="card-footer" id="h-footer">로딩중...</div>
      </div>
    </div>

    <!-- PRODUCTS -->
    <div class="page" id="page-products">
      <div class="card">
        <div class="card-header">
          <span class="card-title"><i class="fas fa-flask"></i> 제품 목록</span>
          <button class="btn btn-primary" onclick="openAddProduct()"><i class="fas fa-plus"></i> 제품 추가</button>
        </div>
        <div class="filter-bar">
          <input type="text" id="p-search" placeholder="제품명, 브랜드 검색..." oninput="loadProducts()"/>
          <select id="p-status" onchange="loadProducts()">
            <option value="">전체 상태</option>
            <option value="pending">대기중</option>
            <option value="reviewing">검토중</option>
            <option value="approved">승인</option>
            <option value="rejected">거절</option>
          </select>
          <select id="p-cat" onchange="loadProducts()"><option value="">전체 카테고리</option></select>
        </div>
        <div class="table-wrap">
          <table>
            <thead><tr><th>제품명</th><th>병원</th><th>카테고리</th><th>공급가</th><th>면세</th><th>온라인</th><th>상태</th><th>관리</th></tr></thead>
            <tbody id="p-tbody"></tbody>
          </table>
        </div>
        <div class="card-footer" id="p-footer">로딩중...</div>
      </div>
    </div>

    <!-- CONTRACTS -->
    <div class="page" id="page-contracts">
      <div class="card">
        <div class="card-header">
          <span class="card-title"><i class="fas fa-file-contract"></i> 계약 목록</span>
          <button class="btn btn-primary" onclick="openAddContract()"><i class="fas fa-plus"></i> 계약 생성</button>
        </div>
        <div class="filter-bar">
          <input type="text" id="c-search" placeholder="계약번호, 병원명 검색..." oninput="loadContracts()"/>
          <select id="c-status" onchange="loadContracts()">
            <option value="">전체 상태</option>
            <option value="draft">초안</option>
            <option value="active">활성</option>
            <option value="expired">만료</option>
            <option value="terminated">해지</option>
          </select>
        </div>
        <div class="table-wrap">
          <table>
            <thead><tr><th>계약번호</th><th>병원</th><th>유형</th><th>수수료</th><th>시작일</th><th>만료일</th><th>상태</th><th>관리</th></tr></thead>
            <tbody id="c-tbody"></tbody>
          </table>
        </div>
        <div class="card-footer" id="c-footer">로딩중...</div>
      </div>
    </div>

    <!-- DISTRIBUTIONS -->
    <div class="page" id="page-distributions">
      <div class="card">
        <div class="card-header">
          <span class="card-title"><i class="fas fa-store"></i> 유통 배정 현황</span>
          <button class="btn btn-primary" onclick="openAddDist()"><i class="fas fa-plus"></i> 채널 배정</button>
        </div>
        <div class="filter-bar">
          <select id="d-ch" onchange="loadDistributions()"><option value="">전체 채널</option></select>
          <select id="d-status" onchange="loadDistributions()">
            <option value="">전체 상태</option>
            <option value="pending">대기중</option>
            <option value="active">활성</option>
            <option value="inactive">비활성</option>
          </select>
        </div>
        <div class="table-wrap">
          <table>
            <thead><tr><th>제품명</th><th>채널</th><th>유형</th><th>판매가</th><th>배정방식</th><th>배정일</th><th>상태</th><th>관리</th></tr></thead>
            <tbody id="d-tbody"></tbody>
          </table>
        </div>
        <div class="card-footer" id="d-footer">로딩중...</div>
      </div>
    </div>

    <!-- AUTOMATION -->
    <div class="page" id="page-automation">
      <div class="section-hd">자동화 워크플로우</div>
      <div class="auto-card">
        <div class="auto-icon" style="background:#eff6ff;color:#3b82f6"><i class="fas fa-file-signature"></i></div>
        <div class="auto-content">
          <div class="auto-title">계약 자동 생성</div>
          <div class="auto-desc">병원 승인 시 기본 계약서 자동 생성. 수수료율 15%, Net30 결제 조건.</div>
          <div class="auto-meta"><i class="fas fa-check-circle" style="color:#10b981"></i> 활성화됨</div>
        </div>
        <button class="toggle on" onclick="this.classList.toggle('on')"></button>
      </div>
      <div class="auto-card">
        <div class="auto-icon" style="background:#f0fdf4;color:#10b981"><i class="fas fa-store"></i></div>
        <div class="auto-content">
          <div class="auto-title">유통 채널 자동 배정</div>
          <div class="auto-desc">제품 승인 시 면세점(롯데·신라·신세계) 및 온라인(쿠팡·네이버) 채널 자동 배정.</div>
          <div class="auto-meta"><i class="fas fa-check-circle" style="color:#10b981"></i> 10개 채널 연동</div>
        </div>
        <button class="toggle on" onclick="this.classList.toggle('on')"></button>
      </div>
      <div class="auto-card">
        <div class="auto-icon" style="background:#fffbeb;color:#f59e0b"><i class="fas fa-bell"></i></div>
        <div class="auto-content">
          <div class="auto-title">계약 만료 알림</div>
          <div class="auto-desc">계약 만료 30일 전 자동 알림. 자동 갱신 설정 계약은 연장 처리.</div>
          <div class="auto-meta"><i class="fas fa-clock" style="color:#f59e0b"></i> 매일 오전 9시 실행</div>
        </div>
        <button class="toggle on" onclick="this.classList.toggle('on')"></button>
      </div>
      <div class="auto-card">
        <div class="auto-icon" style="background:#f5f3ff;color:#8b5cf6"><i class="fas fa-sync-alt"></i></div>
        <div class="auto-content">
          <div class="auto-title">일괄 채널 배정</div>
          <div class="auto-desc">승인된 제품 중 채널 미배정 제품 일괄 처리.</div>
          <div class="auto-meta">수동 실행</div>
        </div>
        <button class="btn btn-primary btn-sm" onclick="batchAssign()"><i class="fas fa-play"></i> 실행</button>
      </div>
      <div class="auto-card">
        <div class="auto-icon" style="background:#fef2f2;color:#ef4444"><i class="fas fa-calendar-check"></i></div>
        <div class="auto-content">
          <div class="auto-title">만료 계약 일괄 갱신</div>
          <div class="auto-desc">자동 갱신 설정된 만료 계약을 1년 연장.</div>
          <div class="auto-meta">수동 실행</div>
        </div>
        <button class="btn btn-warning btn-sm" onclick="batchRenew()"><i class="fas fa-play"></i> 실행</button>
      </div>
    </div>

    <!-- NOTIFICATIONS -->
    <div class="page" id="page-notifications">
      <div class="card">
        <div class="card-header">
          <span class="card-title"><i class="fas fa-bell"></i> 알림 센터</span>
          <button class="btn btn-secondary btn-sm" onclick="markAllRead()"><i class="fas fa-check-double"></i> 모두 읽음</button>
        </div>
        <div id="notif-list" class="activity-list"></div>
      </div>
    </div>

  </div>
</div>

<div id="toast-wrap"></div>

<!-- Hospital Modal -->
<div class="modal-overlay" id="modal-hospital">
  <div class="modal">
    <div class="modal-header">
      <span class="modal-title" id="mh-title">병원 정보</span>
      <button class="modal-close" onclick="closeModal('modal-hospital')">×</button>
    </div>
    <div class="modal-body" id="mh-body"></div>
    <div class="modal-footer" id="mh-footer"></div>
  </div>
</div>

<!-- Product Modal -->
<div class="modal-overlay" id="modal-product">
  <div class="modal">
    <div class="modal-header">
      <span class="modal-title" id="mp-title">제품 정보</span>
      <button class="modal-close" onclick="closeModal('modal-product')">×</button>
    </div>
    <div class="modal-body" id="mp-body"></div>
    <div class="modal-footer" id="mp-footer"></div>
  </div>
</div>

<!-- Contract Modal -->
<div class="modal-overlay" id="modal-contract">
  <div class="modal">
    <div class="modal-header">
      <span class="modal-title" id="mc-title">계약 정보</span>
      <button class="modal-close" onclick="closeModal('modal-contract')">×</button>
    </div>
    <div class="modal-body" id="mc-body"></div>
    <div class="modal-footer" id="mc-footer"></div>
  </div>
</div>

<!-- Dist Modal -->
<div class="modal-overlay" id="modal-dist">
  <div class="modal" style="max-width:480px">
    <div class="modal-header">
      <span class="modal-title">채널 배정</span>
      <button class="modal-close" onclick="closeModal('modal-dist')">×</button>
    </div>
    <div class="modal-body">
      <div class="form-group"><label class="form-label">제품 선택 <span class="req">*</span></label><select class="form-input" id="da-product"></select></div>
      <div class="form-group" style="margin-top:14px"><label class="form-label">채널 선택 <span class="req">*</span></label><select class="form-input" id="da-channel"></select></div>
      <div class="form-group" style="margin-top:14px"><label class="form-label">판매가 (원, 미입력시 자동)</label><input class="form-input" type="number" id="da-price" placeholder="자동 계산"/></div>
    </div>
    <div class="modal-footer">
      <button class="btn btn-secondary" onclick="closeModal('modal-dist')">취소</button>
      <button class="btn btn-primary" onclick="submitDist()"><i class="fas fa-check"></i> 배정</button>
    </div>
  </div>
</div>

<script>
/* ============================================================
   STATE
============================================================ */
var currentPage = 'dashboard';
var cachedHospitals = [];
var cachedProducts = [];
var cachedChannels = [];
var cachedContracts = [];
var cachedDist = [];

var pageInfo = {
  dashboard:     ['대시보드',   '플랫폼 현황 한눈에 보기'],
  hospitals:     ['병원 관리',  '파트너 병원 입점 신청 및 계약 관리'],
  products:      ['제품 관리',  '병원 화장품 큐레이션 및 승인 관리'],
  contracts:     ['계약 관리',  '파트너 계약서 및 조건 관리'],
  distributions: ['유통 채널', '채널별 제품 배정 및 현황'],
  automation:    ['자동화',     '워크플로우 자동화 설정'],
  notifications: ['알림 센터', '시스템 알림 및 이벤트']
};

/* ============================================================
   NAVIGATION
============================================================ */
function showPage(page) {
  document.querySelectorAll('.page').forEach(function(p){ p.classList.remove('active'); });
  document.querySelectorAll('.nav-item').forEach(function(n){ n.classList.remove('active'); });
  var pageEl = document.getElementById('page-' + page);
  if (pageEl) pageEl.classList.add('active');
  var navEl = document.getElementById('nav-' + page);
  if (navEl) navEl.classList.add('active');
  currentPage = page;
  var info = pageInfo[page] || [page, ''];
  document.getElementById('page-title').textContent = info[0];
  document.getElementById('page-sub').textContent = info[1];
  if (page === 'dashboard')     loadDashboard();
  if (page === 'hospitals')     loadHospitals();
  if (page === 'products')      { loadCats(); loadHospitalCache(); loadProducts(); }
  if (page === 'contracts')     { loadHospitalCache(); loadContracts(); }
  if (page === 'distributions') { loadChannels(); loadDistributions(); }
  if (page === 'notifications') loadNotifs();
}

/* ============================================================
   TOAST
============================================================ */
function toast(msg, type) {
  type = type || 'success';
  var el = document.createElement('div');
  el.className = 't-item t-' + type;
  var icon = type === 'success' ? 'check-circle' : type === 'error' ? 'exclamation-circle' : 'info-circle';
  el.innerHTML = '<i class="fas fa-' + icon + '"></i> ' + msg;
  document.getElementById('toast-wrap').appendChild(el);
  setTimeout(function(){ el.remove(); }, 3500);
}

/* ============================================================
   MODAL
============================================================ */

function cm_h(){ closeModal('modal-hospital'); }
function cm_p(){ closeModal('modal-product'); }
function cm_c(){ closeModal('modal-contract'); }

function openModal(id) { document.getElementById(id).classList.add('open'); }
function closeModal(id) { document.getElementById(id).classList.remove('open'); }

/* ============================================================
   FORMAT
============================================================ */
function fmtPrice(v) { return v ? Number(v).toLocaleString() + '원' : '-'; }
function fmtDate(d) { return d ? String(d).slice(0,10) : '-'; }
function badge(status) {
  var map = {pending:'대기중',reviewing:'검토중',approved:'승인',rejected:'거절',active:'활성',draft:'초안',expired:'만료',terminated:'해지',standard:'Standard',premium:'Premium',vip:'VIP',inactive:'비활성'};
  return '<span class="badge badge-' + status + '">' + (map[status] || status) + '</span>';
}
function esc(s) { return s ? String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;') : ''; }

/* ============================================================
   DB INIT
============================================================ */
function initDB() {
  toast('DB 초기화 중...', 'info');
  axios.get('/api/init').then(function(){
    toast('DB 초기화 완료!');
  }).catch(function(e){ toast('실패: ' + e.message, 'error'); });
}

/* ============================================================
   DASHBOARD
============================================================ */
function loadDashboard() {
  Promise.all([
    axios.get('/api/hospitals?limit=200'),
    axios.get('/api/products?limit=200'),
    axios.get('/api/contracts?limit=200'),
    axios.get('/api/distributions?limit=200')
  ]).then(function(results) {
    var hos = results[0].data.data || [];
    var pro = results[1].data.data || [];
    var con = results[2].data.data || [];
    var dis = results[3].data.data || [];

    cachedHospitals = hos;
    cachedProducts = pro;

    document.getElementById('ds-h').textContent = hos.length;
    document.getElementById('ds-h2').textContent = hos.filter(function(h){ return h.status==='pending'; }).length + '건 대기중';
    document.getElementById('ds-p').textContent = pro.length;
    document.getElementById('ds-p2').textContent = pro.filter(function(p){ return p.status==='approved'; }).length + '건 승인';
    document.getElementById('ds-c').textContent = con.filter(function(c){ return c.status==='active'; }).length;
    document.getElementById('ds-c2').textContent = '총 ' + con.length + '건';
    document.getElementById('ds-d').textContent = dis.filter(function(d){ return d.status==='active'; }).length;
    document.getElementById('ds-d2').textContent = '총 ' + dis.length + '건';

    // Pipeline
    ['pending','reviewing','approved','rejected'].forEach(function(s) {
      var items = hos.filter(function(h){ return h.status===s; });
      document.getElementById('pc-' + s).textContent = items.length;
      var html = items.slice(0,5).map(function(h){
        return '<div class="p-card" onclick="viewHospital(' + h.id + ')">' +
          '<div class="p-card-name">' + esc(h.name) + '</div>' +
          '<div class="p-card-meta">' + esc(h.specialty||'-') + ' · ' + esc(h.city||'-') + '</div></div>';
      }).join('');
      if (items.length > 5) html += '<div style="padding:8px 12px;font-size:12px;color:#94a3b8">+' + (items.length-5) + '건 더보기</div>';
      document.getElementById('pl-' + s).innerHTML = html;
    });

    // Bar chart
    var months = ['9월','10월','11월','12월','1월','2월'];
    var vals = months.map(function(){ return Math.floor(Math.random()*6)+1; });
    var maxV = Math.max.apply(null, vals);
    document.getElementById('month-chart').innerHTML = months.map(function(m,i){
      return '<div style="flex:1;display:flex;flex-direction:column;align-items:center">' +
        '<div class="bar" style="height:' + Math.round((vals[i]/maxV)*140) + 'px" title="' + m + ': ' + vals[i] + '건"></div>' +
        '<div class="bar-label">' + m + '</div></div>';
    }).join('');

    // Activity
    var acts = [];
    hos.slice(-3).forEach(function(h){ acts.push({icon:'hospital',cl:'ai-blue',title:'병원 입점 신청',desc:esc(h.name),time:fmtDate(h.created_at)}); });
    pro.slice(-2).forEach(function(p){ acts.push({icon:'flask',cl:'ai-green',title:'제품 등록 요청',desc:esc(p.name),time:fmtDate(p.created_at)}); });
    acts = acts.slice(0,6);
    document.getElementById('recent-activity').innerHTML = acts.length
      ? acts.map(function(a){
          return '<div class="activity-item"><div class="activity-icon ' + a.cl + '"><i class="fas fa-' + a.icon + '"></i></div>' +
            '<div class="activity-content"><div class="activity-title">' + a.title + '</div>' +
            '<div class="activity-desc">' + a.desc + '</div>' +
            '<div class="activity-time"><i class="fas fa-clock"></i> ' + a.time + '</div></div></div>';
        }).join('')
      : '<div class="empty-state"><i class="fas fa-inbox"></i><p>활동 없음</p></div>';

    // Badges
    var phc = hos.filter(function(h){ return h.status==='pending'; }).length;
    var bh = document.getElementById('badge-h');
    bh.textContent = phc; bh.style.display = phc ? 'inline-block' : 'none';
    var ppc = pro.filter(function(p){ return p.status==='pending'; }).length;
    var bp = document.getElementById('badge-p');
    bp.textContent = ppc; bp.style.display = ppc ? 'inline-block' : 'none';
    if (phc + ppc > 0) document.getElementById('notif-dot').style.display = '';

  }).catch(function(e){ toast('대시보드 로드 실패: ' + e.message, 'error'); });
}

/* ============================================================
   HOSPITALS
============================================================ */
function loadHospitalCache() {
  return axios.get('/api/hospitals?limit=200&status=approved').then(function(r){
    cachedHospitals = r.data.data || [];
  }).catch(function(){});
}

function loadHospitals() {
  var search = (document.getElementById('h-search')||{}).value || '';
  var status = (document.getElementById('h-status')||{}).value || '';
  var tier   = (document.getElementById('h-tier')||{}).value   || '';
  var q = 'limit=200';
  if (search) q += '&search=' + encodeURIComponent(search);
  if (status) q += '&status=' + status;
  if (tier)   q += '&tier='   + tier;
  document.getElementById('h-tbody').innerHTML = '<tr><td colspan="8"><div class="empty-state"><i class="fas fa-spinner fa-spin"></i><p>로딩중...</p></div></td></tr>';
  axios.get('/api/hospitals?' + q).then(function(r) {
    var list = r.data.data || [];
    cachedHospitals = list;
    var tb = document.getElementById('h-tbody');
    if (!list.length) { tb.innerHTML = '<tr><td colspan="8"><div class="empty-state"><i class="fas fa-hospital"></i><p>병원 없음</p></div></td></tr>'; return; }
    tb.innerHTML = list.map(function(h) {
      var btns = '';
      if (h.status === 'pending' || h.status === 'reviewing') {
        btns += '<button class="btn btn-success btn-sm" data-id="' + h.id + '" data-name="' + esc(h.name) + '" onclick="approveH(this)"><i class="fas fa-check"></i> 승인</button>';
        btns += '<button class="btn btn-danger btn-sm" data-id="' + h.id + '" data-name="' + esc(h.name) + '" onclick="rejectH(this)"><i class="fas fa-times"></i> 거절</button>';
      }
      btns += '<button class="btn btn-ghost btn-sm" data-id="' + h.id + '" onclick="viewHospital(this.dataset.id)"><i class="fas fa-eye"></i></button>';
      return '<tr><td><div class="td-name">' + esc(h.name) + '</div><div class="td-sub">' + esc(h.registration_number) + '</div></td>' +
        '<td>' + esc(h.director_name||'-') + '</td>' +
        '<td>' + esc(h.specialty||'-') + '</td>' +
        '<td>' + esc(h.city||'-') + '</td>' +
        '<td>' + badge(h.tier||'standard') + '</td>' +
        '<td>' + badge(h.status) + '</td>' +
        '<td>' + fmtDate(h.created_at) + '</td>' +
        '<td><div class="action-btns">' + btns + '</div></td></tr>';
    }).join('');
    document.getElementById('h-footer').textContent = '총 ' + list.length + '개 병원';
  }).catch(function(e){ toast('병원 로드 실패', 'error'); });
}

function viewHospital(id) {
  var h = cachedHospitals.find(function(x){ return x.id == id; });
  if (!h) { toast('데이터를 찾을 수 없습니다', 'error'); return; }
  document.getElementById('mh-title').textContent = h.name;
  document.getElementById('mh-body').innerHTML =
    '<div class="info-grid">' +
    '<div class="info-item"><div class="info-label">병원명</div><div class="info-value">' + esc(h.name) + '</div></div>' +
    '<div class="info-item"><div class="info-label">원장명</div><div class="info-value">' + esc(h.director_name||'-') + '</div></div>' +
    '<div class="info-item"><div class="info-label">사업자번호</div><div class="info-value">' + esc(h.registration_number) + '</div></div>' +
    '<div class="info-item"><div class="info-label">전문과</div><div class="info-value">' + esc(h.specialty||'-') + '</div></div>' +
    '<div class="info-item"><div class="info-label">전화</div><div class="info-value">' + esc(h.phone||'-') + '</div></div>' +
    '<div class="info-item"><div class="info-label">이메일</div><div class="info-value">' + esc(h.email||'-') + '</div></div>' +
    '<div class="info-item full"><div class="info-label">주소</div><div class="info-value">' + esc(h.address||'-') + '</div></div>' +
    '<div class="info-item"><div class="info-label">상태</div><div class="info-value">' + badge(h.status) + '</div></div>' +
    '<div class="info-item"><div class="info-label">등급</div><div class="info-value">' + badge(h.tier||'standard') + '</div></div>' +
    '<div class="info-item"><div class="info-label">신청일</div><div class="info-value">' + fmtDate(h.created_at) + '</div></div>' +
    (h.notes ? '<div class="info-item full"><div class="info-label">메모</div><div class="info-value">' + esc(h.notes) + '</div></div>' : '') +
    '</div>';
  var footer = '<button class="btn btn-secondary" onclick="cm_h()">닫기</button>';
  if (h.status === 'pending' || h.status === 'reviewing') {
    var hid = h.id, hname = esc(h.name);
    footer += '<button class="btn btn-danger" data-id="' + hid + '" data-name="' + hname + '" onclick="rejectH(this);cm_h()"><i class="fas fa-times"></i> 거절</button>';
    footer += '<button class="btn btn-success" data-id="' + hid + '" data-name="' + hname + '" onclick="approveH(this);cm_h()"><i class="fas fa-check"></i> 승인</button>';
  }
  document.getElementById('mh-footer').innerHTML = footer;
  openModal('modal-hospital');
}

function approveH(btn) {
  var id = btn.dataset.id, name = btn.dataset.name;
  if (!confirm(name + ' 병원을 승인하시겠습니까?')) return;
  axios.patch('/api/hospitals/' + id + '/status', {status:'approved'}).then(function(){
    toast(name + ' 승인 완료!');
    loadHospitals(); loadDashboard();
  }).catch(function(){ toast('승인 실패', 'error'); });
}

function rejectH(btn) {
  var id = btn.dataset.id, name = btn.dataset.name;
  if (!confirm(name + ' 병원을 거절하시겠습니까?')) return;
  axios.patch('/api/hospitals/' + id + '/status', {status:'rejected'}).then(function(){
    toast(name + ' 거절 처리됨', 'info');
    loadHospitals(); loadDashboard();
  }).catch(function(){ toast('처리 실패', 'error'); });
}

function openAddHospital() {
  document.getElementById('mh-title').textContent = '신규 병원 추가';
  document.getElementById('mh-body').innerHTML =
    '<div class="form-grid">' +
    '<div class="form-group full"><label class="form-label">병원명 <span class="req">*</span></label><input class="form-input" id="hn-name" placeholder="예) 강남 뷰티클리닉"/></div>' +
    '<div class="form-group"><label class="form-label">사업자번호 <span class="req">*</span></label><input class="form-input" id="hn-reg" placeholder="000-00-00000"/></div>' +
    '<div class="form-group"><label class="form-label">원장명 <span class="req">*</span></label><input class="form-input" id="hn-dir" placeholder="홍길동"/></div>' +
    '<div class="form-group"><label class="form-label">전문과 <span class="req">*</span></label><input class="form-input" id="hn-spec" placeholder="피부과"/></div>' +
    '<div class="form-group"><label class="form-label">전화번호 <span class="req">*</span></label><input class="form-input" id="hn-phone" placeholder="02-0000-0000"/></div>' +
    '<div class="form-group"><label class="form-label">이메일 <span class="req">*</span></label><input class="form-input" id="hn-email" type="email" placeholder="doctor@clinic.com"/></div>' +
    '<div class="form-group"><label class="form-label">지역(시/도) <span class="req">*</span></label><input class="form-input" id="hn-city" placeholder="서울"/></div>' +
    '<div class="form-group"><label class="form-label">상세주소 <span class="req">*</span></label><input class="form-input" id="hn-addr" placeholder="강남구 테헤란로 123"/></div>' +
    '<div class="form-group"><label class="form-label">등급</label><select class="form-input" id="hn-tier"><option value="standard">Standard</option><option value="premium">Premium</option><option value="vip">VIP</option></select></div>' +
    '<div class="form-group"><label class="form-label">상태</label><select class="form-input" id="hn-status"><option value="pending">대기중</option><option value="reviewing">검토중</option><option value="approved">승인</option></select></div>' +
    '</div>';
  document.getElementById('mh-footer').innerHTML =
    '<button class="btn btn-secondary" onclick="cm_h()">취소</button>' +
    '<button class="btn btn-primary" onclick="submitHospital()"><i class="fas fa-save"></i> 저장</button>';
  openModal('modal-hospital');
}

function submitHospital() {
  var name  = (document.getElementById('hn-name')||{}).value||'';
  var reg   = (document.getElementById('hn-reg')||{}).value||'';
  var dir   = (document.getElementById('hn-dir')||{}).value||'';
  var spec  = (document.getElementById('hn-spec')||{}).value||'';
  var phone = (document.getElementById('hn-phone')||{}).value||'';
  var email = (document.getElementById('hn-email')||{}).value||'';
  var city  = (document.getElementById('hn-city')||{}).value||'';
  var addr  = (document.getElementById('hn-addr')||{}).value||'';
  if (!name||!reg||!dir||!spec||!phone||!email||!city||!addr) { toast('모든 필수 항목을 입력해주세요', 'error'); return; }
  axios.post('/api/hospitals', {
    name:name, registration_number:reg, director_name:dir, specialty:spec,
    phone:phone, email:email, city:city, address:addr,
    tier: document.getElementById('hn-tier').value,
    status: document.getElementById('hn-status').value
  }).then(function(){
    toast('병원이 추가되었습니다!');
    closeModal('modal-hospital');
    loadHospitals();
  }).catch(function(e){ toast((e.response&&e.response.data&&e.response.data.error)||'저장 실패', 'error'); });
}

/* ============================================================
   PRODUCTS
============================================================ */
function loadCats() {
  axios.get('/api/products/categories').then(function(r){
    var cats = r.data.data || [];
    var sel = document.getElementById('p-cat');
    if (sel) sel.innerHTML = '<option value="">전체 카테고리</option>' + cats.map(function(c){ return '<option value="' + c.id + '">' + esc(c.name) + '</option>'; }).join('');
  }).catch(function(){});
}

function loadProducts() {
  var search = (document.getElementById('p-search')||{}).value || '';
  var status = (document.getElementById('p-status')||{}).value || '';
  var cat    = (document.getElementById('p-cat')||{}).value    || '';
  var q = 'limit=200';
  if (search) q += '&search=' + encodeURIComponent(search);
  if (status) q += '&status=' + status;
  if (cat)    q += '&category_id=' + cat;
  document.getElementById('p-tbody').innerHTML = '<tr><td colspan="8"><div class="empty-state"><i class="fas fa-spinner fa-spin"></i><p>로딩중...</p></div></td></tr>';
  axios.get('/api/products?' + q).then(function(r) {
    var list = r.data.data || [];
    cachedProducts = list;
    var tb = document.getElementById('p-tbody');
    if (!list.length) { tb.innerHTML = '<tr><td colspan="8"><div class="empty-state"><i class="fas fa-flask"></i><p>제품 없음</p></div></td></tr>'; return; }
    tb.innerHTML = list.map(function(p) {
      var btns = '';
      if (p.status === 'pending' || p.status === 'reviewing') {
        btns += '<button class="btn btn-success btn-sm" data-id="' + p.id + '" data-name="' + esc(p.name) + '" onclick="approveP(this)"><i class="fas fa-check"></i> 승인</button>';
        btns += '<button class="btn btn-danger btn-sm" data-id="' + p.id + '" onclick="rejectP(this)"><i class="fas fa-times"></i></button>';
      }
      btns += '<button class="btn btn-ghost btn-sm" data-id="' + p.id + '" onclick="viewProduct(this.dataset.id)"><i class="fas fa-eye"></i></button>';
      var chkDuty   = p.is_duty_free_eligible ? '<span style="color:#10b981"><i class="fas fa-check"></i></span>' : '<span style="color:#cbd5e1"><i class="fas fa-times"></i></span>';
      var chkOnline = p.is_online_eligible     ? '<span style="color:#10b981"><i class="fas fa-check"></i></span>' : '<span style="color:#cbd5e1"><i class="fas fa-times"></i></span>';
      return '<tr><td><div class="td-name">' + esc(p.name) + '</div><div class="td-sub">' + esc(p.brand||'-') + ' · SKU: ' + esc(p.sku||'-') + '</div></td>' +
        '<td>' + esc(p.hospital_name||'-') + '</td>' +
        '<td>' + esc(p.category_name||'-') + '</td>' +
        '<td class="td-name">' + fmtPrice(p.price_hospital) + '</td>' +
        '<td>' + chkDuty + '</td>' +
        '<td>' + chkOnline + '</td>' +
        '<td>' + badge(p.status) + '</td>' +
        '<td><div class="action-btns">' + btns + '</div></td></tr>';
    }).join('');
    document.getElementById('p-footer').textContent = '총 ' + list.length + '개 / 승인 ' + list.filter(function(p){ return p.status==='approved'; }).length + '건';
  }).catch(function(){ toast('제품 로드 실패', 'error'); });
}

function viewProduct(id) {
  var p = cachedProducts.find(function(x){ return x.id == id; });
  if (!p) { toast('데이터를 찾을 수 없습니다', 'error'); return; }
  document.getElementById('mp-title').textContent = p.name;
  document.getElementById('mp-body').innerHTML =
    '<div class="info-grid">' +
    '<div class="info-item"><div class="info-label">제품명</div><div class="info-value">' + esc(p.name) + '</div></div>' +
    '<div class="info-item"><div class="info-label">브랜드</div><div class="info-value">' + esc(p.brand||'-') + '</div></div>' +
    '<div class="info-item"><div class="info-label">SKU</div><div class="info-value">' + esc(p.sku||'-') + '</div></div>' +
    '<div class="info-item"><div class="info-label">카테고리</div><div class="info-value">' + esc(p.category_name||'-') + '</div></div>' +
    '<div class="info-item"><div class="info-label">공급가</div><div class="info-value">' + fmtPrice(p.price_hospital) + '</div></div>' +
    '<div class="info-item"><div class="info-label">소비자가</div><div class="info-value">' + fmtPrice(p.price_retail) + '</div></div>' +
    '<div class="info-item"><div class="info-label">재고</div><div class="info-value">' + (p.stock_quantity||0) + '개</div></div>' +
    '<div class="info-item"><div class="info-label">상태</div><div class="info-value">' + badge(p.status) + '</div></div>' +
    '<div class="info-item full"><div class="info-label">설명</div><div class="info-value">' + esc(p.description||'-') + '</div></div>' +
    '</div>';
  var footer = '<button class="btn btn-secondary" onclick="cm_p()">닫기</button>';
  if (p.status === 'pending' || p.status === 'reviewing') {
    footer += '<button class="btn btn-danger" data-id="' + p.id + '" onclick="rejectP(this);cm_p()"><i class="fas fa-times"></i> 거절</button>';
    footer += '<button class="btn btn-success" data-id="' + p.id + '" data-name="' + esc(p.name) + '" onclick="approveP(this);cm_p()"><i class="fas fa-check"></i> 승인</button>';
  }
  document.getElementById('mp-footer').innerHTML = footer;
  openModal('modal-product');
}

function approveP(btn) {
  var id = btn.dataset.id, name = btn.dataset.name || '이 제품';
  if (!confirm(name + ' 제품을 승인하시겠습니까?')) return;
  axios.patch('/api/products/' + id + '/status', {status:'approved'}).then(function(){
    toast(name + ' 승인 완료! 채널 자동 배정 시작.');
    loadProducts();
  }).catch(function(){ toast('승인 실패', 'error'); });
}

function rejectP(btn) {
  var id = btn.dataset.id;
  if (!confirm('이 제품을 거절하시겠습니까?')) return;
  axios.patch('/api/products/' + id + '/status', {status:'rejected'}).then(function(){
    toast('거절 처리됨', 'info');
    loadProducts();
  }).catch(function(){ toast('처리 실패', 'error'); });
}

function openAddProduct() {
  var hosOpts = cachedHospitals.map(function(h){ return '<option value="' + h.id + '">' + esc(h.name) + '</option>'; }).join('');
  document.getElementById('mp-title').textContent = '신규 제품 추가';
  document.getElementById('mp-body').innerHTML =
    '<div class="form-grid">' +
    '<div class="form-group full"><label class="form-label">제품명 <span class="req">*</span></label><input class="form-input" id="pn-name" placeholder="예) 히알루론산 세럼"/></div>' +
    '<div class="form-group"><label class="form-label">브랜드</label><input class="form-input" id="pn-brand" placeholder="브랜드명"/></div>' +
    '<div class="form-group"><label class="form-label">SKU</label><input class="form-input" id="pn-sku" placeholder="SKU-001"/></div>' +
    '<div class="form-group"><label class="form-label">병원 <span class="req">*</span></label><select class="form-input" id="pn-hospital"><option value="">선택</option>' + hosOpts + '</select></div>' +
    '<div class="form-group"><label class="form-label">공급가 (원)</label><input class="form-input" type="number" id="pn-price" placeholder="50000"/></div>' +
    '<div class="form-group"><label class="form-label">소비자가 (원)</label><input class="form-input" type="number" id="pn-retail" placeholder="80000"/></div>' +
    '<div class="form-group"><label class="form-label">면세 가능</label><select class="form-input" id="pn-duty"><option value="1">가능</option><option value="0">불가</option></select></div>' +
    '<div class="form-group"><label class="form-label">온라인 가능</label><select class="form-input" id="pn-online"><option value="1">가능</option><option value="0">불가</option></select></div>' +
    '<div class="form-group full"><label class="form-label">설명</label><textarea class="form-input" id="pn-desc" placeholder="제품 설명..."></textarea></div>' +
    '</div>';
  document.getElementById('mp-footer').innerHTML =
    '<button class="btn btn-secondary" onclick="cm_p()">취소</button>' +
    '<button class="btn btn-primary" onclick="submitProduct()"><i class="fas fa-save"></i> 저장</button>';
  openModal('modal-product');
}

function submitProduct() {
  var name = (document.getElementById('pn-name')||{}).value||'';
  var hid  = (document.getElementById('pn-hospital')||{}).value||'';
  if (!name||!hid) { toast('제품명과 병원은 필수입니다', 'error'); return; }
  axios.post('/api/products', {
    name:name, hospital_id:hid,
    brand:  document.getElementById('pn-brand').value||null,
    sku:    document.getElementById('pn-sku').value||null,
    price_hospital: Number(document.getElementById('pn-price').value)||null,
    price_retail:   Number(document.getElementById('pn-retail').value)||null,
    description:    document.getElementById('pn-desc').value||null,
    is_duty_free_eligible:  Number(document.getElementById('pn-duty').value),
    is_online_eligible:     Number(document.getElementById('pn-online').value)
  }).then(function(){
    toast('제품이 추가되었습니다!');
    closeModal('modal-product');
    loadProducts();
  }).catch(function(e){ toast((e.response&&e.response.data&&e.response.data.error)||'저장 실패', 'error'); });
}

/* ============================================================
   CONTRACTS
============================================================ */
function loadContracts() {
  var search = (document.getElementById('c-search')||{}).value || '';
  var status = (document.getElementById('c-status')||{}).value || '';
  var q = 'limit=200';
  if (search) q += '&search=' + encodeURIComponent(search);
  if (status) q += '&status=' + status;
  document.getElementById('c-tbody').innerHTML = '<tr><td colspan="8"><div class="empty-state"><i class="fas fa-spinner fa-spin"></i><p>로딩중...</p></div></td></tr>';
  axios.get('/api/contracts?' + q).then(function(r) {
    var list = r.data.data || [];
    cachedContracts = list;
    var tb = document.getElementById('c-tbody');
    if (!list.length) { tb.innerHTML = '<tr><td colspan="8"><div class="empty-state"><i class="fas fa-file-contract"></i><p>계약 없음</p></div></td></tr>'; return; }
    tb.innerHTML = list.map(function(c) {
      var btns = '';
      if (c.status === 'draft')   btns += '<button class="btn btn-success btn-sm" data-id="' + c.id + '" onclick="activateC(this)"><i class="fas fa-play"></i> 활성화</button>';
      if (c.status === 'active')  btns += '<button class="btn btn-danger btn-sm" data-id="' + c.id + '" onclick="terminateC(this)"><i class="fas fa-stop"></i> 해지</button>';
      btns += '<button class="btn btn-ghost btn-sm" data-id="' + c.id + '" onclick="viewContract(this.dataset.id)"><i class="fas fa-eye"></i></button>';
      var rate = c.commission_rate ? (c.commission_rate * 100).toFixed(0) + '%' : '-';
      return '<tr><td class="td-name">' + esc(c.contract_number||'-') + '</td>' +
        '<td>' + esc(c.hospital_name||'-') + '</td>' +
        '<td>' + esc(c.contract_type||'-') + '</td>' +
        '<td>' + rate + '</td>' +
        '<td>' + fmtDate(c.start_date) + '</td>' +
        '<td>' + fmtDate(c.end_date) + '</td>' +
        '<td>' + badge(c.status) + '</td>' +
        '<td><div class="action-btns">' + btns + '</div></td></tr>';
    }).join('');
    document.getElementById('c-footer').textContent = '총 ' + list.length + '건 / 활성 ' + list.filter(function(c){ return c.status==='active'; }).length + '건';
  }).catch(function(){ toast('계약 로드 실패', 'error'); });
}

function viewContract(id) {
  var c = cachedContracts.find(function(x){ return x.id == id; });
  if (!c) return;
  document.getElementById('mc-title').textContent = c.contract_number || '계약 상세';
  document.getElementById('mc-body').innerHTML =
    '<div class="info-grid">' +
    '<div class="info-item"><div class="info-label">계약번호</div><div class="info-value">' + esc(c.contract_number) + '</div></div>' +
    '<div class="info-item"><div class="info-label">병원</div><div class="info-value">' + esc(c.hospital_name||'-') + '</div></div>' +
    '<div class="info-item"><div class="info-label">계약유형</div><div class="info-value">' + esc(c.contract_type||'-') + '</div></div>' +
    '<div class="info-item"><div class="info-label">수수료율</div><div class="info-value">' + (c.commission_rate?(c.commission_rate*100).toFixed(0)+'%':'-') + '</div></div>' +
    '<div class="info-item"><div class="info-label">시작일</div><div class="info-value">' + fmtDate(c.start_date) + '</div></div>' +
    '<div class="info-item"><div class="info-label">만료일</div><div class="info-value">' + fmtDate(c.end_date) + '</div></div>' +
    '<div class="info-item"><div class="info-label">결제조건</div><div class="info-value">' + esc(c.payment_terms||'-') + '</div></div>' +
    '<div class="info-item"><div class="info-label">자동갱신</div><div class="info-value">' + (c.auto_renewal?'예':'아니오') + '</div></div>' +
    '<div class="info-item"><div class="info-label">상태</div><div class="info-value">' + badge(c.status) + '</div></div>' +
    '</div>';
  document.getElementById('mc-footer').innerHTML = '<button class="btn btn-secondary" onclick="cm_c()">닫기</button>';
  openModal('modal-contract');
}

function openAddContract() {
  var hosOpts = cachedHospitals.map(function(h){ return '<option value="' + h.id + '">' + esc(h.name) + '</option>'; }).join('');
  document.getElementById('mc-title').textContent = '신규 계약 생성';
  document.getElementById('mc-body').innerHTML =
    '<div class="form-grid">' +
    '<div class="form-group"><label class="form-label">병원 <span class="req">*</span></label><select class="form-input" id="cn-h"><option value="">선택</option>' + hosOpts + '</select></div>' +
    '<div class="form-group"><label class="form-label">계약유형</label><select class="form-input" id="cn-type"><option value="standard">Standard</option><option value="premium">Premium</option><option value="exclusive">Exclusive</option></select></div>' +
    '<div class="form-group"><label class="form-label">수수료율 (%)</label><input class="form-input" type="number" id="cn-rate" value="15" min="0" max="50"/></div>' +
    '<div class="form-group"><label class="form-label">결제조건</label><select class="form-input" id="cn-pay"><option value="net30">Net30</option><option value="net60">Net60</option><option value="prepaid">선불</option></select></div>' +
    '<div class="form-group"><label class="form-label">시작일</label><input class="form-input" type="date" id="cn-start"/></div>' +
    '<div class="form-group"><label class="form-label">만료일</label><input class="form-input" type="date" id="cn-end"/></div>' +
    '<div class="form-group"><label class="form-label">자동갱신</label><select class="form-input" id="cn-auto"><option value="1">예</option><option value="0">아니오</option></select></div>' +
    '</div>';
  document.getElementById('mc-footer').innerHTML =
    '<button class="btn btn-secondary" onclick="cm_c()">취소</button>' +
    '<button class="btn btn-primary" onclick="submitContract()"><i class="fas fa-save"></i> 생성</button>';
  openModal('modal-contract');
}

function submitContract() {
  var hid = (document.getElementById('cn-h')||{}).value||'';
  if (!hid) { toast('병원을 선택해주세요', 'error'); return; }
  axios.post('/api/contracts', {
    hospital_id:    hid,
    contract_type:  document.getElementById('cn-type').value,
    commission_rate: Number(document.getElementById('cn-rate').value)/100,
    payment_terms:  document.getElementById('cn-pay').value,
    start_date:     document.getElementById('cn-start').value||null,
    end_date:       document.getElementById('cn-end').value||null,
    auto_renewal:   Number(document.getElementById('cn-auto').value)
  }).then(function(){
    toast('계약이 생성되었습니다!');
    closeModal('modal-contract');
    loadContracts();
  }).catch(function(e){ toast((e.response&&e.response.data&&e.response.data.error)||'생성 실패', 'error'); });
}

function activateC(btn) {
  if (!confirm('이 계약을 활성화하시겠습니까?')) return;
  axios.patch('/api/contracts/' + btn.dataset.id + '/status', {status:'active'}).then(function(){
    toast('계약 활성화 완료!'); loadContracts();
  }).catch(function(){ toast('실패', 'error'); });
}

function terminateC(btn) {
  if (!confirm('이 계약을 해지하시겠습니까?')) return;
  axios.patch('/api/contracts/' + btn.dataset.id + '/status', {status:'terminated'}).then(function(){
    toast('계약 해지 처리됨', 'info'); loadContracts();
  }).catch(function(){ toast('실패', 'error'); });
}

/* ============================================================
   DISTRIBUTIONS
============================================================ */
function loadChannels() {
  axios.get('/api/distributions/channels').then(function(r){
    cachedChannels = r.data.data || [];
    var sel1 = document.getElementById('d-ch');
    if (sel1) sel1.innerHTML = '<option value="">전체 채널</option>' + cachedChannels.map(function(ch){ return '<option value="' + ch.id + '">' + esc(ch.name) + '</option>'; }).join('');
    var sel2 = document.getElementById('da-channel');
    if (sel2) sel2.innerHTML = cachedChannels.map(function(ch){ return '<option value="' + ch.id + '">' + esc(ch.name) + '</option>'; }).join('');
  }).catch(function(){});
}

function loadDistributions() {
  var chId   = (document.getElementById('d-ch')||{}).value     || '';
  var status = (document.getElementById('d-status')||{}).value || '';
  var q = 'limit=200';
  if (chId)   q += '&channel_id=' + chId;
  if (status) q += '&status=' + status;
  document.getElementById('d-tbody').innerHTML = '<tr><td colspan="8"><div class="empty-state"><i class="fas fa-spinner fa-spin"></i><p>로딩중...</p></div></td></tr>';
  axios.get('/api/distributions?' + q).then(function(r) {
    var list = r.data.data || [];
    cachedDist = list;
    var tb = document.getElementById('d-tbody');
    if (!list.length) { tb.innerHTML = '<tr><td colspan="8"><div class="empty-state"><i class="fas fa-store"></i><p>유통 배정 없음</p></div></td></tr>'; return; }
    tb.innerHTML = list.map(function(d) {
      var btns = '';
      if (d.status === 'pending') btns += '<button class="btn btn-success btn-sm" data-id="' + d.id + '" onclick="activateDist(this)"><i class="fas fa-check"></i> 활성화</button>';
      if (d.status === 'active')  btns += '<button class="btn btn-danger btn-sm" data-id="' + d.id + '" onclick="deactivateDist(this)"><i class="fas fa-times"></i> 비활성</button>';
      var autoTag = d.auto_assigned
        ? '<span style="color:#10b981;font-size:12px"><i class="fas fa-robot"></i> 자동</span>'
        : '<span style="color:#94a3b8;font-size:12px">수동</span>';
      return '<tr><td class="td-name">' + esc(d.product_name||'-') + '</td>' +
        '<td>' + esc(d.channel_name||'-') + '</td>' +
        '<td><span style="font-size:12px;background:#f1f5f9;padding:2px 8px;border-radius:6px">' + esc(d.channel_type||'-') + '</span></td>' +
        '<td>' + fmtPrice(d.listing_price) + '</td>' +
        '<td>' + autoTag + '</td>' +
        '<td>' + fmtDate(d.created_at) + '</td>' +
        '<td>' + badge(d.status) + '</td>' +
        '<td><div class="action-btns">' + btns + '</div></td></tr>';
    }).join('');
    document.getElementById('d-footer').textContent = '총 ' + list.length + '건 / 활성 ' + list.filter(function(d){ return d.status==='active'; }).length + '건';
  }).catch(function(){ toast('유통 로드 실패', 'error'); });
}

function openAddDist() {
  if (!cachedProducts.length) {
    axios.get('/api/products?limit=200&status=approved').then(function(r){
      cachedProducts = r.data.data || [];
      document.getElementById('da-product').innerHTML = cachedProducts.map(function(p){ return '<option value="' + p.id + '">' + esc(p.name) + '</option>'; }).join('');
    });
  } else {
    document.getElementById('da-product').innerHTML = cachedProducts.map(function(p){ return '<option value="' + p.id + '">' + esc(p.name) + '</option>'; }).join('');
  }
  if (cachedChannels.length) {
    document.getElementById('da-channel').innerHTML = cachedChannels.map(function(ch){ return '<option value="' + ch.id + '">' + esc(ch.name) + '</option>'; }).join('');
  }
  document.getElementById('da-price').value = '';
  openModal('modal-dist');
}

function submitDist() {
  var pid = (document.getElementById('da-product')||{}).value||'';
  var cid = (document.getElementById('da-channel')||{}).value||'';
  if (!pid||!cid) { toast('제품과 채널을 선택해주세요', 'error'); return; }
  axios.post('/api/distributions', {
    product_id:pid, channel_id:cid,
    listing_price: Number(document.getElementById('da-price').value)||null
  }).then(function(){
    toast('채널 배정 완료!');
    closeModal('modal-dist');
    loadDistributions();
  }).catch(function(e){ toast((e.response&&e.response.data&&e.response.data.error)||'배정 실패', 'error'); });
}

function activateDist(btn) {
  axios.patch('/api/distributions/' + btn.dataset.id, {status:'active'}).then(function(){
    toast('활성화 완료!'); loadDistributions();
  }).catch(function(){ toast('실패', 'error'); });
}

function deactivateDist(btn) {
  if (!confirm('이 배정을 비활성화하시겠습니까?')) return;
  axios.patch('/api/distributions/' + btn.dataset.id, {status:'inactive'}).then(function(){
    toast('비활성화됨', 'info'); loadDistributions();
  }).catch(function(){ toast('실패', 'error'); });
}

/* ============================================================
   AUTOMATION
============================================================ */
function batchAssign() {
  toast('일괄 채널 배정 시작...', 'info');
  axios.post('/api/distributions/auto-assign').then(function(r){
    toast('일괄 배정 완료! ' + (r.data.assigned||0) + '건 처리됨');
  }).catch(function(e){ toast((e.response&&e.response.data&&e.response.data.error)||'실패', 'error'); });
}

function batchRenew() {
  toast('만료 계약 갱신 시작...', 'info');
  axios.post('/api/contracts/renew-expired').then(function(r){
    toast('갱신 완료! ' + (r.data.renewed||0) + '건 처리됨');
  }).catch(function(e){ toast((e.response&&e.response.data&&e.response.data.error)||'실패', 'error'); });
}

/* ============================================================
   NOTIFICATIONS
============================================================ */
function loadNotifs() {
  Promise.all([
    axios.get('/api/hospitals?limit=5&status=pending'),
    axios.get('/api/products?limit=5&status=pending')
  ]).then(function(results) {
    var hl = results[0].data.data || [];
    var pl = results[1].data.data || [];
    var items = [];
    hl.forEach(function(h){ items.push({icon:'hospital',cl:'ai-blue',title:'병원 입점 신청 대기',desc:esc(h.name)+' - 검토 필요',time:fmtDate(h.created_at)}); });
    pl.forEach(function(p){ items.push({icon:'flask',cl:'ai-orange',title:'제품 등록 검토 요청',desc:esc(p.name)+' - 승인/거절 필요',time:fmtDate(p.created_at)}); });
    var el = document.getElementById('notif-list');
    if (!items.length) {
      el.innerHTML = '<div class="empty-state"><i class="fas fa-bell-slash"></i><p>처리할 알림 없음</p></div>';
      document.getElementById('notif-dot').style.display = 'none';
      return;
    }
    el.innerHTML = items.map(function(n){
      return '<div class="activity-item"><div class="activity-icon ' + n.cl + '"><i class="fas fa-' + n.icon + '"></i></div>' +
        '<div class="activity-content"><div class="activity-title">' + n.title + '</div>' +
        '<div class="activity-desc">' + n.desc + '</div>' +
        '<div class="activity-time"><i class="fas fa-clock"></i> ' + n.time + '</div></div></div>';
    }).join('');
    document.getElementById('notif-dot').style.display = '';
  }).catch(function(){});
}

function markAllRead() {
  document.getElementById('notif-list').innerHTML = '<div class="empty-state"><i class="fas fa-check-circle" style="color:#10b981"></i><p>모든 알림을 읽었습니다</p></div>';
  document.getElementById('notif-dot').style.display = 'none';
  toast('모든 알림을 읽음 처리했습니다');
}

/* ============================================================
   INIT
============================================================ */
window.addEventListener('load', function() {
  loadDashboard();
  loadNotifs();
});
</script>
</body>
</html>`;
}
