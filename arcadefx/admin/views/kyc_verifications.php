<!-- KYC Verifications Section -->
<section class="section" id="sectionKycVerifications" style="display:none">
  <!-- Summary Stat Cards -->
  <div class="stats-grid" style="grid-template-columns:repeat(5,1fr);gap:16px;margin-bottom:24px;">
    <div class="stat-card">
      <div class="stat-icon">
        <svg viewBox="0 0 24 24"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>
      </div>
      <div class="stat-info">
        <div class="stat-value" id="kycStatTotal">0</div>
        <div class="stat-label">Total Sessions</div>
      </div>
    </div>
    <div class="stat-card">
      <div class="stat-icon stat-icon--teal">
        <svg viewBox="0 0 24 24"><polyline points="20 6 9 17 4 12"/></svg>
      </div>
      <div class="stat-info">
        <div class="stat-value" id="kycStatApproved" style="color:var(--success);">0</div>
        <div class="stat-label">Approved</div>
      </div>
    </div>
    <div class="stat-card">
      <div class="stat-icon stat-icon--gold">
        <svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>
      </div>
      <div class="stat-info">
        <div class="stat-value" id="kycStatInReview" style="color:var(--warning);">0</div>
        <div class="stat-label">In Review</div>
      </div>
    </div>
    <div class="stat-card">
      <div class="stat-icon stat-icon--coral">
        <svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="10"/><line x1="15" y1="9" x2="9" y2="15"/><line x1="9" y1="9" x2="15" y2="15"/></svg>
      </div>
      <div class="stat-info">
        <div class="stat-value" id="kycStatDeclined" style="color:var(--danger);">0</div>
        <div class="stat-label">Declined</div>
      </div>
    </div>
    <div class="stat-card">
      <div class="stat-icon" style="background:var(--panel-raised);border-color:var(--hairline);color:var(--ink-dim);">
        <svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>
      </div>
      <div class="stat-info">
        <div class="stat-value" id="kycStatPending" style="color:var(--ink-muted);">0</div>
        <div class="stat-label">Pending / In Progress</div>
      </div>
    </div>
  </div>

  <!-- Filter & Actions Bar -->
  <div class="users-panel">
    <div class="panel-header" style="flex-wrap:wrap;gap:14px;">
      <div style="display:flex;align-items:center;gap:14px;flex-wrap:wrap;flex:1;">
        <h3 class="panel-title" style="margin:0;">Didit KYC Identity Verifications</h3>
        <div style="display:flex;align-items:center;gap:10px;">
          <input type="text" id="kycSearchInput" placeholder="Search user, email, session..." class="filter-input" style="min-width:220px;">
          <select id="kycStatusFilter" class="filter-select">
            <option value="all">All Statuses</option>
            <option value="approved">Approved</option>
            <option value="in_review">In Review</option>
            <option value="declined">Declined</option>
            <option value="in progress">In Progress</option>
            <option value="not started">Not Started</option>
          </select>
        </div>
      </div>
      <div style="display:flex;align-items:center;gap:10px;">
        <button class="btn-secondary-sm" id="kycViewWebhookLogsBtn" type="button">Webhook Activity</button>
        <button class="btn-primary-sm" id="kycRefreshBtn" type="button">Refresh</button>
      </div>
    </div>

    <!-- Table -->
    <div class="table-wrap">
      <table class="user-table">
        <thead>
          <tr>
            <th>User</th>
            <th>Session ID</th>
            <th>Status</th>
            <th>Created</th>
            <th>Completed</th>
            <th>Actions</th>
          </tr>
        </thead>
        <tbody id="kycTableBody">
          <tr><td colspan="6" class="table-empty">Loading KYC verifications...</td></tr>
        </tbody>
      </table>
    </div>

    <!-- Pagination -->
    <div id="kycPagination" class="table-footer">
      <span id="kycPaginationText">Showing 0 of 0</span>
      <div style="display:flex;gap:6px;">
        <button class="btn-secondary-sm" id="kycPrevPageBtn" disabled>&larr; Prev</button>
        <button class="btn-secondary-sm" id="kycNextPageBtn" disabled>Next &rarr;</button>
      </div>
    </div>
  </div>
    </div>
  </div>
</section>

