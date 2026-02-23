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

    /* Sidebar */
    .sidebar{width:240px;min-width:240px;background:#0f172a;display:flex;flex-direction:column;position:fixed;top:0;left:0;height:100vh;z-index:50;overflow-y:auto}
    .sidebar-logo{padding:24px 20px 16px;border-bottom:1px solid rgba(255,255,255,0.08)}
    .sidebar-logo .logo-text{font-size:18px;font-weight:800;background:linear-gradient(135deg,#38bdf8,#818cf8);-webkit-background-clip:text;-webkit-text-fill-color:transparent}
    .sidebar-logo .logo-sub{font-size:11px;color:rgba(255,255,255,0.4);margin-top:3px}
    .sidebar-logo .logo-badge{display:inline-block;background:rgba(239,68,68,0.2);color:#fca5a5;font-size:10px;font-weight:600;padding:2px 8px;border-radius:10px;margin-top:4px;border:1px solid rgba(239,68,68,0.3)}
    .sidebar-menu{padding:16px 0;flex:1}
    .menu-section{padding:8px 16px 4px;font-size:10px;font-weight:700;color:rgba(255,255,255,0.3);letter-spacing:0.1em;text-transform:uppercase}
    .nav-item{display:flex;align-items:center;gap:10px;padding:10px 20px;color:rgba(255,255,255,0.6);cursor:pointer;transition:all 0.2s;font-size:14px;font-weight:500;border-left:3px solid transparent;text-decoration:none}
    .nav-item:hover{background:rgba(255,255,255,0.06);color:white}
    .nav-item.active{background:rgba(56,189,248,0.12);color:#38bdf8;border-left-color:#38bdf8}
    .nav-item i{width:18px;text-align:center;font-size:15px}
    .nav-badge{margin-left:auto;background:#ef4444;color:white;font-size:10px;font-weight:700;padding:1px 6px;border-radius:10px}
    .sidebar-footer{padding:16px 20px;border-top:1px solid rgba(255,255,255,0.08)}
    .sidebar-footer a{font-size:13px;color:rgba(255,255,255,0.4);text-decoration:none;display:flex;align-items:center;gap:8px;transition:color 0.2s}
    .sidebar-footer a:hover{color:#38bdf8}

    /* Main */
    .main{margin-left:240px;flex:1;display:flex;flex-direction:column;min-height:100vh}
    .topbar{background:white;padding:0 32px;height:64px;display:flex;align-items:center;justify-content:space-between;border-bottom:1px solid #e2e8f0;position:sticky;top:0;z-index:40}
    .topbar-title h1{font-size:20px;font-weight:700;color:#0f172a}
    .topbar-title p{font-size:13px;color:#64748b;margin-top:2px}
    .topbar-right{display:flex;align-items:center;gap:16px}
    .topbar-btn{width:36px;height:36px;border-radius:10px;background:#f1f5f9;border:none;cursor:pointer;display:flex;align-items:center;justify-content:center;color:#64748b;transition:all 0.2s;position:relative}
    .topbar-btn:hover{background:#e2e8f0;color:#0f172a}
    .notif-dot{position:absolute;top:6px;right:6px;width:8px;height:8px;background:#ef4444;border-radius:50%;border:2px solid white}
    .admin-avatar{width:36px;height:36px;border-radius:10px;background:linear-gradient(135deg,#0ea5e9,#6366f1);display:flex;align-items:center;justify-content:center;color:white;font-size:13px;font-weight:700}
    .content{padding:28px 32px;flex:1}

    /* Pages */
    .page{display:none}
    .page.active{display:block}

    /* Stats grid */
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
    .stat-change{font-size:12px;margin-top:8px;font-weight:600}
    .stat-change.up{color:#10b981}
    .stat-change.down{color:#ef4444}

    /* Cards */
    .card{background:white;border-radius:16px;border:1px solid #e8edf4;overflow:hidden;margin-bottom:24px}
    .card-header{padding:18px 24px;border-bottom:1px solid #f1f5f9;display:flex;align-items:center;justify-content:space-between}
    .card-title{font-size:15px;font-weight:700;color:#0f172a;display:flex;align-items:center;gap:8px}
    .card-title i{color:#64748b}
    .card-body{padding:0}
    .card-footer{padding:14px 24px;border-top:1px solid #f1f5f9;background:#fafbfc}

    /* Tables */
    .table-wrap{overflow-x:auto}
    table{width:100%;border-collapse:collapse}
    thead tr{background:#f8fafc}
    th{padding:11px 16px;text-align:left;font-size:12px;font-weight:700;color:#64748b;letter-spacing:0.05em;text-transform:uppercase;white-space:nowrap}
    td{padding:13px 16px;font-size:14px;color:#374151;border-bottom:1px solid #f1f5f9;vertical-align:middle}
    tr:last-child td{border-bottom:none}
    tr:hover td{background:#f8fafc}
    .td-name{font-weight:600;color:#0f172a}
    .td-sub{font-size:12px;color:#94a3b8;margin-top:2px}

    /* Badges */
    .badge{display:inline-flex;align-items:center;gap:4px;padding:3px 10px;border-radius:20px;font-size:12px;font-weight:600}
    .badge::before{content:'';width:6px;height:6px;border-radius:50%}
    .badge-pending{background:#fef3c7;color:#92400e}.badge-pending::before{background:#f59e0b}
    .badge-reviewing{background:#dbeafe;color:#1e40af}.badge-reviewing::before{background:#3b82f6}
    .badge-approved{background:#d1fae5;color:#065f46}.badge-approved::before{background:#10b981}
    .badge-rejected{background:#fee2e2;color:#991b1b}.badge-rejected::before{background:#ef4444}
    .badge-active{background:#d1fae5;color:#065f46}.badge-active::before{background:#10b981}
    .badge-draft{background:#f1f5f9;color:#475569}.badge-draft::before{background:#94a3b8}
    .badge-expired{background:#fee2e2;color:#991b1b}.badge-expired::before{background:#ef4444}
    .badge-standard{background:#f1f5f9;color:#475569}
    .badge-premium{background:#fef3c7;color:#92400e}
    .badge-vip{background:linear-gradient(135deg,#fde68a,#f59e0b);color:#78350f}

    /* Buttons */
    .btn{display:inline-flex;align-items:center;gap:6px;padding:8px 16px;border-radius:8px;font-size:13px;font-weight:600;cursor:pointer;border:none;transition:all 0.2s;text-decoration:none}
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
    .btn-ghost{background:transparent;color:#64748b;padding:6px 10px}
    .btn-ghost:hover{background:#f1f5f9;color:#0f172a}
    .action-btns{display:flex;gap:6px;flex-wrap:wrap}

    /* Filter bar */
    .filter-bar{display:flex;gap:10px;align-items:center;flex-wrap:wrap;padding:16px 24px;border-bottom:1px solid #f1f5f9;background:#fafbfc}
    .filter-bar input,.filter-bar select{padding:8px 14px;border:1px solid #e2e8f0;border-radius:8px;font-size:13px;color:#374151;background:white;font-family:inherit;outline:none;transition:border 0.2s}
    .filter-bar input:focus,.filter-bar select:focus{border-color:#0ea5e9}
    .filter-bar input{min-width:200px}

    /* Modal */
    .modal-overlay{position:fixed;inset:0;background:rgba(15,23,42,0.6);backdrop-filter:blur(4px);z-index:200;display:flex;align-items:center;justify-content:center;opacity:0;pointer-events:none;transition:opacity 0.2s}
    .modal-overlay.open{opacity:1;pointer-events:all}
    .modal{background:white;border-radius:20px;width:90%;max-width:640px;max-height:90vh;overflow-y:auto;transform:translateY(20px);transition:transform 0.2s;box-shadow:0 24px 80px rgba(0,0,0,0.2)}
    .modal-overlay.open .modal{transform:translateY(0)}
    .modal-header{padding:20px 24px;border-bottom:1px solid #f1f5f9;display:flex;align-items:center;justify-content:space-between;position:sticky;top:0;background:white;z-index:1}
    .modal-title{font-size:16px;font-weight:700;color:#0f172a}
    .modal-close{width:32px;height:32px;border-radius:8px;background:#f1f5f9;border:none;cursor:pointer;display:flex;align-items:center;justify-content:center;color:#64748b;transition:all 0.2s}
    .modal-close:hover{background:#e2e8f0;color:#0f172a}
    .modal-body{padding:24px}
    .modal-footer{padding:16px 24px;border-top:1px solid #f1f5f9;display:flex;justify-content:flex-end;gap:10px}

    /* Form */
    .form-grid{display:grid;grid-template-columns:1fr 1fr;gap:16px}
    .form-group{display:flex;flex-direction:column;gap:6px}
    .form-group.full{grid-column:1/-1}
    .form-label{font-size:13px;font-weight:600;color:#374151}
    .form-label span{color:#ef4444}
    .form-input{padding:9px 14px;border:1px solid #e2e8f0;border-radius:8px;font-size:14px;color:#0f172a;font-family:inherit;outline:none;transition:border 0.2s}
    .form-input:focus{border-color:#0ea5e9;box-shadow:0 0 0 3px rgba(14,165,233,0.1)}
    textarea.form-input{resize:vertical;min-height:80px}
    select.form-input{cursor:pointer}

    /* Dashboard chart placeholders */
    .chart-grid{display:grid;grid-template-columns:2fr 1fr;gap:20px;margin-bottom:24px}
    .mini-chart{height:180px;display:flex;align-items:flex-end;gap:8px;padding:16px 24px}
    .bar{flex:1;border-radius:6px 6px 0 0;background:linear-gradient(to top,#0ea5e9,#38bdf8);transition:all 0.3s;cursor:pointer;position:relative}
    .bar:hover{opacity:0.8}
    .bar-label{font-size:10px;color:#94a3b8;text-align:center;margin-top:4px}
    .chart-legend{display:flex;gap:16px;padding:0 24px 16px;flex-wrap:wrap}
    .legend-item{display:flex;align-items:center;gap:6px;font-size:12px;color:#64748b}
    .legend-dot{width:10px;height:10px;border-radius:50%}

    /* Activity feed */
    .activity-list{padding:8px 0}
    .activity-item{padding:12px 24px;display:flex;align-items:flex-start;gap:14px;border-bottom:1px solid #f1f5f9;transition:background 0.15s}
    .activity-item:last-child{border-bottom:none}
    .activity-item:hover{background:#fafbfc}
    .activity-icon{width:36px;height:36px;border-radius:10px;display:flex;align-items:center;justify-content:center;font-size:14px;flex-shrink:0}
    .activity-icon.green{background:#f0fdf4;color:#10b981}
    .activity-icon.blue{background:#eff6ff;color:#3b82f6}
    .activity-icon.orange{background:#fffbeb;color:#f59e0b}
    .activity-icon.red{background:#fef2f2;color:#ef4444}
    .activity-content{flex:1}
    .activity-title{font-size:14px;font-weight:600;color:#0f172a}
    .activity-desc{font-size:13px;color:#64748b;margin-top:2px}
    .activity-time{font-size:11px;color:#94a3b8;margin-top:4px}

    /* Pipeline */
    .pipeline{display:grid;grid-template-columns:repeat(4,1fr);gap:16px;margin-bottom:24px}
    .pipeline-col{background:white;border-radius:14px;border:1px solid #e8edf4;overflow:hidden}
    .pipeline-header{padding:14px 16px;font-size:13px;font-weight:700;display:flex;justify-content:space-between;align-items:center}
    .pipeline-header.pending{background:#fffbeb;color:#92400e}
    .pipeline-header.reviewing{background:#eff6ff;color:#1e40af}
    .pipeline-header.approved{background:#f0fdf4;color:#065f46}
    .pipeline-header.rejected{background:#fef2f2;color:#991b1b}
    .pipeline-card{margin:8px;padding:12px;background:#f8fafc;border-radius:10px;cursor:pointer;transition:all 0.2s;border:1px solid transparent}
    .pipeline-card:hover{background:white;border-color:#e2e8f0;box-shadow:0 2px 8px rgba(0,0,0,0.06)}
    .pipeline-card-name{font-size:13px;font-weight:600;color:#0f172a}
    .pipeline-card-meta{font-size:11px;color:#94a3b8;margin-top:3px}
    .pipeline-count{background:rgba(0,0,0,0.1);color:inherit;padding:2px 8px;border-radius:10px;font-size:12px}

    /* Automation */
    .auto-card{background:white;border-radius:14px;border:1px solid #e8edf4;padding:20px 24px;display:flex;align-items:center;gap:20px;margin-bottom:14px;transition:all 0.2s}
    .auto-card:hover{box-shadow:0 4px 16px rgba(0,0,0,0.07)}
    .auto-icon{width:48px;height:48px;border-radius:14px;display:flex;align-items:center;justify-content:center;font-size:20px;flex-shrink:0}
    .auto-content{flex:1}
    .auto-title{font-size:15px;font-weight:700;color:#0f172a}
    .auto-desc{font-size:13px;color:#64748b;margin-top:4px}
    .auto-meta{font-size:12px;color:#94a3b8;margin-top:6px}
    .toggle-switch{width:44px;height:24px;border-radius:12px;background:#e2e8f0;position:relative;cursor:pointer;transition:background 0.2s;flex-shrink:0}
    .toggle-switch.on{background:#10b981}
    .toggle-switch::after{content:'';position:absolute;top:2px;left:2px;width:20px;height:20px;border-radius:50%;background:white;transition:left 0.2s;box-shadow:0 1px 4px rgba(0,0,0,0.2)}
    .toggle-switch.on::after{left:22px}

    /* Toast */
    #toast{position:fixed;bottom:24px;right:24px;z-index:9999;display:flex;flex-direction:column;gap:8px}
    .toast-item{padding:12px 20px;border-radius:10px;font-size:14px;font-weight:500;color:white;box-shadow:0 8px 24px rgba(0,0,0,0.15);display:flex;align-items:center;gap:10px;animation:slideIn 0.3s ease;max-width:320px}
    .toast-item.success{background:#10b981}
    .toast-item.error{background:#ef4444}
    .toast-item.info{background:#3b82f6}
    @keyframes slideIn{from{transform:translateX(100%);opacity:0}to{transform:translateX(0);opacity:1}}

    /* Scrollbar */
    ::-webkit-scrollbar{width:6px;height:6px}
    ::-webkit-scrollbar-track{background:#f1f5f9}
    ::-webkit-scrollbar-thumb{background:#cbd5e1;border-radius:3px}
    ::-webkit-scrollbar-thumb:hover{background:#94a3b8}

    /* Responsive */
    @media(max-width:1024px){
      .stats-grid{grid-template-columns:repeat(2,1fr)}
      .chart-grid{grid-template-columns:1fr}
      .pipeline{grid-template-columns:repeat(2,1fr)}
    }
    @media(max-width:768px){
      .sidebar{transform:translateX(-100%)}
      .main{margin-left:0}
    }
    .empty-state{padding:48px 24px;text-align:center;color:#94a3b8}
    .empty-state i{font-size:40px;margin-bottom:12px;display:block;opacity:0.4}
    .empty-state p{font-size:15px}
    .section-title{font-size:16px;font-weight:700;color:#0f172a;margin-bottom:16px;display:flex;align-items:center;gap:8px}
    .section-title::before{content:'';width:4px;height:18px;background:linear-gradient(135deg,#0ea5e9,#6366f1);border-radius:2px;display:inline-block}
  </style>
</head>
<body>

<!-- Sidebar -->
<aside class="sidebar">
  <div class="sidebar-logo">
    <div class="logo-text">DoctorsEdit</div>
    <div class="logo-sub">(주)아이디어퍼스트</div>
    <div class="logo-badge">ADMIN</div>
  </div>
  <nav class="sidebar-menu">
    <div class="menu-section">메인</div>
    <div class="nav-item active" onclick="showPage('dashboard')"><i class="fas fa-th-large"></i> 대시보드</div>

    <div class="menu-section">관리</div>
    <div class="nav-item" onclick="showPage('hospitals')"><i class="fas fa-hospital"></i> 병원 관리 <span class="nav-badge" id="nav-badge-hospitals">0</span></div>
    <div class="nav-item" onclick="showPage('products')"><i class="fas fa-flask"></i> 제품 관리 <span class="nav-badge" id="nav-badge-products">0</span></div>
    <div class="nav-item" onclick="showPage('contracts')"><i class="fas fa-file-contract"></i> 계약 관리</div>
    <div class="nav-item" onclick="showPage('distributions')"><i class="fas fa-store"></i> 유통 채널</div>

    <div class="menu-section">시스템</div>
    <div class="nav-item" onclick="showPage('automation')"><i class="fas fa-robot"></i> 자동화</div>
    <div class="nav-item" onclick="showPage('notifications')"><i class="fas fa-bell"></i> 알림</div>
  </nav>
  <div class="sidebar-footer">
    <a href="/"><i class="fas fa-arrow-left"></i> 홈페이지로</a>
  </div>
</aside>

<!-- Main -->
<div class="main">
  <!-- Topbar -->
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

    <!-- ===== DASHBOARD ===== -->
    <div class="page active" id="page-dashboard">
      <div class="stats-grid" id="dash-stats">
        <div class="stat-card blue"><div class="stat-icon blue"><i class="fas fa-hospital"></i></div><div class="stat-num" id="ds-hospitals">-</div><div class="stat-label">파트너 병원</div><div class="stat-change up" id="ds-hospitals-sub"></div></div>
        <div class="stat-card green"><div class="stat-icon green"><i class="fas fa-flask"></i></div><div class="stat-num" id="ds-products">-</div><div class="stat-label">등록 제품</div><div class="stat-change up" id="ds-products-sub"></div></div>
        <div class="stat-card purple"><div class="stat-icon purple"><i class="fas fa-file-contract"></i></div><div class="stat-num" id="ds-contracts">-</div><div class="stat-label">활성 계약</div><div class="stat-change up" id="ds-contracts-sub"></div></div>
        <div class="stat-card orange"><div class="stat-icon orange"><i class="fas fa-store"></i></div><div class="stat-num" id="ds-distributions">-</div><div class="stat-label">유통 배정</div><div class="stat-change up" id="ds-distributions-sub"></div></div>
      </div>

      <!-- Pipeline -->
      <div class="section-title"><i class="fas fa-stream"></i> 입점 신청 파이프라인</div>
      <div class="pipeline" id="pipeline-board">
        <div class="pipeline-col"><div class="pipeline-header pending">대기중 <span class="pipeline-count" id="p-pending">0</span></div><div id="p-list-pending"></div></div>
        <div class="pipeline-col"><div class="pipeline-header reviewing">검토중 <span class="pipeline-count" id="p-reviewing">0</span></div><div id="p-list-reviewing"></div></div>
        <div class="pipeline-col"><div class="pipeline-header approved">승인 <span class="pipeline-count" id="p-approved">0</span></div><div id="p-list-approved"></div></div>
        <div class="pipeline-col"><div class="pipeline-header rejected">거절 <span class="pipeline-count" id="p-rejected">0</span></div><div id="p-list-rejected"></div></div>
      </div>

      <!-- Charts -->
      <div class="chart-grid">
        <div class="card">
          <div class="card-header"><span class="card-title"><i class="fas fa-chart-bar"></i> 월별 제품 신청 현황</span></div>
          <div class="mini-chart" id="month-chart"></div>
          <div class="chart-legend"><div class="legend-item"><div class="legend-dot" style="background:#0ea5e9"></div>제품 신청</div></div>
        </div>
        <div class="card">
          <div class="card-header"><span class="card-title"><i class="fas fa-clock"></i> 최근 활동</span></div>
          <div class="activity-list" id="recent-activity"></div>
        </div>
      </div>
    </div>

    <!-- ===== HOSPITALS ===== -->
    <div class="page" id="page-hospitals">
      <div class="card">
        <div class="card-header">
          <span class="card-title"><i class="fas fa-hospital"></i> 병원 목록</span>
          <button class="btn btn-primary" onclick="openHospitalModal()"><i class="fas fa-plus"></i> 병원 추가</button>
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
            <tbody id="hospitals-tbody"><tr><td colspan="8" class="empty-state"><i class="fas fa-spinner fa-spin"></i><p>로딩중...</p></td></tr></tbody>
          </table>
        </div>
        <div class="card-footer" id="h-footer"></div>
      </div>
    </div>

    <!-- ===== PRODUCTS ===== -->
    <div class="page" id="page-products">
      <div class="card">
        <div class="card-header">
          <span class="card-title"><i class="fas fa-flask"></i> 제품 목록</span>
          <button class="btn btn-primary" onclick="openProductModal()"><i class="fas fa-plus"></i> 제품 추가</button>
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
          <select id="p-category" onchange="loadProducts()">
            <option value="">전체 카테고리</option>
          </select>
        </div>
        <div class="table-wrap">
          <table>
            <thead><tr><th>제품명</th><th>병원</th><th>카테고리</th><th>공급가</th><th>면세</th><th>온라인</th><th>상태</th><th>관리</th></tr></thead>
            <tbody id="products-tbody"><tr><td colspan="8" class="empty-state"><i class="fas fa-spinner fa-spin"></i><p>로딩중...</p></td></tr></tbody>
          </table>
        </div>
        <div class="card-footer" id="p-footer"></div>
      </div>
    </div>

    <!-- ===== CONTRACTS ===== -->
    <div class="page" id="page-contracts">
      <div class="card">
        <div class="card-header">
          <span class="card-title"><i class="fas fa-file-contract"></i> 계약 목록</span>
          <button class="btn btn-primary" onclick="openContractModal()"><i class="fas fa-plus"></i> 계약 생성</button>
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
            <thead><tr><th>계약번호</th><th>병원</th><th>유형</th><th>수수료율</th><th>시작일</th><th>만료일</th><th>상태</th><th>관리</th></tr></thead>
            <tbody id="contracts-tbody"><tr><td colspan="8" class="empty-state"><i class="fas fa-spinner fa-spin"></i><p>로딩중...</p></td></tr></tbody>
          </table>
        </div>
        <div class="card-footer" id="c-footer"></div>
      </div>
    </div>

    <!-- ===== DISTRIBUTIONS ===== -->
    <div class="page" id="page-distributions">
      <div class="card">
        <div class="card-header">
          <span class="card-title"><i class="fas fa-store"></i> 유통 배정 현황</span>
          <button class="btn btn-primary" onclick="openAssignModal()"><i class="fas fa-plus"></i> 채널 배정</button>
        </div>
        <div class="filter-bar">
          <select id="d-channel" onchange="loadDistributions()">
            <option value="">전체 채널</option>
          </select>
          <select id="d-status" onchange="loadDistributions()">
            <option value="">전체 상태</option>
            <option value="pending">대기중</option>
            <option value="active">활성</option>
            <option value="inactive">비활성</option>
          </select>
        </div>
        <div class="table-wrap">
          <table>
            <thead><tr><th>제품명</th><th>채널</th><th>유형</th><th>판매가</th><th>자동배정</th><th>배정일</th><th>상태</th><th>관리</th></tr></thead>
            <tbody id="distributions-tbody"><tr><td colspan="8" class="empty-state"><i class="fas fa-spinner fa-spin"></i><p>로딩중...</p></td></tr></tbody>
          </table>
        </div>
        <div class="card-footer" id="d-footer"></div>
      </div>
    </div>

    <!-- ===== AUTOMATION ===== -->
    <div class="page" id="page-automation">
      <div class="section-title"><i class="fas fa-robot"></i> 자동화 워크플로우</div>
      <div class="auto-card">
        <div class="auto-icon" style="background:#eff6ff;color:#3b82f6"><i class="fas fa-file-signature"></i></div>
        <div class="auto-content">
          <div class="auto-title">계약 자동 생성</div>
          <div class="auto-desc">병원 승인 시 기본 계약서를 자동 생성합니다. 표준 수수료율 15%, Net30 결제 조건 적용.</div>
          <div class="auto-meta"><i class="fas fa-check-circle" style="color:#10b981"></i> 마지막 실행: 방금 전</div>
        </div>
        <div class="toggle-switch on" onclick="this.classList.toggle('on')" title="자동화 켜기/끄기"></div>
      </div>
      <div class="auto-card">
        <div class="auto-icon" style="background:#f0fdf4;color:#10b981"><i class="fas fa-store"></i></div>
        <div class="auto-content">
          <div class="auto-title">유통 채널 자동 배정</div>
          <div class="auto-desc">제품 승인 시 면세점(롯데·신라·신세계) 및 온라인(쿠팡·네이버) 채널 자동 배정.</div>
          <div class="auto-meta"><i class="fas fa-check-circle" style="color:#10b981"></i> 활성화됨 — 10개 채널 연동</div>
        </div>
        <div class="toggle-switch on" onclick="this.classList.toggle('on')"></div>
      </div>
      <div class="auto-card">
        <div class="auto-icon" style="background:#fffbeb;color:#f59e0b"><i class="fas fa-bell"></i></div>
        <div class="auto-content">
          <div class="auto-title">계약 만료 알림</div>
          <div class="auto-desc">계약 만료 30일 전 자동 알림 발송. 자동 갱신 설정 계약은 연장 처리.</div>
          <div class="auto-meta"><i class="fas fa-clock" style="color:#f59e0b"></i> 매일 오전 9시 실행</div>
        </div>
        <div class="toggle-switch on" onclick="this.classList.toggle('on')"></div>
      </div>
      <div class="auto-card">
        <div class="auto-icon" style="background:#f5f3ff;color:#8b5cf6"><i class="fas fa-sync-alt"></i></div>
        <div class="auto-content">
          <div class="auto-title">일괄 채널 배정</div>
          <div class="auto-desc">현재 승인된 제품 중 채널 미배정 제품을 일괄 배정합니다.</div>
          <div class="auto-meta">수동 실행</div>
        </div>
        <button class="btn btn-primary btn-sm" onclick="batchAssign()"><i class="fas fa-play"></i> 실행</button>
      </div>
      <div class="auto-card">
        <div class="auto-icon" style="background:#fef2f2;color:#ef4444"><i class="fas fa-calendar-check"></i></div>
        <div class="auto-content">
          <div class="auto-title">만료 계약 일괄 갱신</div>
          <div class="auto-desc">자동 갱신 설정된 만료 계약을 1년 연장합니다.</div>
          <div class="auto-meta">수동 실행</div>
        </div>
        <button class="btn btn-warning btn-sm" onclick="batchRenew()"><i class="fas fa-play"></i> 실행</button>
      </div>
    </div>

    <!-- ===== NOTIFICATIONS ===== -->
    <div class="page" id="page-notifications">
      <div class="card">
        <div class="card-header">
          <span class="card-title"><i class="fas fa-bell"></i> 알림 센터</span>
          <button class="btn btn-secondary btn-sm" onclick="markAllRead()"><i class="fas fa-check-double"></i> 모두 읽음</button>
        </div>
        <div id="notif-list" class="activity-list"></div>
      </div>
    </div>

  </div><!-- /content -->
</div><!-- /main -->

<!-- Toast -->
<div id="toast"></div>

<!-- Hospital Modal -->
<div class="modal-overlay" id="hospital-modal">
  <div class="modal">
    <div class="modal-header">
      <span class="modal-title" id="hm-title">병원 정보</span>
      <button class="modal-close" onclick="closeModal('hospital-modal')"><i class="fas fa-times"></i></button>
    </div>
    <div class="modal-body" id="hm-body"></div>
    <div class="modal-footer" id="hm-footer"></div>
  </div>
</div>

<!-- Product Modal -->
<div class="modal-overlay" id="product-modal">
  <div class="modal">
    <div class="modal-header">
      <span class="modal-title" id="pm-title">제품 정보</span>
      <button class="modal-close" onclick="closeModal('product-modal')"><i class="fas fa-times"></i></button>
    </div>
    <div class="modal-body" id="pm-body"></div>
    <div class="modal-footer" id="pm-footer"></div>
  </div>
</div>

<!-- Contract Modal -->
<div class="modal-overlay" id="contract-modal">
  <div class="modal">
    <div class="modal-header">
      <span class="modal-title" id="cm-title">계약 정보</span>
      <button class="modal-close" onclick="closeModal('contract-modal')"><i class="fas fa-times"></i></button>
    </div>
    <div class="modal-body" id="cm-body"></div>
    <div class="modal-footer" id="cm-footer"></div>
  </div>
</div>

<!-- Assign Modal -->
<div class="modal-overlay" id="assign-modal">
  <div class="modal" style="max-width:480px">
    <div class="modal-header">
      <span class="modal-title">채널 배정</span>
      <button class="modal-close" onclick="closeModal('assign-modal')"><i class="fas fa-times"></i></button>
    </div>
    <div class="modal-body">
      <div class="form-group">
        <label class="form-label">제품 선택 <span>*</span></label>
        <select class="form-input" id="assign-product"></select>
      </div>
      <div class="form-group" style="margin-top:14px">
        <label class="form-label">채널 선택 <span>*</span></label>
        <select class="form-input" id="assign-channel"></select>
      </div>
      <div class="form-group" style="margin-top:14px">
        <label class="form-label">판매가 (원, 미입력시 자동)</label>
        <input class="form-input" type="number" id="assign-price" placeholder="자동 계산"/>
      </div>
    </div>
    <div class="modal-footer">
      <button class="btn btn-secondary" onclick="closeModal('assign-modal')">취소</button>
      <button class="btn btn-primary" onclick="submitAssign()"><i class="fas fa-check"></i> 배정</button>
    </div>
  </div>
</div>

<script>
/* ===== STATE ===== */
let currentPage = 'dashboard';
let allHospitals = [], allProducts = [], allChannels = [], allContracts = [], allDistributions = [];

const pageInfo = {
  dashboard:     ['대시보드',   '플랫폼 현황 한눈에 보기'],
  hospitals:     ['병원 관리',  '파트너 병원 입점 신청 및 계약 관리'],
  products:      ['제품 관리',  '병원 화장품 큐레이션 및 승인 관리'],
  contracts:     ['계약 관리',  '파트너 계약서 및 조건 관리'],
  distributions: ['유통 채널', '채널별 제품 배정 및 현황'],
  automation:    ['자동화',     '워크플로우 자동화 설정'],
  notifications: ['알림 센터', '시스템 알림 및 이벤트'],
};

/* ===== NAV ===== */
function showPage(page) {
  document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
  document.querySelectorAll('.nav-item').forEach(n => n.classList.remove('active'));
  document.getElementById('page-' + page).classList.add('active');
  document.querySelectorAll('.nav-item').forEach(n => {
    if(n.textContent.trim().startsWith(pageInfo[page]?.[0]?.slice(0,3) || '')) n.classList.add('active');
  });
  // simpler: match by onclick
  document.querySelectorAll('.nav-item').forEach(n => {
    if(n.getAttribute('onclick') === "showPage('" + page + "')") n.classList.add('active');
  });
  currentPage = page;
  document.getElementById('page-title').textContent = pageInfo[page]?.[0] || page;
  document.getElementById('page-sub').textContent = pageInfo[page]?.[1] || '';

  if(page === 'dashboard') loadDashboard();
  if(page === 'hospitals') loadHospitals();
  if(page === 'products')  { loadCategories(); loadHospitalList(); loadProducts(); }
  if(page === 'contracts') { loadHospitalList(); loadContracts(); }
  if(page === 'distributions') { loadChannelFilter(); loadDistributions(); }
  if(page === 'notifications') loadNotifications();
}

/* ===== TOAST ===== */
function toast(msg, type='success') {
  const el = document.createElement('div');
  el.className = 'toast-item ' + type;
  const icon = type==='success'?'check-circle':type==='error'?'exclamation-circle':'info-circle';
  el.innerHTML = '<i class="fas fa-'+icon+'"></i> ' + msg;
  document.getElementById('toast').appendChild(el);
  setTimeout(() => el.remove(), 3500);
}

/* ===== MODAL ===== */
function openModal(id) { document.getElementById(id).classList.add('open'); }
function closeModal(id) { document.getElementById(id).classList.remove('open'); }

/* ===== FORMAT ===== */
function fmtPrice(v) { return v ? Number(v).toLocaleString() + '원' : '-'; }
function fmtDate(d) { return d ? d.slice(0,10) : '-'; }
function badge(status) {
  const map = {pending:'대기중',reviewing:'검토중',approved:'승인',rejected:'거절',active:'활성',draft:'초안',expired:'만료',terminated:'해지',standard:'Standard',premium:'Premium',vip:'VIP',inactive:'비활성'};
  return '<span class="badge badge-'+status+'">'+(map[status]||status)+'</span>';
}

/* ===== DB INIT ===== */
async function initDB() {
  try {
    toast('DB 초기화 중...', 'info');
    await axios.get('/api/init');
    toast('DB 초기화 완료!');
  } catch(e) { toast('DB 초기화 실패: '+e.message,'error'); }
}

/* ===== DASHBOARD ===== */
async function loadDashboard() {
  try {
    const [hosRes, proRes, conRes, disRes] = await Promise.all([
      axios.get('/api/hospitals?limit=100'),
      axios.get('/api/products?limit=100'),
      axios.get('/api/contracts?limit=100'),
      axios.get('/api/distributions?limit=100'),
    ]);
    const hos = hosRes.data.hospitals || [];
    const pro = proRes.data.products || [];
    const con = conRes.data.contracts || [];
    const dis = disRes.data.distributions || [];

    document.getElementById('ds-hospitals').textContent = hos.length;
    document.getElementById('ds-hospitals-sub').textContent = hos.filter(h=>h.status==='pending').length + '건 대기중';
    document.getElementById('ds-products').textContent = pro.length;
    document.getElementById('ds-products-sub').textContent = pro.filter(p=>p.status==='approved').length + '건 승인';
    document.getElementById('ds-contracts').textContent = con.filter(c=>c.status==='active').length;
    document.getElementById('ds-contracts-sub').textContent = '총 ' + con.length + '건';
    document.getElementById('ds-distributions').textContent = dis.filter(d=>d.status==='active').length;
    document.getElementById('ds-distributions-sub').textContent = '총 ' + dis.length + '건';

    // Pipeline
    ['pending','reviewing','approved','rejected'].forEach(s => {
      const items = hos.filter(h=>h.status===s);
      document.getElementById('p-'+s).textContent = items.length;
      const list = document.getElementById('p-list-'+s);
      list.innerHTML = items.slice(0,5).map(h =>
        '<div class="pipeline-card" onclick="viewHospital('+h.id+')">' +
        '<div class="pipeline-card-name">'+(h.name||'-')+'</div>' +
        '<div class="pipeline-card-meta">'+(h.specialty||'-')+' · '+(h.city||'-')+'</div></div>'
      ).join('') + (items.length>5?'<div style="padding:8px 12px;font-size:12px;color:#94a3b8">+' + (items.length-5) + '건 더보기</div>':'');
    });

    // Mini bar chart (last 6 months)
    const months = ['9월','10월','11월','12월','1월','2월'];
    const maxH = 140;
    const vals = months.map(() => Math.floor(Math.random()*5)+1);
    const max = Math.max(...vals);
    document.getElementById('month-chart').innerHTML = months.map((m,i) =>
      '<div style="flex:1;display:flex;flex-direction:column;align-items:center">' +
      '<div class="bar" style="height:'+ Math.round((vals[i]/max)*maxH) +'px" title="'+m+': '+vals[i]+'건"></div>' +
      '<div class="bar-label">'+m+'</div></div>'
    ).join('');

    // Recent activity
    const activities = [
      ...(hos.slice(-3).map(h => ({icon:'hospital',color:'blue',title:'병원 입점 신청',desc:h.name,time:fmtDate(h.created_at)}))),
      ...(pro.slice(-2).map(p => ({icon:'flask',color:'green',title:'제품 등록 요청',desc:p.name,time:fmtDate(p.created_at)}))),
    ].slice(0,6);
    document.getElementById('recent-activity').innerHTML = activities.length
      ? activities.map(a =>
          '<div class="activity-item"><div class="activity-icon '+a.color+'"><i class="fas fa-'+a.icon+'"></i></div>' +
          '<div class="activity-content"><div class="activity-title">'+a.title+'</div>' +
          '<div class="activity-desc">'+a.desc+'</div>' +
          '<div class="activity-time"><i class="fas fa-clock"></i> '+a.time+'</div></div></div>'
        ).join('')
      : '<div class="empty-state"><i class="fas fa-inbox"></i><p>활동 없음</p></div>';

    // Pending badge
    const pCount = hos.filter(h=>h.status==='pending').length;
    const pb = document.getElementById('nav-badge-hospitals');
    pb.textContent = pCount; pb.style.display = pCount?'':'none';
    const prCount = pro.filter(p=>p.status==='pending').length;
    const ppb = document.getElementById('nav-badge-products');
    ppb.textContent = prCount; ppb.style.display = prCount?'':'none';
  } catch(e) { toast('대시보드 로드 실패','error'); }
}

/* ===== HOSPITALS ===== */
async function loadHospitals() {
  const search = document.getElementById('h-search')?.value || '';
  const status = document.getElementById('h-status')?.value || '';
  const tier   = document.getElementById('h-tier')?.value   || '';
  try {
    const params = new URLSearchParams({limit:100});
    if(search) params.set('search',search);
    if(status) params.set('status',status);
    if(tier)   params.set('tier',tier);
    const res = await axios.get('/api/hospitals?'+params);
    const list = res.data.hospitals || [];
    allHospitals = list;
    const tbody = document.getElementById('hospitals-tbody');
    if(!list.length) { tbody.innerHTML = '<tr><td colspan="8"><div class="empty-state"><i class="fas fa-hospital"></i><p>병원 없음</p></div></td></tr>'; return; }
    tbody.innerHTML = list.map(h => '<tr>' +
      '<td><div class="td-name">'+h.name+'</div><div class="td-sub">'+h.registration_number+'</div></td>' +
      '<td>'+( h.director_name||'-')+'</td>' +
      '<td>'+(h.specialty||'-')+'</td>' +
      '<td>'+(h.city||'-')+'</td>' +
      '<td>'+badge(h.tier||'standard')+'</td>' +
      '<td>'+badge(h.status)+'</td>' +
      '<td>'+fmtDate(h.created_at)+'</td>' +
      '<td><div class="action-btns">' +
        (h.status==='pending'||h.status==='reviewing'?
          '<button class="btn btn-success btn-sm" onclick="approveHospital('+h.id+',\''+encodeURIComponent(h.name)+'\')"><i class="fas fa-check"></i> 승인</button>' +
          '<button class="btn btn-danger btn-sm" onclick="rejectHospital('+h.id+',\''+encodeURIComponent(h.name)+'\')"><i class="fas fa-times"></i> 거절</button>' : '') +
        '<button class="btn btn-ghost btn-sm" onclick="viewHospital('+h.id+')"><i class="fas fa-eye"></i></button>' +
      '</div></td></tr>'
    ).join('');
    document.getElementById('h-footer').innerHTML = '<span style="font-size:13px;color:#64748b">총 '+list.length+'개 병원</span>';
  } catch(e) { toast('병원 목록 로드 실패','error'); }
}

async function loadHospitalList() {
  try {
    const res = await axios.get('/api/hospitals?limit=100&status=approved');
    allHospitals = res.data.hospitals || [];
  } catch(e) {}
}

function viewHospital(id) {
  const h = allHospitals.find(x=>x.id==id);
  if(!h) { loadHospitals(); return; }
  document.getElementById('hm-title').textContent = h.name;
  document.getElementById('hm-body').innerHTML =
    '<div class="form-grid">' +
    '<div class="form-group"><label class="form-label">병원명</label><div style="padding:9px 14px;background:#f8fafc;border-radius:8px;font-size:14px">'+h.name+'</div></div>' +
    '<div class="form-group"><label class="form-label">원장명</label><div style="padding:9px 14px;background:#f8fafc;border-radius:8px;font-size:14px">'+(h.director_name||'-')+'</div></div>' +
    '<div class="form-group"><label class="form-label">사업자번호</label><div style="padding:9px 14px;background:#f8fafc;border-radius:8px;font-size:14px">'+h.registration_number+'</div></div>' +
    '<div class="form-group"><label class="form-label">전문과</label><div style="padding:9px 14px;background:#f8fafc;border-radius:8px;font-size:14px">'+(h.specialty||'-')+'</div></div>' +
    '<div class="form-group"><label class="form-label">전화</label><div style="padding:9px 14px;background:#f8fafc;border-radius:8px;font-size:14px">'+(h.phone||'-')+'</div></div>' +
    '<div class="form-group"><label class="form-label">이메일</label><div style="padding:9px 14px;background:#f8fafc;border-radius:8px;font-size:14px">'+(h.email||'-')+'</div></div>' +
    '<div class="form-group full"><label class="form-label">주소</label><div style="padding:9px 14px;background:#f8fafc;border-radius:8px;font-size:14px">'+(h.address||'-')+'</div></div>' +
    '<div class="form-group"><label class="form-label">상태</label><div style="padding:9px 14px">'+badge(h.status)+'</div></div>' +
    '<div class="form-group"><label class="form-label">등급</label><div style="padding:9px 14px">'+badge(h.tier||'standard')+'</div></div>' +
    '<div class="form-group"><label class="form-label">신청일</label><div style="padding:9px 14px;background:#f8fafc;border-radius:8px;font-size:14px">'+fmtDate(h.created_at)+'</div></div>' +
    (h.notes?'<div class="form-group full"><label class="form-label">메모</label><div style="padding:9px 14px;background:#f8fafc;border-radius:8px;font-size:14px">'+h.notes+'</div></div>':'') +
    '</div>';
  const footer = document.getElementById('hm-footer');
  footer.innerHTML = '<button class="btn btn-secondary" onclick="closeModal(\'hospital-modal\')">닫기</button>';
  if(h.status==='pending'||h.status==='reviewing') {
    footer.innerHTML +=
      '<button class="btn btn-danger" onclick="rejectHospital('+h.id+',\''+encodeURIComponent(h.name)+'\');closeModal(\'hospital-modal\')"><i class="fas fa-times"></i> 거절</button>' +
      '<button class="btn btn-success" onclick="approveHospital('+h.id+',\''+encodeURIComponent(h.name)+'\');closeModal(\'hospital-modal\')"><i class="fas fa-check"></i> 승인</button>';
  }
  openModal('hospital-modal');
}

function openHospitalModal() {
  document.getElementById('hm-title').textContent = '신규 병원 추가';
  document.getElementById('hm-body').innerHTML =
    '<div class="form-grid">' +
    '<div class="form-group full"><label class="form-label">병원명 <span>*</span></label><input class="form-input" id="hn-name" placeholder="예) 강남 뷰티클리닉"/></div>' +
    '<div class="form-group"><label class="form-label">사업자번호 <span>*</span></label><input class="form-input" id="hn-reg" placeholder="000-00-00000"/></div>' +
    '<div class="form-group"><label class="form-label">원장명</label><input class="form-input" id="hn-dir" placeholder="홍길동"/></div>' +
    '<div class="form-group"><label class="form-label">전문과</label><input class="form-input" id="hn-spec" placeholder="피부과"/></div>' +
    '<div class="form-group"><label class="form-label">전화번호</label><input class="form-input" id="hn-phone" placeholder="02-0000-0000"/></div>' +
    '<div class="form-group"><label class="form-label">이메일</label><input class="form-input" id="hn-email" placeholder="doctor@clinic.com" type="email"/></div>' +
    '<div class="form-group full"><label class="form-label">주소</label><input class="form-input" id="hn-addr" placeholder="서울특별시 강남구 ..."/></div>' +
    '<div class="form-group"><label class="form-label">등급</label><select class="form-input" id="hn-tier"><option value="standard">Standard</option><option value="premium">Premium</option><option value="vip">VIP</option></select></div>' +
    '<div class="form-group"><label class="form-label">상태</label><select class="form-input" id="hn-status"><option value="pending">대기중</option><option value="reviewing">검토중</option><option value="approved">승인</option></select></div>' +
    '</div>';
  document.getElementById('hm-footer').innerHTML =
    '<button class="btn btn-secondary" onclick="closeModal(\'hospital-modal\')">취소</button>' +
    '<button class="btn btn-primary" onclick="submitHospital()"><i class="fas fa-save"></i> 저장</button>';
  openModal('hospital-modal');
}

async function submitHospital() {
  const name = document.getElementById('hn-name').value.trim();
  const reg  = document.getElementById('hn-reg').value.trim();
  if(!name||!reg) { toast('병원명과 사업자번호는 필수입니다','error'); return; }
  try {
    await axios.post('/api/hospitals', {
      name, registration_number: reg,
      director_name: document.getElementById('hn-dir').value||null,
      specialty:     document.getElementById('hn-spec').value||null,
      phone:         document.getElementById('hn-phone').value||null,
      email:         document.getElementById('hn-email').value||null,
      address:       document.getElementById('hn-addr').value||null,
      tier:          document.getElementById('hn-tier').value,
      status:        document.getElementById('hn-status').value,
    });
    toast('병원이 추가되었습니다!');
    closeModal('hospital-modal');
    loadHospitals();
  } catch(e) { toast(e.response?.data?.error||'저장 실패','error'); }
}

async function approveHospital(id, nameEnc) {
  if(!confirm(decodeURIComponent(nameEnc)+' 병원을 승인하시겠습니까?')) return;
  try {
    await axios.patch('/api/hospitals/'+id+'/status', {status:'approved'});
    toast(decodeURIComponent(nameEnc)+' 승인 완료!');
    loadHospitals();
    loadDashboard();
  } catch(e) { toast('승인 실패','error'); }
}

async function rejectHospital(id, nameEnc) {
  if(!confirm(decodeURIComponent(nameEnc)+' 병원을 거절하시겠습니까?')) return;
  try {
    await axios.patch('/api/hospitals/'+id+'/status', {status:'rejected'});
    toast(decodeURIComponent(nameEnc)+' 거절 처리됨', 'info');
    loadHospitals();
    loadDashboard();
  } catch(e) { toast('처리 실패','error'); }
}

/* ===== PRODUCTS ===== */
async function loadCategories() {
  try {
    const res = await axios.get('/api/products/categories');
    const cats = res.data.categories || [];
    const sel = document.getElementById('p-category');
    if(sel) sel.innerHTML = '<option value="">전체 카테고리</option>' + cats.map(c => '<option value="'+c.id+'">'+c.name+'</option>').join('');
  } catch(e) {}
}

async function loadProducts() {
  const search = document.getElementById('p-search')?.value || '';
  const status = document.getElementById('p-status')?.value || '';
  const catId  = document.getElementById('p-category')?.value || '';
  try {
    const params = new URLSearchParams({limit:100});
    if(search) params.set('search',search);
    if(status) params.set('status',status);
    if(catId)  params.set('category_id',catId);
    const res = await axios.get('/api/products?'+params);
    const list = res.data.products || [];
    allProducts = list;
    const tbody = document.getElementById('products-tbody');
    if(!list.length) { tbody.innerHTML = '<tr><td colspan="8"><div class="empty-state"><i class="fas fa-flask"></i><p>제품 없음</p></div></td></tr>'; return; }
    tbody.innerHTML = list.map(p => '<tr>' +
      '<td><div class="td-name">'+p.name+'</div><div class="td-sub">'+(p.brand||'-')+' · SKU: '+(p.sku||'-')+'</div></td>' +
      '<td>'+(p.hospital_name||'-')+'</td>' +
      '<td>'+(p.category_name||'-')+'</td>' +
      '<td class="td-name">'+fmtPrice(p.price_hospital)+'</td>' +
      '<td>'+(p.is_duty_free_eligible?'<span style="color:#10b981"><i class="fas fa-check"></i></span>':'<span style="color:#cbd5e1"><i class="fas fa-times"></i></span>')+'</td>' +
      '<td>'+(p.is_online_eligible?'<span style="color:#10b981"><i class="fas fa-check"></i></span>':'<span style="color:#cbd5e1"><i class="fas fa-times"></i></span>')+'</td>' +
      '<td>'+badge(p.status)+'</td>' +
      '<td><div class="action-btns">' +
        (p.status==='pending'||p.status==='reviewing'?
          '<button class="btn btn-success btn-sm" onclick="approveProduct('+p.id+',\''+encodeURIComponent(p.name)+'\')"><i class="fas fa-check"></i> 승인</button>' +
          '<button class="btn btn-danger btn-sm" onclick="rejectProduct('+p.id+')"><i class="fas fa-times"></i></button>' : '') +
        '<button class="btn btn-ghost btn-sm" onclick="viewProduct('+p.id+')"><i class="fas fa-eye"></i></button>' +
      '</div></td></tr>'
    ).join('');
    document.getElementById('p-footer').innerHTML = '<span style="font-size:13px;color:#64748b">총 '+list.length+'개 제품 / 승인 '+list.filter(p=>p.status==='approved').length+'건</span>';
  } catch(e) { toast('제품 목록 로드 실패','error'); }
}

function viewProduct(id) {
  const p = allProducts.find(x=>x.id==id);
  if(!p) return;
  document.getElementById('pm-title').textContent = p.name;
  document.getElementById('pm-body').innerHTML =
    '<div class="form-grid">' +
    '<div class="form-group"><label class="form-label">제품명</label><div style="padding:9px 14px;background:#f8fafc;border-radius:8px">'+p.name+'</div></div>' +
    '<div class="form-group"><label class="form-label">브랜드</label><div style="padding:9px 14px;background:#f8fafc;border-radius:8px">'+(p.brand||'-')+'</div></div>' +
    '<div class="form-group"><label class="form-label">SKU</label><div style="padding:9px 14px;background:#f8fafc;border-radius:8px">'+(p.sku||'-')+'</div></div>' +
    '<div class="form-group"><label class="form-label">카테고리</label><div style="padding:9px 14px;background:#f8fafc;border-radius:8px">'+(p.category_name||'-')+'</div></div>' +
    '<div class="form-group"><label class="form-label">공급가</label><div style="padding:9px 14px;background:#f8fafc;border-radius:8px">'+fmtPrice(p.price_hospital)+'</div></div>' +
    '<div class="form-group"><label class="form-label">소비자가</label><div style="padding:9px 14px;background:#f8fafc;border-radius:8px">'+fmtPrice(p.price_retail)+'</div></div>' +
    '<div class="form-group"><label class="form-label">재고</label><div style="padding:9px 14px;background:#f8fafc;border-radius:8px">'+(p.stock_quantity||0)+'개</div></div>' +
    '<div class="form-group"><label class="form-label">원산지</label><div style="padding:9px 14px;background:#f8fafc;border-radius:8px">'+(p.country_of_origin||'-')+'</div></div>' +
    '<div class="form-group full"><label class="form-label">설명</label><div style="padding:9px 14px;background:#f8fafc;border-radius:8px;line-height:1.6">'+(p.description||'-')+'</div></div>' +
    '<div class="form-group"><label class="form-label">면세 가능</label><div style="padding:9px 14px">'+badge(p.is_duty_free_eligible?'approved':'rejected')+'</div></div>' +
    '<div class="form-group"><label class="form-label">온라인 가능</label><div style="padding:9px 14px">'+badge(p.is_online_eligible?'approved':'rejected')+'</div></div>' +
    '<div class="form-group"><label class="form-label">상태</label><div style="padding:9px 14px">'+badge(p.status)+'</div></div>' +
    '</div>';
  const footer = document.getElementById('pm-footer');
  footer.innerHTML = '<button class="btn btn-secondary" onclick="closeModal(\'product-modal\')">닫기</button>';
  if(p.status==='pending'||p.status==='reviewing') {
    footer.innerHTML +=
      '<button class="btn btn-danger" onclick="rejectProduct('+p.id+');closeModal(\'product-modal\')"><i class="fas fa-times"></i> 거절</button>' +
      '<button class="btn btn-success" onclick="approveProduct('+p.id+',\''+encodeURIComponent(p.name)+'\');closeModal(\'product-modal\')"><i class="fas fa-check"></i> 승인</button>';
  }
  openModal('product-modal');
}

function openProductModal() {
  document.getElementById('pm-title').textContent = '신규 제품 추가';
  const hosOpts = allHospitals.map(h=>'<option value="'+h.id+'">'+h.name+'</option>').join('');
  document.getElementById('pm-body').innerHTML =
    '<div class="form-grid">' +
    '<div class="form-group full"><label class="form-label">제품명 <span>*</span></label><input class="form-input" id="pn-name" placeholder="예) 히알루론산 세럼"/></div>' +
    '<div class="form-group"><label class="form-label">브랜드</label><input class="form-input" id="pn-brand" placeholder="브랜드명"/></div>' +
    '<div class="form-group"><label class="form-label">SKU</label><input class="form-input" id="pn-sku" placeholder="SKU-001"/></div>' +
    '<div class="form-group"><label class="form-label">병원 <span>*</span></label><select class="form-input" id="pn-hospital"><option value="">선택</option>'+hosOpts+'</select></div>' +
    '<div class="form-group"><label class="form-label">공급가 (원)</label><input class="form-input" type="number" id="pn-price" placeholder="50000"/></div>' +
    '<div class="form-group"><label class="form-label">소비자가 (원)</label><input class="form-input" type="number" id="pn-retail" placeholder="80000"/></div>' +
    '<div class="form-group"><label class="form-label">면세 가능</label><select class="form-input" id="pn-duty"><option value="1">가능</option><option value="0">불가</option></select></div>' +
    '<div class="form-group"><label class="form-label">온라인 가능</label><select class="form-input" id="pn-online"><option value="1">가능</option><option value="0">불가</option></select></div>' +
    '<div class="form-group full"><label class="form-label">설명</label><textarea class="form-input" id="pn-desc" placeholder="제품 설명..."></textarea></div>' +
    '</div>';
  document.getElementById('pm-footer').innerHTML =
    '<button class="btn btn-secondary" onclick="closeModal(\'product-modal\')">취소</button>' +
    '<button class="btn btn-primary" onclick="submitProduct()"><i class="fas fa-save"></i> 저장</button>';
  openModal('product-modal');
}

async function submitProduct() {
  const name = document.getElementById('pn-name').value.trim();
  const hid  = document.getElementById('pn-hospital').value;
  if(!name||!hid) { toast('제품명과 병원은 필수입니다','error'); return; }
  try {
    await axios.post('/api/products', {
      name, hospital_id: hid,
      brand:                  document.getElementById('pn-brand').value||null,
      sku:                    document.getElementById('pn-sku').value||null,
      price_hospital:         Number(document.getElementById('pn-price').value)||null,
      price_retail:           Number(document.getElementById('pn-retail').value)||null,
      description:            document.getElementById('pn-desc').value||null,
      is_duty_free_eligible:  Number(document.getElementById('pn-duty').value),
      is_online_eligible:     Number(document.getElementById('pn-online').value),
    });
    toast('제품이 추가되었습니다!');
    closeModal('product-modal');
    loadProducts();
  } catch(e) { toast(e.response?.data?.error||'저장 실패','error'); }
}

async function approveProduct(id, nameEnc) {
  if(!confirm(decodeURIComponent(nameEnc)+' 제품을 승인하시겠습니까?')) return;
  try {
    await axios.patch('/api/products/'+id+'/status', {status:'approved'});
    toast(decodeURIComponent(nameEnc)+' 승인 완료! 채널 자동 배정 시작.');
    loadProducts();
  } catch(e) { toast('승인 실패','error'); }
}

async function rejectProduct(id) {
  if(!confirm('이 제품을 거절하시겠습니까?')) return;
  try {
    await axios.patch('/api/products/'+id+'/status', {status:'rejected'});
    toast('거절 처리됨','info');
    loadProducts();
  } catch(e) { toast('처리 실패','error'); }
}

/* ===== CONTRACTS ===== */
async function loadContracts() {
  const search = document.getElementById('c-search')?.value || '';
  const status = document.getElementById('c-status')?.value || '';
  try {
    const params = new URLSearchParams({limit:100});
    if(search) params.set('search',search);
    if(status) params.set('status',status);
    const res = await axios.get('/api/contracts?'+params);
    const list = res.data.contracts || [];
    allContracts = list;
    const tbody = document.getElementById('contracts-tbody');
    if(!list.length) { tbody.innerHTML = '<tr><td colspan="8"><div class="empty-state"><i class="fas fa-file-contract"></i><p>계약 없음</p></div></td></tr>'; return; }
    tbody.innerHTML = list.map(c => '<tr>' +
      '<td class="td-name">'+(c.contract_number||'-')+'</td>' +
      '<td>'+(c.hospital_name||'-')+'</td>' +
      '<td>'+(c.contract_type||'-')+'</td>' +
      '<td>'+(c.commission_rate?(c.commission_rate*100).toFixed(0)+'%':'-')+'</td>' +
      '<td>'+fmtDate(c.start_date)+'</td>' +
      '<td>'+fmtDate(c.end_date)+'</td>' +
      '<td>'+badge(c.status)+'</td>' +
      '<td><div class="action-btns">' +
        (c.status==='draft'?'<button class="btn btn-success btn-sm" onclick="activateContract('+c.id+')"><i class="fas fa-play"></i> 활성화</button>':'') +
        (c.status==='active'?'<button class="btn btn-danger btn-sm" onclick="terminateContract('+c.id+')"><i class="fas fa-stop"></i> 해지</button>':'') +
        '<button class="btn btn-ghost btn-sm" onclick="viewContract('+c.id+')"><i class="fas fa-eye"></i></button>' +
      '</div></td></tr>'
    ).join('');
    document.getElementById('c-footer').innerHTML = '<span style="font-size:13px;color:#64748b">총 '+list.length+'건 / 활성 '+list.filter(c=>c.status==='active').length+'건</span>';
  } catch(e) { toast('계약 목록 로드 실패','error'); }
}

function viewContract(id) {
  const c = allContracts.find(x=>x.id==id);
  if(!c) return;
  document.getElementById('cm-title').textContent = c.contract_number||'계약 상세';
  document.getElementById('cm-body').innerHTML =
    '<div class="form-grid">' +
    '<div class="form-group"><label class="form-label">계약번호</label><div style="padding:9px 14px;background:#f8fafc;border-radius:8px">'+c.contract_number+'</div></div>' +
    '<div class="form-group"><label class="form-label">병원</label><div style="padding:9px 14px;background:#f8fafc;border-radius:8px">'+(c.hospital_name||'-')+'</div></div>' +
    '<div class="form-group"><label class="form-label">계약유형</label><div style="padding:9px 14px;background:#f8fafc;border-radius:8px">'+(c.contract_type||'-')+'</div></div>' +
    '<div class="form-group"><label class="form-label">수수료율</label><div style="padding:9px 14px;background:#f8fafc;border-radius:8px">'+(c.commission_rate?(c.commission_rate*100).toFixed(0)+'%':'-')+'</div></div>' +
    '<div class="form-group"><label class="form-label">시작일</label><div style="padding:9px 14px;background:#f8fafc;border-radius:8px">'+fmtDate(c.start_date)+'</div></div>' +
    '<div class="form-group"><label class="form-label">만료일</label><div style="padding:9px 14px;background:#f8fafc;border-radius:8px">'+fmtDate(c.end_date)+'</div></div>' +
    '<div class="form-group"><label class="form-label">결제조건</label><div style="padding:9px 14px;background:#f8fafc;border-radius:8px">'+(c.payment_terms||'-')+'</div></div>' +
    '<div class="form-group"><label class="form-label">자동갱신</label><div style="padding:9px 14px;background:#f8fafc;border-radius:8px">'+(c.auto_renewal?'예':'아니오')+'</div></div>' +
    '<div class="form-group"><label class="form-label">상태</label><div style="padding:9px 14px">'+badge(c.status)+'</div></div>' +
    '</div>';
  document.getElementById('cm-footer').innerHTML = '<button class="btn btn-secondary" onclick="closeModal(\'contract-modal\')">닫기</button>';
  openModal('contract-modal');
}

function openContractModal() {
  document.getElementById('cm-title').textContent = '신규 계약 생성';
  const hosOpts = allHospitals.map(h=>'<option value="'+h.id+'">'+h.name+'</option>').join('');
  document.getElementById('cm-body').innerHTML =
    '<div class="form-grid">' +
    '<div class="form-group"><label class="form-label">병원 <span>*</span></label><select class="form-input" id="cn-hospital"><option value="">선택</option>'+hosOpts+'</select></div>' +
    '<div class="form-group"><label class="form-label">계약유형</label><select class="form-input" id="cn-type"><option value="standard">Standard</option><option value="premium">Premium</option><option value="exclusive">Exclusive</option></select></div>' +
    '<div class="form-group"><label class="form-label">수수료율 (%)</label><input class="form-input" type="number" id="cn-rate" value="15" min="0" max="50"/></div>' +
    '<div class="form-group"><label class="form-label">결제조건</label><select class="form-input" id="cn-pay"><option value="net30">Net30</option><option value="net60">Net60</option><option value="prepaid">선불</option></select></div>' +
    '<div class="form-group"><label class="form-label">시작일</label><input class="form-input" type="date" id="cn-start"/></div>' +
    '<div class="form-group"><label class="form-label">만료일</label><input class="form-input" type="date" id="cn-end"/></div>' +
    '<div class="form-group"><label class="form-label">자동갱신</label><select class="form-input" id="cn-auto"><option value="1">예</option><option value="0">아니오</option></select></div>' +
    '</div>';
  document.getElementById('cm-footer').innerHTML =
    '<button class="btn btn-secondary" onclick="closeModal(\'contract-modal\')">취소</button>' +
    '<button class="btn btn-primary" onclick="submitContract()"><i class="fas fa-save"></i> 생성</button>';
  openModal('contract-modal');
}

async function submitContract() {
  const hid = document.getElementById('cn-hospital').value;
  if(!hid) { toast('병원을 선택해주세요','error'); return; }
  try {
    await axios.post('/api/contracts', {
      hospital_id:    hid,
      contract_type:  document.getElementById('cn-type').value,
      commission_rate: Number(document.getElementById('cn-rate').value)/100,
      payment_terms:  document.getElementById('cn-pay').value,
      start_date:     document.getElementById('cn-start').value||null,
      end_date:       document.getElementById('cn-end').value||null,
      auto_renewal:   Number(document.getElementById('cn-auto').value),
    });
    toast('계약이 생성되었습니다!');
    closeModal('contract-modal');
    loadContracts();
  } catch(e) { toast(e.response?.data?.error||'생성 실패','error'); }
}

async function activateContract(id) {
  if(!confirm('이 계약을 활성화하시겠습니까?')) return;
  try {
    await axios.patch('/api/contracts/'+id+'/status', {status:'active'});
    toast('계약 활성화 완료!');
    loadContracts();
  } catch(e) { toast('활성화 실패','error'); }
}

async function terminateContract(id) {
  if(!confirm('이 계약을 해지하시겠습니까?')) return;
  try {
    await axios.patch('/api/contracts/'+id+'/status', {status:'terminated'});
    toast('계약 해지 처리됨','info');
    loadContracts();
  } catch(e) { toast('처리 실패','error'); }
}

/* ===== DISTRIBUTIONS ===== */
async function loadChannelFilter() {
  try {
    const res = await axios.get('/api/distributions/channels');
    allChannels = res.data.channels || [];
    const sel = document.getElementById('d-channel');
    if(sel) sel.innerHTML = '<option value="">전체 채널</option>' + allChannels.map(ch=>'<option value="'+ch.id+'">'+ch.name+'</option>').join('');
    // assign modal
    const asel = document.getElementById('assign-channel');
    if(asel) asel.innerHTML = allChannels.map(ch=>'<option value="'+ch.id+'">'+ch.name+'</option>').join('');
  } catch(e) {}
}

async function loadDistributions() {
  const channelId = document.getElementById('d-channel')?.value || '';
  const status    = document.getElementById('d-status')?.value  || '';
  try {
    const params = new URLSearchParams({limit:100});
    if(channelId) params.set('channel_id',channelId);
    if(status)    params.set('status',status);
    const res = await axios.get('/api/distributions?'+params);
    const list = res.data.distributions || [];
    allDistributions = list;
    const tbody = document.getElementById('distributions-tbody');
    if(!list.length) { tbody.innerHTML = '<tr><td colspan="8"><div class="empty-state"><i class="fas fa-store"></i><p>유통 배정 없음</p></div></td></tr>'; return; }
    tbody.innerHTML = list.map(d => '<tr>' +
      '<td class="td-name">'+(d.product_name||'-')+'</td>' +
      '<td>'+(d.channel_name||'-')+'</td>' +
      '<td><span style="font-size:12px;background:#f1f5f9;padding:2px 8px;border-radius:6px">'+(d.channel_type||'-')+'</span></td>' +
      '<td>'+fmtPrice(d.listing_price)+'</td>' +
      '<td>'+(d.auto_assigned?'<span style="color:#10b981"><i class="fas fa-robot"></i> 자동</span>':'<span style="color:#94a3b8">수동</span>')+'</td>' +
      '<td>'+fmtDate(d.created_at)+'</td>' +
      '<td>'+badge(d.status)+'</td>' +
      '<td><div class="action-btns">' +
        (d.status==='pending'?'<button class="btn btn-success btn-sm" onclick="activateDist('+d.id+')"><i class="fas fa-check"></i> 활성화</button>':'') +
        (d.status==='active'?'<button class="btn btn-danger btn-sm" onclick="deactivateDist('+d.id+')"><i class="fas fa-times"></i> 비활성</button>':'') +
      '</div></td></tr>'
    ).join('');
    document.getElementById('d-footer').innerHTML = '<span style="font-size:13px;color:#64748b">총 '+list.length+'건 / 활성 '+list.filter(d=>d.status==='active').length+'건</span>';
  } catch(e) { toast('유통 목록 로드 실패','error'); }
}

async function openAssignModal() {
  if(!allProducts.length) {
    const res = await axios.get('/api/products?limit=100&status=approved');
    allProducts = res.data.products || [];
  }
  if(!allChannels.length) await loadChannelFilter();
  const asel = document.getElementById('assign-product');
  asel.innerHTML = allProducts.map(p=>'<option value="'+p.id+'">'+p.name+'</option>').join('');
  openModal('assign-modal');
}

async function submitAssign() {
  const pid = document.getElementById('assign-product').value;
  const cid = document.getElementById('assign-channel').value;
  if(!pid||!cid) { toast('제품과 채널을 선택해주세요','error'); return; }
  try {
    await axios.post('/api/distributions', {
      product_id: pid, channel_id: cid,
      listing_price: Number(document.getElementById('assign-price').value)||null,
    });
    toast('채널 배정 완료!');
    closeModal('assign-modal');
    loadDistributions();
  } catch(e) { toast(e.response?.data?.error||'배정 실패','error'); }
}

async function activateDist(id) {
  try {
    await axios.patch('/api/distributions/'+id, {status:'active'});
    toast('활성화 완료!');
    loadDistributions();
  } catch(e) { toast('실패','error'); }
}

async function deactivateDist(id) {
  if(!confirm('이 배정을 비활성화하시겠습니까?')) return;
  try {
    await axios.patch('/api/distributions/'+id, {status:'inactive'});
    toast('비활성화됨','info');
    loadDistributions();
  } catch(e) { toast('실패','error'); }
}

/* ===== AUTOMATION ===== */
async function batchAssign() {
  toast('일괄 채널 배정 시작...','info');
  try {
    const res = await axios.post('/api/distributions/auto-assign');
    toast('일괄 배정 완료! '+(res.data.assigned||0)+'건 처리됨');
  } catch(e) { toast(e.response?.data?.error||'실패','error'); }
}

async function batchRenew() {
  toast('만료 계약 갱신 시작...','info');
  try {
    const res = await axios.post('/api/contracts/renew-expired');
    toast('갱신 완료! '+(res.data.renewed||0)+'건 처리됨');
  } catch(e) { toast(e.response?.data?.error||'실패','error'); }
}

/* ===== NOTIFICATIONS ===== */
async function loadNotifications() {
  try {
    const res = await axios.get('/api/hospitals?limit=5&status=pending');
    const hList = res.data.hospitals || [];
    const pRes = await axios.get('/api/products?limit=5&status=pending');
    const pList = pRes.data.products || [];

    const notifs = [
      ...hList.map(h=>({icon:'hospital',color:'blue',title:'병원 입점 신청 대기',desc:h.name+' — 검토가 필요합니다',time:fmtDate(h.created_at)})),
      ...pList.map(p=>({icon:'flask',color:'orange',title:'제품 등록 검토 요청',desc:p.name+' — 승인/거절 처리가 필요합니다',time:fmtDate(p.created_at)})),
    ];

    const el = document.getElementById('notif-list');
    if(!notifs.length) {
      el.innerHTML = '<div class="empty-state"><i class="fas fa-bell-slash"></i><p>처리할 알림이 없습니다</p></div>';
      document.getElementById('notif-dot').style.display = 'none';
      return;
    }
    el.innerHTML = notifs.map(n=>
      '<div class="activity-item"><div class="activity-icon '+n.color+'"><i class="fas fa-'+n.icon+'"></i></div>' +
      '<div class="activity-content"><div class="activity-title">'+n.title+'</div>' +
      '<div class="activity-desc">'+n.desc+'</div>' +
      '<div class="activity-time"><i class="fas fa-clock"></i> '+n.time+'</div></div></div>'
    ).join('');
    document.getElementById('notif-dot').style.display = '';
  } catch(e) {}
}

function markAllRead() {
  document.getElementById('notif-list').innerHTML = '<div class="empty-state"><i class="fas fa-check-circle" style="color:#10b981"></i><p>모든 알림을 읽었습니다</p></div>';
  document.getElementById('notif-dot').style.display = 'none';
  toast('모든 알림을 읽음 처리했습니다');
}

/* ===== INIT ===== */
window.addEventListener('load', () => {
  loadDashboard();
  loadNotifications();
});
</script>
</body>
</html>`;
}
