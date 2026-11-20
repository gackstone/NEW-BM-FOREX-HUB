<?php
/**
 * BM Forex Hub — Admin Indicator Platform Subscribers
 * File: admin/indicator.php
 *
 * Provides indicator subscriber management, access overrides,
 * TradingView username registration/verification, subscription analytics,
 * and data exporting.
 */
require_once __DIR__ . '/config.php';
sb_admin_required();

// Ensure CSRF token exists
if (empty($_SESSION['admin_csrf'])) {
    $_SESSION['admin_csrf'] = bin2hex(random_bytes(32));
}
$csrfToken = $_SESSION['admin_csrf'];
?>
<!DOCTYPE html>
<html lang="en">
<head>
<script>(function(){try{var m=localStorage.getItem('bm_theme')||localStorage.getItem('bmTheme')||localStorage.getItem('theme')||(document.cookie.match(/(?:^|;\s*)bm_theme=([^;]+)/)||[])[1]||'system';var r=m==='system'||!m?(window.matchMedia&&window.matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light'):m;document.documentElement.setAttribute('data-theme',r);document.documentElement.setAttribute('data-theme-mode',m);document.documentElement.classList.toggle('dark',r==='dark');document.documentElement.style.colorScheme=r;}catch(e){}})();</script>
<link rel="stylesheet" href="css/theme-light.css?v=1">
<script src="js/theme.js" defer></script>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>Indicator Subscribers | BM Forex Hub Admin</title>
<link rel="icon" type="image/png" href="BM-ForexHub-Logo-Circle.png">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700;800&family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap">
<link rel="stylesheet" href="css/motion.css?v=<?= file_exists('css/motion.css') ? filemtime('css/motion.css') : 1 ?>">
<link rel="stylesheet" href="css/admin.css?v=<?= filemtime('css/admin.css') ?>">
<link rel="stylesheet" href="css/admin-mobile.css?v=<?= filemtime('css/admin-mobile.css') ?>">

<style>
body{font-family:var(--font-main,'Inter',sans-serif);background:var(--void);color:var(--ink);margin:0;padding:28px 32px;min-height:100vh}
h1{font-family:var(--font-heading,'Plus Jakarta Sans',sans-serif);font-size:1.45rem;font-weight:800;margin:0;color:var(--ink);letter-spacing:-0.01em}
.back-link{color:var(--blue);text-decoration:none;font-family:var(--font-mono);font-size:0.8rem;font-weight:600;display:inline-flex;align-items:center;gap:6px;margin-bottom:20px;transition:color .15s ease}
.back-link:hover{color:var(--blue-hover);text-decoration:underline}
.header-bar{display:flex;align-items:center;justify-content:space-between;margin-bottom:24px;flex-wrap:wrap;gap:14px;}

/* Analytics Cards */
.analytics-grid {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 18px;
  margin-bottom: 26px;
}
@media (max-width: 900px) { .analytics-grid { grid-template-columns: repeat(2, 1fr); } }
@media (max-width: 500px) { .analytics-grid { grid-template-columns: 1fr; } }

.anal-card {
  background: var(--panel);
  border: 1px solid var(--hairline);
  border-radius: var(--radius-md, 16px);
  padding: 22px 20px;
  box-shadow: 0 4px 16px rgba(0,0,0,.15);
  transition: all .2s ease;
}
.anal-card:hover {
  border-color: var(--blue);
  transform: translateY(-2px);
  box-shadow: 0 8px 24px rgba(0,0,0,.25);
}
.anal-card__title { font-family: var(--font-mono); font-size: 0.7rem; color: var(--ink-dim); text-transform: uppercase; font-weight: 600; letter-spacing: 0.08em; }
.anal-card__val { font-size: 1.65rem; font-weight: 800; color: var(--ink); font-family: var(--font-heading,'Plus Jakarta Sans',sans-serif); margin-top: 5px; line-height: 1.1; letter-spacing: -0.01em; }
.anal-card__subtitle { font-family: var(--font-mono); font-size: 0.7rem; color: var(--success); margin-top: 4px; font-weight: 600; }

/* Filter Bar */
.filter-bar {
  display: flex;
  gap: 12px;
  margin-bottom: 22px;
  flex-wrap: wrap;
  align-items: center;
}
.filter-bar input, .filter-bar select {
  height: 42px;
  background: var(--panel-raised);
  border: 1px solid var(--hairline);
  border-radius: var(--radius-sm, 12px);
  color: var(--ink);
  padding: 0 14px;
  font-size: 0.88rem;
  font-family: var(--font-main);
  outline: none;
  box-sizing: border-box;
  transition: all .15s ease;
}
.filter-bar input:focus, .filter-bar select:focus {
  border-color: var(--blue);
  box-shadow: 0 0 0 3px rgba(37,99,235,0.2);
  background: var(--panel);
}
.search-input { width: 280px; }
.plan-select, .status-select { width: 160px; cursor: pointer; }

.export-btn {
  height: 42px;
  background: var(--panel-raised);
  color: var(--ink);
  border: 1px solid var(--hairline);
  padding: 0 18px;
  border-radius: var(--radius-sm, 12px);
  font-weight: 600;
  cursor: pointer;
  font-size: 0.85rem;
  font-family: var(--font-main);
  transition: all .15s ease;
  text-decoration: none;
  display: inline-flex;
  align-items: center;
  gap: 8px;
}
.export-btn:hover { background: var(--panel); border-color: var(--blue); color: var(--blue); }

/* Table styling */
table{width:100%;border-collapse:collapse;background:var(--panel);border:1px solid var(--hairline);border-radius:var(--radius,20px);overflow:hidden;box-shadow:var(--card-shadow);margin-top:12px}
th{text-align:left;font-family:var(--font-mono);font-size:0.7rem;font-weight:600;text-transform:uppercase;color:var(--ink-dim);padding:13px 18px;border-bottom:1px solid var(--hairline);background:var(--panel-raised);letter-spacing:0.08em}
td{padding:14px 18px;border-bottom:1px solid var(--hairline);font-size:0.85rem;color:var(--ink);vertical-align:middle}
tr:hover td{background:rgba(255,255,255,0.02)}
[data-theme="light"] tr:hover td{background:rgba(0,0,0,0.02)}

.user-cell { display: flex; flex-direction: column; gap: 3px; }
.user-cell__name { font-weight: 600; color: var(--ink); font-size: 0.88rem; }
.user-cell__email { font-size: 0.72rem; color: var(--ink-dim); font-family: var(--font-mono,ui-monospace,monospace); }

.plan-badge { display: inline-flex; align-items: center; padding: 4px 10px; border-radius: 20px; font-family: var(--font-mono); font-size: 0.68rem; font-weight: 700; text-transform: uppercase; letter-spacing: 0.05em; border: 1px solid; }
.plan-badge.silver { color: var(--ink-muted); border-color: var(--hairline); background: var(--panel-raised); }
.plan-badge.gold { color: var(--warning); border-color: rgba(245,158,11,.3); background: var(--warning-soft); }
.plan-badge.vip { color: var(--blue); border-color: rgba(37,99,235,.3); background: var(--blue-soft); }

.status-badge { display: inline-flex; align-items: center; padding: 4px 12px; border-radius: 20px; font-family: var(--font-mono); font-size: 0.68rem; font-weight: 600; text-transform: uppercase; letter-spacing: 0.06em; }
.status-badge.active { background: var(--success-soft); border: 1px solid rgba(16,185,129,0.25); color: var(--success); }
.status-badge.expired { background: var(--danger-soft); border: 1px solid rgba(239,68,68,0.25); color: var(--danger); }
.status-badge.pending { background: var(--warning-soft); border: 1px solid rgba(245,158,11,0.25); color: var(--warning); }
.status-badge.cancelled { background: var(--panel-raised); border: 1px solid var(--hairline); color: var(--ink-dim); }

.tv-username-cell { font-family: var(--font-mono,ui-monospace,monospace); font-size: 0.82rem; font-weight: 600; color: var(--ink); }
.tv-username-cell.empty { color: var(--ink-dim); font-style: italic; }

.action-btn{background:var(--panel-raised);border:1px solid var(--hairline);border-radius:var(--radius-xs,8px);color:var(--ink);padding:6px 12px;cursor:pointer;font-size:0.75rem;font-weight:600;margin-right:6px;transition:all .15s ease;}
.action-btn:hover{background:var(--panel);color:var(--blue);border-color:var(--blue)}
.action-btn.danger:hover{background:var(--danger-soft);border-color:var(--danger);color:var(--danger)}
.action-btn.success:hover{background:var(--success-soft);border-color:var(--success);color:var(--success)}

.table-empty{text-align:center;padding:48px 20px;color:var(--ink-dim);font-family:var(--font-mono);font-size:0.85rem}

/* Modal */
.modal-overlay{position:fixed;inset:0;background:rgba(8,10,11,0.85);z-index:500;display:none;align-items:center;justify-content:center;backdrop-filter:blur(8px);-webkit-backdrop-filter:blur(8px);padding:20px}
.modal-overlay.open{display:flex}
.modal{background:var(--panel);border:1px solid var(--hairline);border-radius:var(--radius,20px);padding:32px;width:100%;max-width:480px;box-shadow:0 24px 60px rgba(0,0,0,.5)}
.modal-header{display:flex;align-items:center;justify-content:space-between;margin-bottom:22px}
.modal-header h2{font-family:var(--font-heading,'Plus Jakarta Sans',sans-serif);font-size:1.25rem;font-weight:700;margin:0;color:var(--ink)}
.modal-close{background:var(--panel-raised);border:1px solid var(--hairline);color:var(--ink-dim);width:34px;height:34px;border-radius:50%;display:inline-flex;align-items:center;justify-content:center;font-size:1.25rem;cursor:pointer;line-height:1;transition:all .15s ease}
.modal-close:hover{background:var(--danger-soft);color:var(--danger);border-color:var(--danger)}
.form-group { margin-bottom: 18px; }
.form-group label { display:block; font-family:var(--font-mono); font-size:0.7rem; color:var(--ink-dim); margin-bottom:8px; font-weight:600; text-transform:uppercase; letter-spacing:0.08em; }
.btn-primary { background:var(--blue); color:#fff; border:none; padding:12px; border-radius:8px; font-weight:600; cursor:pointer; width:100%; font-size:0.88rem; transition:background .15s; }
.btn-primary:hover { background:var(--blue-hover); }

.pagination { display:flex; justify-content:center; gap:6px; margin-top:24px; }
.page-btn { background:var(--panel-raised); border:1px solid var(--hairline); border-radius:6px; color:var(--ink); padding:6px 12px; cursor:pointer; font-size:0.78rem; transition:all .15s; }
.page-btn:hover { border-color:var(--blue); }
.page-btn.active { background:var(--blue); border-color:var(--blue); color:#fff; }
</style>
</head>
<body>

<a href="index.php" class="back-link">&larr; Back to Dashboard</a>

<div class="header-bar">
  <div>
    <h1>Indicator Platform Subscriptions</h1>
    <p style="font-size:0.78rem; color:#7f8b99; margin:4px 0 0;">Manage TradingView access grants and monitor subscriber levels.</p>
  </div>
  
  <a href="api/indicator-management.php?action=export_csv" class="export-btn" id="exportBtn">
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M7 10l5 5 5-5M12 15V3"/></svg>
    Export CSV
  </a>
</div>

<!-- Analytics panel -->
<div class="analytics-grid">
  <div class="anal-card">
    <div class="anal-card__title">Total Active Members</div>
    <div class="anal-card__val" id="cntActive">0</div>
    <div class="anal-card__subtitle" id="cntTotal">0 Total registered</div>
  </div>
  <div class="anal-card">
    <div class="anal-card__title">Total Indicator Volume</div>
    <div class="anal-card__val" id="revUSD">$0</div>
    <div class="anal-card__subtitle" id="revKES">KES 0</div>
  </div>
  <div class="anal-card">
    <div class="anal-card__title">Quantum Edge Members</div>
    <div class="anal-card__val" id="cntVip">0</div>
    <div class="anal-card__subtitle">$299 One-Time Access</div>
  </div>
  <div class="anal-card">
    <div class="anal-card__title">Entitlement Type</div>
    <div class="anal-card__val" id="cntGoldSilver" style="font-size:1.15rem;margin-top:6px;">One-Time</div>
    <div class="anal-card__subtitle">Lifetime Algorithm Access</div>
  </div>
</div>

<!-- Filter Bar -->
<div class="filter-bar">
  <input type="text" class="search-input" id="searchInput" placeholder="Search email, name or TV username..." oninput="loadData(1)">
  
  <select class="plan-select" id="planFilter" onchange="loadData(1)">
    <option value="">All Indicator Plans</option>
    <option value="indicator_quantum_edge">BM Quantum Edge ($299 One-Time)</option>
    <option value="indicator_vip">VIP (Legacy)</option>
    <option value="indicator_gold">Gold (Legacy)</option>
    <option value="indicator_silver">Silver (Legacy)</option>
  </select>

  <select class="status-select" id="statusFilter" onchange="loadData(1)">
    <option value="">All Statuses</option>
    <option value="active">Active</option>
    <option value="pending">Pending</option>
    <option value="expired">Expired</option>
    <option value="cancelled">Cancelled</option>
  </select>
</div>

<!-- Subscribers Table -->
<div style="overflow-x:auto;">
  <table>
    <thead>
      <tr>
        <th>Subscriber</th>
        <th>Indicator Plan</th>
        <th>Status</th>
        <th>TradingView Username</th>
        <th>Started At</th>
        <th>Expires At</th>
        <th style="text-align:right;">Actions</th>
      </tr>
    </thead>
    <tbody id="tableBody">
      <tr>
        <td colspan="7" class="table-empty">Loading subscribers...</td>
      </tr>
    </tbody>
  </table>
</div>

<div class="pagination" id="pagination"></div>

<!-- Username Edit Modal -->
<div class="modal-overlay" id="editModal">
  <div class="modal">
    <div class="modal-header">
      <h2>Verify TradingView Access</h2>
      <button class="modal-close" onclick="closeModal()">&times;</button>
    </div>
    <form id="editForm" onsubmit="saveTv(event)">
      <input type="hidden" id="editSubId">
      
      <div class="form-group">
        <label for="modalEmail">Subscriber Email</label>
        <input type="text" id="modalEmail" disabled style="opacity:0.6;">
      </div>

      <div class="form-group">
        <label for="modalTvUser">TradingView Username</label>
        <input type="text" id="modalTvUser" placeholder="e.g. tradingstar_12" required autocomplete="off">
      </div>

      <div class="form-group" style="display:flex; align-items:center; gap:8px;">
        <input type="checkbox" id="modalVerified" style="width:auto; cursor:pointer;">
        <label for="modalVerified" style="margin-bottom:0; cursor:pointer;">Access Granted in TradingView</label>
      </div>

      <button type="submit" class="btn-primary">Update TV Settings</button>
    </form>
  </div>
</div>

<script>
var CSRF = '<?= $csrfToken ?>';
var API_URL = 'api/indicator-management.php';
var state = { page: 1, limit: 25 };

async function loadAnalytics() {
  try {
    var resp = await fetch(API_URL + '?action=analytics');
    var data = await resp.json();
    
    document.getElementById('cntActive').textContent = data.active;
    document.getElementById('cntTotal').textContent = data.total + ' Total registered';
    document.getElementById('revUSD').textContent = '$' + data.total_revenue_usd.toLocaleString(undefined, {minimumFractionDigits: 0});
    document.getElementById('revKES').textContent = 'KES ' + data.total_revenue_kes.toLocaleString(undefined, {minimumFractionDigits: 0});
    
    var byPlan = data.by_plan || {};
    var vipCount = byPlan.indicator_vip ? byPlan.indicator_vip.active : 0;
    var goldCount = byPlan.indicator_gold ? byPlan.indicator_gold.active : 0;
    var silverCount = byPlan.indicator_silver ? byPlan.indicator_silver.active : 0;
    
    document.getElementById('cntVip').textContent = vipCount;
    document.getElementById('cntGoldSilver').textContent = goldCount + ' / ' + silverCount;
  } catch(e) {
    console.error('Analytics load error:', e);
  }
}

async function loadData(page) {
  state.page = page || state.page;
  var search = document.getElementById('searchInput').value;
  var plan = document.getElementById('planFilter').value;
  var status = document.getElementById('statusFilter').value;

  var url = API_URL + '?action=list&page=' + state.page + '&per_page=' + state.limit;
  if (search) url += '&search=' + encodeURIComponent(search);
  if (plan)   url += '&plan=' + encodeURIComponent(plan);
  if (status) url += '&status=' + encodeURIComponent(status);

  try {
    var resp = await fetch(url);
    var res = await resp.json();
    
    var tbody = document.getElementById('tableBody');
    if (!res.data || res.data.length === 0) {
      tbody.innerHTML = '<tr><td colspan="7" class="table-empty">No indicator subscribers found.</td></tr>';
      document.getElementById('pagination').innerHTML = '';
      return;
    }

    var html = '';
    res.data.forEach(function(item) {
      var planClass = item.plan_key.replace('indicator_', '');
      var starts = item.started_at ? new Date(item.started_at).toLocaleDateString('en-GB') : '--';
      var expires = item.expires_at ? new Date(item.expires_at).toLocaleDateString('en-GB') : '--';
      var tvUser = item.tradingview_username ? '@' + esc(item.tradingview_username) : 'Not Linked';
      var tvClass = item.tradingview_username ? 'tv-username-cell' : 'tv-username-cell empty';
      
      var tvBadge = '';
      if (item.tradingview_username) {
        tvBadge = item.tv_username_verified 
          ? '<span class="status-label verified" style="margin-left:4px;">Verified</span>' 
          : '<span class="status-label pending" style="margin-left:4px;">Pending Sync</span>';
      }

      // Action buttons
      var accessBtn = '';
      if (item.status === 'active' && item.indicator_access) {
        accessBtn = '<button class="action-btn danger" onclick="revokeAccess(\'' + item.id + '\')">Revoke Access</button>';
      } else {
        accessBtn = '<button class="action-btn success" onclick="grantAccess(\'' + item.id + '\')">Grant Access</button>';
      }

      html += '<tr>' +
        '<td><div class="user-cell">' +
          '<span class="user-cell__name">' + esc(item.user_name || 'No Name') + '</span>' +
          '<span class="user-cell__email">' + esc(item.user_email) + '</span>' +
        '</div></td>' +
        '<td><span class="plan-badge ' + planClass + '">' + esc(item.plan_name) + '</span></td>' +
        '<td><span class="status-badge ' + item.status + '">' + item.status + '</span></td>' +
        '<td><div style="display:flex; align-items:center;"><span class="' + tvClass + '">' + tvUser + '</span>' + tvBadge + '</div></td>' +
        '<td>' + starts + '</td>' +
        '<td>' + expires + '</td>' +
        '<td style="text-align:right;">' +
          '<button class="action-btn" onclick="openEditModal(\'' + item.id + '\', \'' + esc(item.user_email) + '\', \'' + esc(item.tradingview_username || '') + '\', ' + (item.tv_username_verified ? 1 : 0) + ')">Manage TV</button>' +
          accessBtn +
        '</td>' +
      '</tr>';
    });

    tbody.innerHTML = html;
    renderPagination(res.pages, res.page);
  } catch(e) {
    console.error('Subscribers table load error:', e);
  }
}

function renderPagination(totalPages, currentPage) {
  var pagDiv = document.getElementById('pagination');
  if (totalPages <= 1) { pagDiv.innerHTML = ''; return; }
  
  var html = '';
  for (var i = 1; i <= totalPages; i++) {
    var active = (i === currentPage) ? 'active' : '';
    html += '<button class="page-btn ' + active + '" onclick="loadData(' + i + ')">' + i + '</button>';
  }
  pagDiv.innerHTML = html;
}

// ── CRUD Actions ─────────────────────────────────────────────────────

async function grantAccess(subId) {
  if (!confirm('Are you sure you want to manually grant indicator access for this subscriber?')) return;
  try {
    var resp = await fetch(API_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'grant', subscription_id: subId, csrf_token: CSRF })
    });
    var d = await resp.json();
    if (d.ok) {
      loadData();
      loadAnalytics();
    } else {
      alert(d.error || 'Failed to grant access');
    }
  } catch(e) {
    alert('Network error occurred.');
  }
}

async function revokeAccess(subId) {
  if (!confirm('Are you sure you want to manually revoke indicator access? The user dashboard will be locked immediately.')) return;
  try {
    var resp = await fetch(API_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'revoke', subscription_id: subId, csrf_token: CSRF })
    });
    var d = await resp.json();
    if (d.ok) {
      loadData();
      loadAnalytics();
    } else {
      alert(d.error || 'Failed to revoke access');
    }
  } catch(e) {
    alert('Network error occurred.');
  }
}

function openEditModal(subId, email, tvUsername, verified) {
  document.getElementById('editSubId').value = subId;
  document.getElementById('modalEmail').value = email;
  document.getElementById('modalTvUser').value = tvUsername;
  document.getElementById('modalVerified').checked = !!verified;
  document.getElementById('editModal').classList.add('open');
}

function closeModal() {
  document.getElementById('editModal').classList.remove('open');
}

async function saveTv(e) {
  e.preventDefault();
  var subId = document.getElementById('editSubId').value;
  var tvUser = document.getElementById('modalTvUser').value.trim();
  var verified = document.getElementById('modalVerified').checked;

  try {
    var resp = await fetch(API_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'update_tv',
        subscription_id: subId,
        tradingview_username: tvUser,
        verified: verified,
        csrf_token: CSRF
      })
    });
    var d = await resp.json();
    if (d.ok) {
      closeModal();
      loadData();
    } else {
      alert(d.error || 'Failed to update settings');
    }
  } catch(e) {
    alert('Network error occurred.');
  }
}

function esc(s) {
  var d = document.createElement('div');
  d.textContent = s || '';
  return d.innerHTML;
}

// Initial triggers
loadAnalytics();
loadData(1);
</script>

</body>
</html>
