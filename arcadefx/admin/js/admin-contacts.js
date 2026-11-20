/* ============================================================
   BM Forex Hub — Admin Contacts Directory JS
   ============================================================ */
(function(){
  'use strict';

  /* ── Select All Checkbox ── */
  var masterChk = document.getElementById('contactsMasterChk');
  if (masterChk) {
    masterChk.addEventListener('change', function(){
      var checked = this.checked;
      document.querySelectorAll('.contact-chk').forEach(function(c){ c.checked = checked; });
      updateBulkBar();
    });
  }
  document.addEventListener('change', function(e){
    if (e.target.classList.contains('contact-chk')) updateBulkBar();
  });
  function updateBulkBar() {
    var selected = document.querySelectorAll('.contact-chk:checked');
    var bar = document.getElementById('contactsBulkBar');
    var count = document.getElementById('contactsBulkCount');
    if (bar) bar.style.display = selected.length > 0 ? 'flex' : 'none';
    if (count) count.textContent = selected.length + ' Users Selected';
  }

  /* ── Export Contacts ── */
  var exportBtn = document.getElementById('contactsTriggerExportBtn');
  if (exportBtn) {
    exportBtn.addEventListener('click', function(){
      var count = document.querySelectorAll('.contact-chk:checked').length || 0;
      document.getElementById('exportRecordCount').textContent = count || 'all';
      openModal('contactsExportModal');
    });
  }

  var executeExportBtn = document.getElementById('executeExportBtn');
  if (executeExportBtn) {
    executeExportBtn.addEventListener('click', function(){
      var format = document.getElementById('exportFormatSelect').value;
      var fields = [];
      document.querySelectorAll('.export-field-chk:checked').forEach(function(f){ fields.push(f.value); });
      if (!fields.length) { alert('Please select at least one field.'); return; }
      // Get selected contacts or all
      var selectedIds = [];
      document.querySelectorAll('.contact-chk:checked').forEach(function(c){ selectedIds.push(c.value); });
      alert('Export feature requires a server endpoint. Format: ' + format + ', Fields: ' + fields.join(', '));
      closeModal('contactsExportModal');
    });
  }

  /* ── Audit Logs ── */
  var auditBtn = document.getElementById('contactsAuditBtn');
  if (auditBtn) {
    auditBtn.addEventListener('click', function(){
      openModal('contactsAuditModal');
      // Load audit logs from actual audit_logs table
      var SB_URL = 'https://rmnudqejyrrklltodiaf.supabase.co';
      var SB_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InJtbnVkcWVqeXJya2xsdG9kaWFmIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTAzNTQyOTYsImV4cCI6MjEwNTkzMDI5Nn0.2Tg6KzAFA7gnQ09tQPhz_lES4X5by09-n3G1PePXId8';
      fetch(SB_URL + '/rest/v1/audit_logs?select=*&order=created_at.desc&limit=50', {
        headers: { 'apikey': SB_KEY, 'Authorization': 'Bearer ' + SB_KEY }
      }).then(function(r){ return r.json(); }).then(function(data){
        var tbody = document.getElementById('auditLogsTableBody');
        if (!Array.isArray(data) || !data.length) { tbody.innerHTML = '<tr><td colspan="5" class="table-empty">No audit logs found.</td></tr>'; return; }
        tbody.innerHTML = data.map(function(l){
          var detailsStr = '';
          try {
            detailsStr = typeof l.details_json === 'string' ? l.details_json : JSON.stringify(l.details_json || {});
          } catch(e) { detailsStr = String(l.details_json || '--'); }
          return '<tr>'
            + '<td data-label="User">' + esc(l.user_id ? (l.user_id.substring(0, 16) + '...') : (l.admin_user || '--')) + '</td>'
            + '<td data-label="Action">' + esc(l.action || '--') + '</td>'
            + '<td data-label="Details" style="font-size:0.75rem;max-width:240px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">' + esc(detailsStr) + '</td>'
            + '<td data-label="IP">' + esc(l.ip_address || '--') + '</td>'
            + '<td data-label="Time">' + (l.created_at ? new Date(l.created_at).toLocaleString() : '--') + '</td>'
            + '</tr>';
        }).join('');
      }).catch(function(){});
    });
  }

  function esc(s){ return (s||'').toString().replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;'); }

})();
