<?php require_once __DIR__ . '/config.php'; sb_admin_required(); ?>
<!DOCTYPE html>
<html lang="en">
<head>
<script>(function(){try{var m=localStorage.getItem('bm_theme')||localStorage.getItem('bmTheme')||localStorage.getItem('theme')||(document.cookie.match(/(?:^|;\s*)bm_theme=([^;]+)/)||[])[1]||'system';var r=m==='system'||!m?(window.matchMedia&&window.matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light'):m;document.documentElement.setAttribute('data-theme',r);document.documentElement.setAttribute('data-theme-mode',m);document.documentElement.classList.toggle('dark',r==='dark');document.documentElement.style.colorScheme=r;}catch(e){}})();</script>
<link rel="stylesheet" href="css/theme-light.css?v=1">
<script src="js/theme.js" defer></script>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>Promotions | BM Forex Hub Admin</title>
<link rel="icon" type="image/png" href="BM-ForexHub-Logo-Circle.png">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700;800&family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap">
<link rel="stylesheet" href="css/motion.css?v=<?= file_exists('css/motion.css') ? filemtime('css/motion.css') : 1 ?>">
<link rel="stylesheet" href="css/admin.css?v=<?= filemtime('css/admin.css') ?>">
<link rel="stylesheet" href="css/admin-mobile.css?v=<?= filemtime('css/admin-mobile.css') ?>">
<style>
body{font-family:var(--font-main,'Inter',sans-serif);background:var(--void);color:var(--ink);margin:0;padding:28px 32px;min-height:100vh}
h1{font-family:var(--font-heading,'Plus Jakarta Sans',sans-serif);font-size:1.45rem;font-weight:800;color:var(--ink);margin:0;letter-spacing:-0.01em}
.back-link{color:var(--blue);text-decoration:none;font-family:var(--font-mono);font-size:0.8rem;font-weight:600;display:inline-flex;align-items:center;gap:6px;margin-bottom:20px;transition:color .15s ease}
.back-link:hover{color:var(--blue-hover);text-decoration:underline}
.header-bar{display:flex;align-items:center;justify-content:space-between;margin-bottom:24px;flex-wrap:wrap;gap:14px}
.add-btn{background:var(--blue);color:#fff;border:none;height:42px;padding:0 20px;border-radius:var(--radius-sm,12px);font-family:var(--font-main);font-weight:700;font-size:0.88rem;cursor:pointer;transition:all .15s ease;box-shadow:0 2px 6px rgba(37,99,235,0.25);display:inline-flex;align-items:center;gap:6px}
.add-btn:hover{background:var(--blue-hover);transform:translateY(-1px);box-shadow:0 4px 12px rgba(37,99,235,0.35)}
.search-box{display:flex;gap:10px;align-items:center;height:42px;background:var(--panel-raised);border:1px solid var(--hairline);border-radius:var(--radius-sm,12px);padding:0 14px;width:fit-content;margin-bottom:22px;transition:all .15s ease}
.search-box:focus-within{border-color:var(--blue);box-shadow:0 0 0 3px rgba(37,99,235,0.2);background:var(--panel)}
.search-box input{width:260px;background:none;border:none;outline:none;color:var(--ink);font-size:0.85rem;font-family:var(--font-main)}
.search-box input::placeholder{color:var(--ink-dim)}
table{width:100%;border-collapse:collapse;background:var(--panel);border:1px solid var(--hairline);border-radius:var(--radius,20px);overflow:hidden;box-shadow:var(--card-shadow)}
th{text-align:left;font-family:var(--font-mono);font-size:0.7rem;font-weight:600;text-transform:uppercase;color:var(--ink-dim);padding:13px 18px;border-bottom:1px solid var(--hairline);background:var(--panel-raised);letter-spacing:0.08em}
td{padding:14px 18px;border-bottom:1px solid var(--hairline);font-size:0.85rem;color:var(--ink);vertical-align:middle}
tr:hover td{background:rgba(255,255,255,0.02)}
[data-theme="light"] tr:hover td{background:rgba(0,0,0,0.02)}
.action-btn{background:var(--panel-raised);border:1px solid var(--hairline);border-radius:var(--radius-xs,8px);color:var(--ink);padding:6px 12px;cursor:pointer;font-size:0.75rem;font-weight:600;margin-right:6px;transition:all .15s ease}
.action-btn:hover{background:var(--panel);color:var(--blue);border-color:var(--blue)}
.action-btn.danger:hover{background:var(--danger-soft);border-color:var(--danger);color:var(--danger)}
.status-badge{display:inline-flex;align-items:center;padding:4px 12px;border-radius:20px;font-family:var(--font-mono);font-size:0.68rem;font-weight:600;text-transform:uppercase;letter-spacing:0.06em}
.status-badge.active{background:var(--success-soft);border:1px solid rgba(16,185,129,0.25);color:var(--success)}
.status-badge.inactive{background:var(--panel-raised);border:1px solid var(--hairline);color:var(--ink-dim)}
.status-badge.expired{background:var(--danger-soft);border:1px solid rgba(239,68,68,0.25);color:var(--danger)}
.modal-overlay{position:fixed;inset:0;background:rgba(8,10,11,0.85);z-index:500;display:none;align-items:center;justify-content:center;backdrop-filter:blur(8px);-webkit-backdrop-filter:blur(8px);padding:20px}
.modal-overlay.open{display:flex}
.modal{background:var(--panel);border:1px solid var(--hairline);border-radius:var(--radius,20px);padding:32px;width:100%;max-width:560px;max-height:90vh;overflow-y:auto;box-shadow:0 24px 60px rgba(0,0,0,0.5)}
.modal-header{display:flex;align-items:center;justify-content:space-between;margin-bottom:22px}
.modal-header h2{font-family:var(--font-heading,'Plus Jakarta Sans',sans-serif);font-size:1.25rem;font-weight:700;margin:0;color:var(--ink)}
.modal-close{background:var(--panel-raised);border:1px solid var(--hairline);color:var(--ink-dim);width:34px;height:34px;border-radius:50%;display:inline-flex;align-items:center;justify-content:center;font-size:1.25rem;cursor:pointer;line-height:1;transition:all .15s ease}
.modal-close:hover{background:var(--danger-soft);color:var(--danger);border-color:var(--danger)}
.form-group{margin-bottom:18px}
.form-group label{display:block;font-family:var(--font-mono);font-size:0.7rem;font-weight:600;color:var(--ink-dim);margin-bottom:8px;text-transform:uppercase;letter-spacing:0.08em}
input,select,textarea{width:100%;padding:11px 14px;background:var(--panel-raised);border:1px solid var(--hairline);border-radius:var(--radius-sm,12px);color:var(--ink);font-size:0.88rem;font-family:var(--font-main);outline:none;box-sizing:border-box;transition:all .15s ease}
input:focus,select:focus,textarea:focus{border-color:var(--blue);box-shadow:0 0 0 3px rgba(37,99,235,0.2);background:var(--panel)}
.btn-primary{background:var(--blue);color:#fff;border:none;height:46px;padding:0 24px;border-radius:var(--radius-sm,12px);font-family:var(--font-main);font-weight:700;cursor:pointer;width:100%;font-size:0.88rem;transition:all .15s ease;box-shadow:0 2px 6px rgba(37,99,235,0.25);margin-top:10px}
.btn-primary:hover{background:var(--blue-hover);transform:translateY(-1px);box-shadow:0 4px 12px rgba(37,99,235,0.35)}
.table-empty{text-align:center;padding:48px 20px;color:var(--ink-dim);font-family:var(--font-mono);font-size:0.85rem}
@media(max-width:640px){body{padding:16px}table{font-size:0.78rem}th,td{padding:8px 10px}.search-box input{width:100%}}
</style>
</head>
<body>
<a href="index.php" class="back-link">&larr; Back to Dashboard</a>
<div class="header-bar">
  <h1>Promotions</h1>
  <button class="add-btn" onclick="openModal()">+ Add Promotion</button>
</div>
<div class="search-box" style="margin-bottom:16px">
  <input type="text" id="searchInput" placeholder="Search promotions..." oninput="loadData()">
</div>
<table>
  <thead><tr><th>Title</th><th>Status</th><th>Start</th><th>End</th><th>Actions</th></tr></thead>
  <tbody id="tableBody"><tr><td colspan="5" class="table-empty">Loading...</td></tr></tbody>
</table>

<div class="modal-overlay" id="modal">
  <div class="modal">
    <div class="modal-header">
      <h2 id="modalTitle">Add Promotion</h2>
      <button class="modal-close" onclick="closeModal()">&times;</button>
    </div>
    <form onsubmit="save(event)">
      <input type="hidden" id="editId">
      <div class="form-group"><label>Title</label><input type="text" id="fTitle" required></div>
      <div class="form-group"><label>Description</label><textarea id="fDesc" style="min-height:60px"></textarea></div>
      <div class="form-group"><label>Banner Image URL</label><input type="text" id="fBanner" placeholder="https://..."></div>
      <div class="form-group"><label>Button Text</label><input type="text" id="fBtn" placeholder="e.g. Learn More"></div>
      <div class="form-group"><label>Link URL</label><input type="text" id="fLink" placeholder="https://..."></div>
      <div class="form-group"><label>Status</label><select id="fStatus"><option value="active">Active</option><option value="inactive">Inactive</option></select></div>
      <div class="form-group"><label>Start Date</label><input type="date" id="fStart"></div>
      <div class="form-group"><label>End Date</label><input type="date" id="fEnd"></div>
      <button type="submit" class="btn-primary" id="saveBtn">Save Promotion</button>
    </form>
  </div>
</div>

<script>
var API = 'api/promotions.php';
function loadData() {
  var s = document.getElementById('searchInput').value;
  fetch(API + (s ? '?search=' + encodeURIComponent(s) : ''))
    .then(function(r){return r.json()}).then(function(d){
      var tbody = document.getElementById('tableBody');
      if (!d.data || !d.data.length) { tbody.innerHTML = '<tr><td colspan="5" class="table-empty">No promotions found.</td></tr>'; return; }
      var html = '';
      d.data.forEach(function(p){
        var start = p.start_date ? new Date(p.start_date).toLocaleDateString('en-GB') : '--';
        var end = p.end_date ? new Date(p.end_date).toLocaleDateString('en-GB') : '--';
        html += '<tr><td><strong>' + esc(p.title) + '</strong></td><td data-label="Status"><span class="status-badge ' + p.status + '">' + p.status + '</span></td><td data-label="Start">' + start + '</td><td data-label="End">' + end + '</td><td data-label="Actions"><button class="action-btn" onclick="editPromo(\'' + p.id + '\')">Edit</button><button class="action-btn danger" onclick="delPromo(\'' + p.id + '\')">Delete</button></td></tr>';
      });
      tbody.innerHTML = html;
    });
}
function esc(s){return (s||'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');}
function openModal(data) {
  document.getElementById('modalTitle').textContent = data ? 'Edit Promotion' : 'Add Promotion';
  document.getElementById('editId').value = data ? data.id : '';
  document.getElementById('fTitle').value = data ? (data.title||'') : '';
  document.getElementById('fDesc').value = data ? (data.description||'') : '';
  document.getElementById('fBanner').value = data ? (data.banner||'') : '';
  document.getElementById('fBtn').value = data ? (data.button_text||'') : '';
  document.getElementById('fLink').value = data ? (data.link||'') : '';
  document.getElementById('fStatus').value = data ? (data.status||'active') : 'active';
  document.getElementById('fStart').value = data && data.start_date ? data.start_date.slice(0,10) : '';
  document.getElementById('fEnd').value = data && data.end_date ? data.end_date.slice(0,10) : '';
  document.getElementById('saveBtn').textContent = data ? 'Update Promotion' : 'Save Promotion';
  document.getElementById('modal').classList.add('open');
}
function closeModal() { document.getElementById('modal').classList.remove('open'); }
function save(e) {
  e.preventDefault();
  var body = {
    title: document.getElementById('fTitle').value,
    description: document.getElementById('fDesc').value,
    banner: document.getElementById('fBanner').value,
    button_text: document.getElementById('fBtn').value,
    link: document.getElementById('fLink').value,
    status: document.getElementById('fStatus').value,
    start_date: document.getElementById('fStart').value || null,
    end_date: document.getElementById('fEnd').value || null
  };
  var id = document.getElementById('editId').value;
  var url = API;
  var method = 'POST';
  if (id) { body.id = id; method = 'PATCH'; }
  fetch(url, {method:method, headers:{'Content-Type':'application/json'}, body:JSON.stringify(body)})
    .then(function(r){return r.json()}).then(function(d){
      if (d.success) { closeModal(); loadData(); } else alert(d.error||'Failed.');
    });
}
function editPromo(id) {
  fetch(API).then(function(r){return r.json()}).then(function(d){
    if (!d.data) return;
    var item = d.data.find(function(p){return p.id===id});
    if (item) openModal(item);
  });
}
function delPromo(id) {
  if (!confirm('Delete this promotion?')) return;
  fetch(API + '?id=' + id, {method:'DELETE'}).then(function(r){return r.json()}).then(function(d){
    if (d.success) loadData(); else alert(d.error||'Failed.');
  });
}
loadData();
document.getElementById('modal').addEventListener('click', function(e){if(e.target===this)closeModal();});
</script>
<script src="js/motion.js" defer></script>
</body>
</html>
