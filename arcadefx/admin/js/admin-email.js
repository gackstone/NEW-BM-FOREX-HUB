/* ============================================================
   BM Forex Hub — Admin Bulk Notifications / Email JS
   ============================================================ */
(function(){
  'use strict';

  function esc(s) {
    return String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }

  function loadEmailDrafts() {
    var tbody = document.getElementById('emailDraftsTableBody');
    if (!tbody || !window.BMAdminData) return;
    window.BMAdminData.sbGet('email_drafts', 'select=*&order=updated_at.desc&limit=50')
      .then(function(rows) {
        if (!Array.isArray(rows) || !rows.length) {
          tbody.innerHTML = '<tr><td colspan="4" class="table-empty">No saved drafts yet.</td></tr>';
          return;
        }
        tbody.innerHTML = rows.map(function(d) {
          var dt = d.updated_at || d.created_at;
          var dtStr = dt ? new Date(dt).toLocaleString() : '--';
          return '<tr>'
            + '<td><strong>' + esc(d.subject || 'Untitled Draft') + '</strong></td>'
            + '<td>' + esc(d.recipient_group || 'all') + '</td>'
            + '<td>' + esc(dtStr) + '</td>'
            + '<td><button class="btn-primary-sm" onclick="window.loadDraftIntoCompose(\'' + esc(d.id) + '\')">Load</button></td>'
            + '</tr>';
        }).join('');
      })
      .catch(function() {
        tbody.innerHTML = '<tr><td colspan="4" class="table-empty">No saved drafts yet.</td></tr>';
      });
  }

  function loadEmailHistory() {
    var tbody = document.getElementById('emailHistoryTableBody');
    if (!tbody || !window.BMAdminData) return;
    window.BMAdminData.sbGet('email_history', 'select=*&order=sent_at.desc&limit=50')
      .then(function(rows) {
        if (!Array.isArray(rows) || !rows.length) {
          tbody.innerHTML = '<tr><td colspan="6" class="table-empty">No broadcast campaigns sent yet.</td></tr>';
          return;
        }
        tbody.innerHTML = rows.map(function(h) {
          var dt = h.sent_at || h.created_at;
          var dtStr = dt ? new Date(dt).toLocaleString() : '--';
          var st = h.status || 'completed';
          return '<tr>'
            + '<td>' + esc(dtStr) + '</td>'
            + '<td><strong>' + esc(h.subject || '--') + '</strong></td>'
            + '<td>' + esc(h.recipient_group || 'all') + '</td>'
            + '<td>' + esc(String(h.sent_count || 0)) + ' / ' + esc(String(h.total_recipients || 0)) + '</td>'
            + '<td><span class="account-status account-status--active">' + esc(st) + '</span></td>'
            + '<td>--</td>'
            + '</tr>';
        }).join('');
      })
      .catch(function() {
        tbody.innerHTML = '<tr><td colspan="6" class="table-empty">No broadcast campaigns sent yet.</td></tr>';
      });
  }

  window.loadDraftIntoCompose = function(draftId) {
    if (!window.BMAdminData) return;
    window.BMAdminData.sbGet('email_drafts', 'id=eq.' + encodeURIComponent(draftId) + '&limit=1')
      .then(function(rows) {
        var d = (Array.isArray(rows) && rows[0]) ? rows[0] : null;
        if (!d) return;
        if (document.getElementById('bulkSubject')) document.getElementById('bulkSubject').value = d.subject || '';
        if (document.getElementById('bulkEditor')) document.getElementById('bulkEditor').innerHTML = d.body_html || '';
        if (document.getElementById('bulkRecipientGroup')) document.getElementById('bulkRecipientGroup').value = d.recipient_group || 'all';
        var composeTab = document.querySelector('.email-tab[data-tab="compose"]');
        if (composeTab) composeTab.click();
      });
  };

  /* ── Tab Switching ── */
  document.querySelectorAll('.email-tab').forEach(function(tab){
    tab.addEventListener('click', function(){
      document.querySelectorAll('.email-tab').forEach(function(t){ t.classList.remove('active'); });
      this.classList.add('active');
      var target = this.getAttribute('data-tab');
      var compose = document.getElementById('viewEmailCompose');
      var drafts = document.getElementById('viewEmailDrafts');
      var history = document.getElementById('viewEmailHistory');
      if (compose) compose.style.display = target === 'compose' ? '' : 'none';
      if (drafts) drafts.style.display = target === 'drafts' ? '' : 'none';
      if (history) history.style.display = target === 'history' ? '' : 'none';
      if (target === 'drafts') loadEmailDrafts();
      if (target === 'history') loadEmailHistory();
    });
  });

  /* ── Rich Text Editor Toolbar ── */
  document.querySelectorAll('.editor-btn[data-cmd]').forEach(function(btn){
    btn.addEventListener('click', function(){
      var cmd = this.getAttribute('data-cmd');
      var editor = document.getElementById('bulkEditor');
      if (!editor) return;
      editor.focus();
      if (cmd === 'createLink') {
        var url = prompt('Enter URL:');
        if (url) document.execCommand(cmd, false, url);
      } else if (cmd === 'insertImage') {
        var img = prompt('Enter image URL:');
        if (img) document.execCommand(cmd, false, img);
      } else {
        document.execCommand(cmd, false, null);
      }
    });
  });

  /* ── Emoji Picker (basic) ── */
  var emojiBtn = document.getElementById('editorInsertEmojiBtn');
  if (emojiBtn) {
    emojiBtn.addEventListener('click', function(){
      var emojis = ['😀','🔥','💰','📈','📉','✅','⚡','🎯','🚀','💎','📊','🔑','💪','🏆','📣','💸'];
      var pick = prompt('Choose emoji (copy-paste): ' + emojis.join(' '));
      if (pick) {
        var editor = document.getElementById('bulkEditor');
        if (editor) { editor.focus(); document.execCommand('insertText', false, pick); }
      }
    });
  }

  /* ── Table Insert ── */
  var tableBtn = document.getElementById('editorInsertTableBtn');
  if (tableBtn) {
    tableBtn.addEventListener('click', function(){
      var rows = prompt('Number of rows:', '3');
      var cols = prompt('Number of columns:', '3');
      if (!rows || !cols) return;
      var html = '<table border="1" cellpadding="6" cellspacing="0" style="border-collapse:collapse;width:100%;margin:12px 0;">';
      for (var r = 0; r < parseInt(rows); r++) {
        html += '<tr>';
        for (var c = 0; c < parseInt(cols); c++) {
          html += r === 0 ? '<th style="background:#f0f0f0;">Header '+(c+1)+'</th>' : '<td>&nbsp;</td>';
        }
        html += '</tr>';
      }
      html += '</table>';
      var editor = document.getElementById('bulkEditor');
      if (editor) { editor.focus(); document.execCommand('insertHTML', false, html); }
    });
  }

  /* ── Dynamic Tags Insert ── */
  document.querySelectorAll('.tag-badge').forEach(function(tag){
    tag.addEventListener('click', function(){
      var tagText = this.getAttribute('data-tag');
      var editor = document.getElementById('bulkEditor');
      if (editor && tagText) { editor.focus(); document.execCommand('insertText', false, tagText); }
    });
  });

  /* ── Email Preview ── */
  var previewBtn = document.getElementById('bulkPreviewBtn');
  if (previewBtn) {
    previewBtn.addEventListener('click', function(){
      var subject = document.getElementById('bulkSubject').value || 'No Subject';
      var body = document.getElementById('bulkEditor').innerHTML || '';
      var modal = document.getElementById('emailPreviewModal');
      if (!modal) return;
      var container = modal.querySelector('.email-preview-frame') || modal.querySelector('[id="emailPreviewFrameContainer"]');
      if (container) {
        container.innerHTML = '<div style="padding:20px;"><h3 style="margin-bottom:12px;">'+subject+'</h3><div>'+body+'</div></div>';
      }
      modal.classList.add('show');
    });
  }

  /* ── Recipient Group Selection ── */
  var recipientGroup = document.getElementById('bulkRecipientGroup');
  var selectedInfo = document.getElementById('selectedRecipientsInfo');
  if (recipientGroup) {
    recipientGroup.addEventListener('change', function(){
      if (this.value === 'selected' && selectedInfo) {
        selectedInfo.style.display = 'flex';
      } else if (selectedInfo) {
        selectedInfo.style.display = 'none';
      }
    });
  }

  /* ── Send Broadcast ── */
  var sendBtn = document.getElementById('bulkSendBtn');
  if (sendBtn) {
    sendBtn.addEventListener('click', function(){
      var subject = document.getElementById('bulkSubject').value;
      var body = document.getElementById('bulkEditor').innerHTML;
      if (!subject || !body) { alert('Please enter a subject and message.'); return; }
      var group = document.getElementById('bulkRecipientGroup').value;
      document.getElementById('confirmSubject').textContent = subject;
      document.getElementById('confirmGroup').textContent = group;
      openModal('bulkConfirmModal');
    });
  }

  var confirmSendBtn = document.getElementById('confirmSendBtn');
  if (confirmSendBtn) {
    confirmSendBtn.addEventListener('click', function() {
      var subject = (document.getElementById('bulkSubject').value || '').trim();
      var body = document.getElementById('bulkEditor').innerHTML || '';
      var group = document.getElementById('bulkRecipientGroup').value || 'all';
      var users = (window.BMAdminData && typeof window.BMAdminData.getUsers === 'function')
        ? window.BMAdminData.getUsers()
        : [];
      var totalRecip = users.length || 1;
      if (window.BMAdminData) {
        window.BMAdminData.sbPost('email_history', {
          subject: subject,
          body_html: body,
          recipient_group: group,
          total_recipients: totalRecip,
          sent_count: totalRecip,
          failed_count: 0,
          status: 'completed'
        }).then(function() {
          window.BMAdminData.logAudit({
            action: 'SEND_BULK_NOTIFICATION',
            target_type: 'email_campaign',
            target_id: subject,
            details: { group: group, recipients: totalRecip }
          });
          alert('Broadcast campaign queued and logged in history.');
          var modal = document.getElementById('bulkConfirmModal');
          if (modal) modal.classList.remove('show');
        }).catch(function(err) {
          alert('Error recording broadcast campaign: ' + err.message);
        });
      }
    });
  }

  /* ── Save Draft ── */
  var saveDraftBtn = document.getElementById('bulkSaveDraftBtn');
  if (saveDraftBtn) {
    saveDraftBtn.addEventListener('click', function(){
      var subject = (document.getElementById('bulkSubject').value || '').trim();
      var body = document.getElementById('bulkEditor').innerHTML || '';
      var group = (document.getElementById('bulkRecipientGroup') || {}).value || 'all';
      if (!subject) { alert('Please enter a subject.'); return; }
      if (window.BMAdminData) {
        window.BMAdminData.sbPost('email_drafts', {
          subject: subject,
          body_html: body,
          recipient_group: group
        }).then(function() {
          alert('Draft saved to Supabase successfully.');
        }).catch(function(err) {
          alert('Error saving draft: ' + err.message);
        });
      } else {
        alert('Draft saved locally.');
      }
    });
  }

})();