<!-- Inspection Modal -->
<div class="modal-overlay" id="kycInspectModal" style="display:none;">
  <div class="modal" style="max-width:680px;max-height:85vh;overflow-y:auto;">
    <div class="modal-header">
      <h3 class="modal-title">Didit Verification Session Details</h3>
      <button class="modal-close" onclick="closeKycInspectModal()">&times;</button>
    </div>
    <div class="modal-body" id="kycInspectModalBody" style="display:grid;gap:16px;">
      <div class="table-empty">Loading session details...</div>
    </div>
    <div class="modal-footer" style="display:flex;justify-content:flex-end;gap:10px;">
      <button class="btn-secondary-sm" onclick="closeKycInspectModal()">Close</button>
    </div>
  </div>
</div>

<!-- Manual Override Modal -->
<div class="modal-overlay" id="kycOverrideModal" style="display:none;">
  <div class="modal" style="max-width:480px;">
    <div class="modal-header">
      <h3 class="modal-title">Manual KYC Status Override</h3>
      <button class="modal-close" onclick="closeKycOverrideModal()">&times;</button>
    </div>
    <div class="modal-body">
      <form id="kycOverrideForm" style="display:grid;gap:14px;">
        <input type="hidden" id="overrideTargetUserId">
        <div>
          <label style="display:block;font-family:var(--font-mono);font-size:0.7rem;font-weight:600;text-transform:uppercase;letter-spacing:0.08em;color:var(--ink-dim);margin-bottom:6px;">Target User</label>
          <div id="overrideTargetUserDisplay" style="font-weight:700;color:var(--ink);font-family:var(--font-heading);font-size:1.05rem;">--</div>
        </div>
        <div>
          <label style="display:block;font-family:var(--font-mono);font-size:0.7rem;font-weight:600;text-transform:uppercase;letter-spacing:0.08em;color:var(--ink-dim);margin-bottom:6px;">New KYC Status</label>
          <select id="overrideNewStatus" class="form-input" style="width:100%;padding:10px 14px;background:var(--panel-raised);border:1px solid var(--hairline);color:var(--ink);border-radius:var(--radius-sm);" required>
            <option value="Approved">Approved (Verified)</option>
            <option value="In Review">In Review</option>
            <option value="Declined">Declined</option>
            <option value="Resubmitted">Resubmitted (Retry)</option>
            <option value="Not Started">Reset to Not Started</option>
          </select>
        </div>
        <div>
          <label style="display:block;font-family:var(--font-mono);font-size:0.7rem;font-weight:600;text-transform:uppercase;letter-spacing:0.08em;color:var(--ink-dim);margin-bottom:6px;">Override Reason (Audit Requirement)</label>
          <textarea id="overrideReason" class="form-input" rows="3" placeholder="Provide mandatory compliance reason for manual change..." style="width:100%;padding:10px 14px;background:var(--panel-raised);border:1px solid var(--hairline);color:var(--ink);border-radius:var(--radius-sm);font-family:var(--font-main);" required></textarea>
        </div>
        <div style="display:flex;justify-content:flex-end;gap:10px;margin-top:10px;">
          <button type="button" class="btn-secondary-sm" onclick="closeKycOverrideModal()">Cancel</button>
          <button type="submit" class="btn-primary-sm" id="overrideSubmitBtn">Confirm Override</button>
        </div>
      </form>
    </div>
  </div>
</div>

<!-- Webhook Logs Modal -->
<div class="modal-overlay" id="kycWebhookLogsModal" style="display:none;">
  <div class="modal" style="max-width:760px;max-height:85vh;overflow-y:auto;">
    <div class="modal-header">
      <h3 class="modal-title">Didit Webhook Event Stream</h3>
      <button class="modal-close" onclick="closeKycWebhookLogsModal()">&times;</button>
    </div>
    <div class="modal-body">
      <div class="table-wrap">
        <table class="user-table">
          <thead>
            <tr>
              <th>Event ID</th>
              <th>Session ID</th>
              <th>Event Type</th>
              <th>Status</th>
              <th>Processed At</th>
            </tr>
          </thead>
          <tbody id="kycWebhookLogsBody">
            <tr><td colspan="5" class="table-empty">Loading webhook logs...</td></tr>
          </tbody>
        </table>
      </div>
    </div>
    <div class="modal-footer" style="display:flex;justify-content:flex-end;">
      <button class="btn-secondary-sm" onclick="closeKycWebhookLogsModal()">Close</button>
    </div>
  </div>
</div>
