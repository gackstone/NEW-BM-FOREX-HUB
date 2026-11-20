<?php
require_once __DIR__ . '/config.php';
sb_admin_required();
?>
<!DOCTYPE html>
<html lang="en">
<head>
<script>(function(){try{var m=localStorage.getItem('bm_theme')||localStorage.getItem('bmTheme')||localStorage.getItem('theme')||(document.cookie.match(/(?:^|;\s*)bm_theme=([^;]+)/)||[])[1]||'system';var r=m==='system'||!m?(window.matchMedia&&window.matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light'):m;document.documentElement.setAttribute('data-theme',r);document.documentElement.setAttribute('data-theme-mode',m);document.documentElement.classList.toggle('dark',r==='dark');document.documentElement.style.colorScheme=r;}catch(e){}})();</script>
<link rel="stylesheet" href="css/theme-light.css?v=1">
<script src="js/theme.js" defer></script>
<meta charset="UTF-8">
<title>Crypto Management | BM Forex Hub Admin</title>
<link rel="icon" type="image/png" href="BM-ForexHub-Logo-Circle.png">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700;800&family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap">
<link rel="stylesheet" href="css/motion.css?v=<?= file_exists('css/motion.css') ? filemtime('css/motion.css') : 1 ?>">
<link rel="stylesheet" href="css/admin.css?v=<?= filemtime('css/admin.css') ?>">
<link rel="stylesheet" href="css/admin-mobile.css?v=<?= filemtime('css/admin-mobile.css') ?>">
<style>
  body{background:var(--void);color:var(--ink);font-family:var(--font-main,'Inter',sans-serif);margin:0;padding:28px 32px;min-height:100vh}
  h1{font-family:var(--font-heading,'Plus Jakarta Sans',sans-serif);font-size:1.45rem;font-weight:800;letter-spacing:-0.01em;margin-bottom:6px;color:var(--ink)}
  p.sub{color:var(--ink-muted);font-size:0.85rem;margin-top:0;margin-bottom:24px}
  .card{background:var(--panel);border:1px solid var(--hairline);border-radius:var(--radius,20px);padding:26px;margin-bottom:24px;box-shadow:var(--card-shadow)}
  h3{font-family:var(--font-heading,'Plus Jakarta Sans',sans-serif);font-size:1.15rem;font-weight:700;color:var(--ink);margin:0 0 8px 0}
  table{width:100%;border-collapse:collapse;font-size:0.85rem;margin-top:14px}
  th,td{text-align:left;padding:12px 14px;border-bottom:1px solid var(--hairline);vertical-align:middle}
  th{color:var(--ink-dim);font-weight:600;text-transform:uppercase;font-size:0.7rem;font-family:var(--font-mono);letter-spacing:0.08em;background:var(--panel-raised)}
  td{color:var(--ink)}
  tr:hover td{background:rgba(255,255,255,0.02)}
  .badge{display:inline-flex;align-items:center;padding:4px 12px;border-radius:20px;font-size:0.7rem;font-family:var(--font-mono);font-weight:600;text-transform:uppercase;letter-spacing:0.05em}
  .b-completed{background:var(--success-soft);border:1px solid rgba(16,185,129,0.25);color:var(--success)}
  .b-pending{background:var(--blue-soft);border:1px solid rgba(37,99,235,0.25);color:var(--blue)}
  .b-failed{background:var(--danger-soft);border:1px solid rgba(239,68,68,0.25);color:var(--danger)}
  .b-other{background:var(--panel-raised);border:1px solid var(--hairline);color:var(--ink-dim)}
  label{display:flex;align-items:center;gap:8px;font-size:0.85rem;padding:6px 0;color:var(--ink);cursor:pointer}
  a.back{color:var(--blue);text-decoration:none;font-family:var(--font-mono);font-size:0.8rem;font-weight:600;display:inline-flex;align-items:center;gap:6px;margin-bottom:20px;transition:color .15s ease}
  a.back:hover{color:var(--blue-hover);text-decoration:underline}
</style>
</head>
<body>
<a class="back" href="index.php">&larr; Back to Admin Dashboard</a>
<h1>Crypto Buy/Sell Management</h1>
<p class="sub">Manage enabled assets and monitor crypto transactions. Fees are configured via server .env.</p>

<div class="card" id="capabilityCard">
  <h3 style="margin-top:0">Settlement Capability</h3>
  <p class="sub" id="capabilitySummary">Loading…</p>
  <table id="capabilityTable"><thead><tr><th>Provider</th><th>Capability</th><th>Status</th></tr></thead><tbody></tbody></table>
</div>

<div class="card">
  <h3 style="margin-top:0">Asset Configuration</h3>
  <table id="assetTable"><thead><tr><th>Symbol</th><th>Name</th><th>Enabled</th><th>Buy</th><th>Sell</th></tr></thead><tbody></tbody></table>
</div>

<div class="card">
  <h3 style="margin-top:0">Recent Crypto Transactions</h3>
  <table id="txnTable">
    <thead><tr><th>Date</th><th>Reference</th><th>Type</th><th>Crypto</th><th>Network</th><th>Fiat</th><th>Crypto Amt</th><th>Status</th><th>Note</th></tr></thead>
    <tbody></tbody>
  </table>
</div>

<script>
function badgeClass(status){
  if(status==='COMPLETED') return 'b-completed';
  if(status==='FAILED'||status==='CANCELLED') return 'b-failed';
  if(status==='PENDING_PAYMENT'||status==='PAYMENT_PROCESSING'||status==='PAYMENT_CONFIRMED'||status==='SETTLEMENT_PENDING') return 'b-pending';
  return 'b-other';
}

async function loadAssets(){
  const res = await fetch('api/crypto.php?action=asset_config');
  const data = await res.json();
  const tbody = document.querySelector('#assetTable tbody');
  tbody.innerHTML = '';
  (data.assets||[]).forEach(a=>{
    const tr = document.createElement('tr');
    tr.innerHTML = `<td>${a.symbol}</td><td data-label="Name">${a.name}</td>
      <td data-label="Enabled"><input type="checkbox" data-symbol="${a.symbol}" data-field="enabled" ${a.enabled?'checked':''}></td>
      <td data-label="Buy"><input type="checkbox" data-symbol="${a.symbol}" data-field="buy_enabled" ${a.buy_enabled?'checked':''}></td>
      <td data-label="Sell"><input type="checkbox" data-symbol="${a.symbol}" data-field="sell_enabled" ${a.sell_enabled?'checked':''}></td>`;
    tbody.appendChild(tr);
  });
  tbody.querySelectorAll('input[type=checkbox]').forEach(cb=>{
    cb.addEventListener('change', async ()=>{
      await fetch('api/crypto.php', {method:'POST', headers:{'Content-Type':'application/json'},
        body: JSON.stringify({action:'update_asset', symbol:cb.dataset.symbol, [cb.dataset.field]: cb.checked})});
    });
  });
}

async function loadTransactions(){
  const res = await fetch('api/crypto.php?action=transactions&limit=50');
  const data = await res.json();
  const tbody = document.querySelector('#txnTable tbody');
  tbody.innerHTML = '';
  (data.transactions||[]).forEach(t=>{
    const tr = document.createElement('tr');
    const date = new Date(t.created_at).toLocaleString();
    const note = t.failure_reason || t.blockchain_tx_hash || '';
    tr.innerHTML = `<td>${date}</td><td data-label="Reference">${t.transaction_reference}</td><td data-label="Type">${t.type}</td>
      <td data-label="Crypto">${t.crypto_symbol}</td><td data-label="Network">${t.network || '—'}</td><td data-label="Fiat">${t.fiat_currency} ${Number(t.fiat_amount).toLocaleString()}</td>
      <td data-label="Crypto Amt">${Number(t.crypto_amount).toFixed(6)}</td>
      <td data-label="Status"><span class="badge ${badgeClass(t.status)}">${t.status}</span></td>
      <td data-label="Note" style="max-width:220px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap" title="${note}">${note}</td>`;
    tbody.appendChild(tr);
  });
}

async function loadCapability(){
  const res = await fetch('api/crypto-capability.php');
  const data = await res.json();
  document.querySelector('#capabilitySummary').textContent = data.summary || 'Unknown';
  const tbody = document.querySelector('#capabilityTable tbody');
  tbody.innerHTML = '';
  const providers = data.providers || {};
  Object.entries(providers).forEach(([providerName, providerData]) => {
    Object.entries(providerData.capabilities || {}).forEach(([name, enabled]) => {
      const tr = document.createElement('tr');
      tr.innerHTML = `<td>${providerName}</td><td data-label="Capability">${name.replace(/_/g,' ')}</td>
        <td data-label="Status"><span class="badge ${enabled ? 'b-completed' : 'b-pending'}">${enabled ? 'Enabled' : 'Not available'}</span></td>`;
      tbody.appendChild(tr);
    });
  });
}

loadCapability();
loadAssets();
loadTransactions();
</script>
<script src="js/motion.js" defer></script>
</body>
</html>
