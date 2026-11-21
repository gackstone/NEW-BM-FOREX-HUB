/* ============================================================
   BM Forex Hub — Admin AI Knowledge Base / Settings JS
   ============================================================ */
(function(){
  'use strict';

  var runtimeCfg = (typeof window !== 'undefined' && window.BM_ADMIN_CONFIG) ? window.BM_ADMIN_CONFIG : {};
  var SB_URL = runtimeCfg.SUPABASE_URL || 'https://rmnudqejyrrklltodiaf.supabase.co';
  var SB_KEY = runtimeCfg.SUPABASE_ANON_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InJtbnVkcWVqeXJya2xsdG9kaWFmIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTAzNTQyOTYsImV4cCI6MjEwNTkzMDI5Nn0.2Tg6KzAFA7gnQ09tQPhz_lES4X5by09-n3G1PePXId8';

  function getAuthBearer() {
    if (window.BMAdminData && typeof window.BMAdminData.getAuthBearer === 'function') {
      return window.BMAdminData.getAuthBearer();
    }
    var token = sessionStorage.getItem('bm_admin_token');
    if (!token) {
      try {
        var sess = JSON.parse(localStorage.getItem('bm_admin_session') || '{}');
        if (sess && sess.token) token = sess.token;
      } catch(e) {}
    }
    return token ? ('Bearer ' + token) : ('Bearer ' + SB_KEY);
  }

  function sbHeaders(){ return { 'apikey': SB_KEY, 'Authorization': getAuthBearer(), 'Content-Type': 'application/json', 'Prefer': 'return=representation' }; }

  /* ── AI Knowledge Base CRUD ── */
  var addKbBtn = document.getElementById('aiAddKbBtn');
  if (addKbBtn) {
    addKbBtn.addEventListener('click', function(){
      document.getElementById('aiKbModalTitle').textContent = 'Add Knowledge Base Entry';
      document.getElementById('aiKbId').value = '';
      document.getElementById('aiKbQuestion').value = '';
      document.getElementById('aiKbAnswer').value = '';
      document.getElementById('aiKbKeywords').value = '';
      document.getElementById('aiKbCategory').value = 'general';
      document.getElementById('aiKbPublished').checked = true;
      openModal('aiKbModal');
    });
  }

  var kbForm = document.getElementById('aiKbForm');
  if (kbForm) {
    kbForm.addEventListener('submit', function(e){
      e.preventDefault();
      var id = document.getElementById('aiKbId').value;
      var kwRaw = document.getElementById('aiKbKeywords').value || '';
      var body = {
        category: document.getElementById('aiKbCategory').value,
        question: document.getElementById('aiKbQuestion').value,
        answer: document.getElementById('aiKbAnswer').value,
        keywords: kwRaw.split(',').map(function(k) { return k.trim(); }).filter(Boolean),
        status: document.getElementById('aiKbPublished').checked ? 'published' : 'draft'
      };
      var url = SB_URL + '/rest/v1/ai_knowledge';
      var method = id ? 'PATCH' : 'POST';
      if (id) url += '?id=eq.' + encodeURIComponent(id);
      fetch(url, { method: method, headers: sbHeaders(), body: JSON.stringify(body) })
        .then(function(r){ return r.json(); })
        .then(function(){
          closeModal('aiKbModal');
          if (typeof loadAiKb === 'function') loadAiKb();
          else location.reload();
        })
        .catch(function(err){ alert('Error: ' + err.message); });
    });
  }

  /* ── AI Settings Form ── */
  var aiSettingsForm = document.getElementById('aiSettingsForm');
  if (aiSettingsForm) {
    aiSettingsForm.addEventListener('submit', function(e){
      e.preventDefault();
      var body = {
        ai_enabled: document.getElementById('aiSetEnabled').checked,
        welcome_message: document.getElementById('aiSetWelcomeMsg').value,
        suggested_questions: document.getElementById('aiSetSuggestedQ').value.split('\n').filter(function(l){return l.trim();}),
        personality: document.getElementById('aiSetPersonality').value,
        office_hours: document.getElementById('aiSetOfficeHours').value,
        fallback_message: document.getElementById('aiSetFallbackMsg').value,
        escalation_message: document.getElementById('aiSetEscalationMsg').value,
        whatsapp_url: document.getElementById('aiSetWhatsappUrl').value
      };
      // Upsert — try update first, insert if none exists
      fetch(SB_URL + '/rest/v1/ai_settings?limit=1', { headers: { 'apikey': SB_KEY, 'Authorization': getAuthBearer() } })
        .then(function(r){ return r.json(); })
        .then(function(existing){
          var method = (Array.isArray(existing) && existing.length) ? 'PATCH' : 'POST';
          var url = SB_URL + '/rest/v1/ai_settings';
          if (method === 'PATCH') url += '?id=eq.' + existing[0].id;
          return fetch(url, { method: method, headers: sbHeaders(), body: JSON.stringify(body) });
        })
        .then(function(r){ return r.json(); })
        .then(function(){ alert('AI settings saved successfully.'); })
        .catch(function(err){ alert('Error saving AI settings: ' + err.message); });
    });
  }

  /* ── AI Conversations Export ── */
  var exportBtn = document.getElementById('aiLogsExportBtn');
  if (exportBtn) {
    exportBtn.addEventListener('click', function(){
      fetch(SB_URL + '/rest/v1/ai_conversations?select=*&order=created_at.desc&limit=1000', {
        headers: { 'apikey': SB_KEY, 'Authorization': getAuthBearer() }
      })
      .then(function(r){ return r.json(); })
      .then(function(data){
        if (!Array.isArray(data) || !data.length) { alert('No conversations to export.'); return; }
        var csv = 'Session ID,User ID,Message,Response,Status,IP,Timestamp\n';
        data.forEach(function(c){
          csv += '"'+(c.session_id||'')+'","'+(c.user_id||'')+'","'+(c.user_message||'').replace(/"/g,'""')+'","'+(c.ai_response||'').replace(/"/g,'""')+'","'+(c.escalated?'Escalated':'AI Handled')+'","'+(c.ip_address||'')+'","'+(c.created_at||'')+'"\n';
        });
        var blob = new Blob([csv], { type: 'text/csv' });
        var a = document.createElement('a');
        a.href = URL.createObjectURL(blob);
        a.download = 'ai_conversations_export.csv';
        a.click();
      });
    });
  }

  /* ── AI KB Category Filter ── */
  var kbFilter = document.getElementById('aiKbCategoryFilter');
  if (kbFilter) {
    kbFilter.addEventListener('change', function(){
      var cat = this.value;
      var rows = document.querySelectorAll('#aiKnowledgeTableBody tr');
      rows.forEach(function(row){
        if (cat === 'all') { row.style.display = ''; return; }
        var cell = row.querySelector('td');
        row.style.display = cell && cell.textContent.trim().toLowerCase() === cat ? '' : 'none';
      });
    });
  }

})();
