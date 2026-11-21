/* ============================================================
   BM Forex Hub — Admin Dashboard Core JS
   ============================================================ */
(function(){
  'use strict';

  /* ── Supabase Config (from config.php defines) ── */
  var SB_URL  = 'https://rmnudqejyrrklltodiaf.supabase.co';
  var SB_KEY  = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InJtbnVkcWVqeXJya2xsdG9kaWFmIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTAzNTQyOTYsImV4cCI6MjEwNTkzMDI5Nn0.2Tg6KzAFA7gnQ09tQPhz_lES4X5by09-n3G1PePXId8';

  function getAuthBearer() {
    var token = sessionStorage.getItem('bm_admin_token');
    if (!token) {
      try {
        var sess = JSON.parse(localStorage.getItem('bm_admin_session') || '{}');
        if (sess && sess.token) token = sess.token;
      } catch(e) {}
    }
    return token ? ('Bearer ' + token) : ('Bearer ' + SB_KEY);
  }

  function sbGet(path, params) {
    var url = SB_URL + '/rest/v1/' + path;
    if (params) url += '?' + params;
    return fetch(url, { headers: { 'apikey': SB_KEY, 'Authorization': getAuthBearer() } })
      .then(function(r){ return r.json(); });
  }
  function sbGetAll(path, select, pageSize) {
    pageSize = pageSize || 1000;
    var all = [];
    function fetchPage(offset) {
      var url = SB_URL + '/rest/v1/' + path + '?select=' + (select||'*') + '&order=created_at.desc&limit=' + pageSize + '&offset=' + offset;
      return fetch(url, {
        headers: { 'apikey': SB_KEY, 'Authorization': getAuthBearer(), 'Prefer': 'count=exact' }
      }).then(function(r){
        return r.json().then(function(data){
          if (!Array.isArray(data)) return all;
          all = all.concat(data);
          if (data.length === pageSize) return fetchPage(all.length).catch(function(){ return all; });
          return all;
        });
      }).catch(function(e){ console.error('sbGetAll fetch error at offset ' + offset + ':', e); return all; });
    }
    return fetchPage(0);
  }
  function sbPost(path, body, method) {    return fetch(SB_URL + '/rest/v1/' + path, {
      method: method || 'POST',
      headers: { 'apikey': SB_KEY, 'Authorization': getAuthBearer(), 'Content-Type': 'application/json', 'Prefer': 'return=representation' },
      body: JSON.stringify(body)
    }).then(function(r){ return r.json(); });
  }
  function sbPatch(path, body) { return sbPost(path, body, 'PATCH'); }
  function sbDelete(path) {
    return fetch(SB_URL + '/rest/v1/' + path, {
      method: 'DELETE',
      headers: { 'apikey': SB_KEY, 'Authorization': getAuthBearer() }
    }).then(function(r){ return r.json(); });
  }

  function esc(s){ return (s||'').toString().replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;'); }
  function fmtDate(d){ return d ? new Date(d).toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric'}) : '--'; }
  function fmtDateTime(d){ return d ? new Date(d).toLocaleString('en-GB',{day:'numeric',month:'short',year:'numeric',hour:'2-digit',minute:'2-digit'}) : '--'; }

  var DIAL_NAMES = {
    '+93':'Afghanistan',
    '+35818':'Åland Islands',
    '+355':'Albania',
    '+213':'Algeria',
    '+1684':'American Samoa',
    '+376':'Andorra',
    '+244':'Angola',
    '+1264':'Anguilla',
    '+1268':'Antigua and Barbuda',
    '+54':'Argentina',
    '+374':'Armenia',
    '+297':'Aruba',
    '+61':'Australia / Christmas Island / Cocos (Keeling) Islands',
    '+43':'Austria',
    '+994':'Azerbaijan',
    '+1242':'Bahamas',
    '+973':'Bahrain',
    '+880':'Bangladesh',
    '+1246':'Barbados',
    '+375':'Belarus',
    '+32':'Belgium',
    '+501':'Belize',
    '+229':'Benin',
    '+1441':'Bermuda',
    '+975':'Bhutan',
    '+591':'Bolivia',
    '+387':'Bosnia and Herzegovina',
    '+267':'Botswana',
    '+47':'Bouvet Island / Norway',
    '+55':'Brazil',
    '+246':'British Indian Ocean Territory',
    '+1284':'British Virgin Islands',
    '+673':'Brunei',
    '+359':'Bulgaria',
    '+226':'Burkina Faso',
    '+257':'Burundi',
    '+855':'Cambodia',
    '+237':'Cameroon',
    '+1':'Canada / United States',
    '+238':'Cape Verde',
    '+599':'Caribbean Netherlands / Curaçao',
    '+1345':'Cayman Islands',
    '+236':'Central African Republic',
    '+235':'Chad',
    '+56':'Chile',
    '+86':'China',
    '+57':'Colombia',
    '+269':'Comoros',
    '+242':'Congo',
    '+682':'Cook Islands',
    '+506':'Costa Rica',
    '+385':'Croatia',
    '+53':'Cuba',
    '+357':'Cyprus',
    '+420':'Czechia',
    '+45':'Denmark',
    '+253':'Djibouti',
    '+1767':'Dominica',
    '+1809':'Dominican Republic',
    '+1829':'Dominican Republic',
    '+1849':'Dominican Republic',
    '+243':'DR Congo',
    '+593':'Ecuador',
    '+20':'Egypt',
    '+503':'El Salvador',
    '+240':'Equatorial Guinea',
    '+291':'Eritrea',
    '+372':'Estonia',
    '+268':'Eswatini / United States Minor Outlying Islands',
    '+251':'Ethiopia',
    '+500':'Falkland Islands / South Georgia',
    '+298':'Faroe Islands',
    '+679':'Fiji',
    '+358':'Finland',
    '+33':'France',
    '+594':'French Guiana',
    '+689':'French Polynesia',
    '+262':'French Southern and Antarctic Lands / Mayotte / Réunion',
    '+241':'Gabon',
    '+220':'Gambia',
    '+995':'Georgia',
    '+49':'Germany',
    '+233':'Ghana',
    '+350':'Gibraltar',
    '+30':'Greece',
    '+299':'Greenland',
    '+1473':'Grenada',
    '+590':'Guadeloupe / Saint Barthélemy / Saint Martin',
    '+1671':'Guam',
    '+502':'Guatemala',
    '+44':'Guernsey / Isle of Man / Jersey / United Kingdom',
    '+224':'Guinea',
    '+245':'Guinea-Bissau',
    '+592':'Guyana',
    '+509':'Haiti',
    '+504':'Honduras',
    '+852':'Hong Kong',
    '+36':'Hungary',
    '+354':'Iceland',
    '+91':'India',
    '+62':'Indonesia',
    '+98':'Iran',
    '+964':'Iraq',
    '+353':'Ireland',
    '+972':'Israel',
    '+39':'Italy',
    '+225':'Ivory Coast',
    '+1876':'Jamaica',
    '+81':'Japan',
    '+962':'Jordan',
    '+7':'Kazakhstan / Russia',
    '+254':'Kenya',
    '+686':'Kiribati',
    '+383':'Kosovo',
    '+965':'Kuwait',
    '+996':'Kyrgyzstan',
    '+856':'Laos',
    '+371':'Latvia',
    '+961':'Lebanon',
    '+266':'Lesotho',
    '+231':'Liberia',
    '+218':'Libya',
    '+423':'Liechtenstein',
    '+370':'Lithuania',
    '+352':'Luxembourg',
    '+853':'Macau',
    '+261':'Madagascar',
    '+265':'Malawi',
    '+60':'Malaysia',
    '+960':'Maldives',
    '+223':'Mali',
    '+356':'Malta',
    '+692':'Marshall Islands',
    '+596':'Martinique',
    '+222':'Mauritania',
    '+230':'Mauritius',
    '+52':'Mexico',
    '+691':'Micronesia',
    '+373':'Moldova',
    '+377':'Monaco',
    '+976':'Mongolia',
    '+382':'Montenegro',
    '+1664':'Montserrat',
    '+212':'Morocco',
    '+258':'Mozambique',
    '+95':'Myanmar',
    '+264':'Namibia',
    '+674':'Nauru',
    '+977':'Nepal',
    '+31':'Netherlands',
    '+687':'New Caledonia',
    '+64':'New Zealand / Pitcairn Islands',
    '+505':'Nicaragua',
    '+227':'Niger',
    '+234':'Nigeria',
    '+683':'Niue',
    '+672':'Norfolk Island',
    '+850':'North Korea',
    '+389':'North Macedonia',
    '+1670':'Northern Mariana Islands',
    '+968':'Oman',
    '+92':'Pakistan',
    '+680':'Palau',
    '+970':'Palestine',
    '+507':'Panama',
    '+675':'Papua New Guinea',
    '+595':'Paraguay',
    '+51':'Peru',
    '+63':'Philippines',
    '+48':'Poland',
    '+351':'Portugal',
    '+1787':'Puerto Rico',
    '+1939':'Puerto Rico',
    '+974':'Qatar',
    '+40':'Romania',
    '+250':'Rwanda',
    '+290':'Saint Helena, Ascension and Tristan da Cunha',
    '+247':'Saint Helena, Ascension and Tristan da Cunha',
    '+1869':'Saint Kitts and Nevis',
    '+1758':'Saint Lucia',
    '+508':'Saint Pierre and Miquelon',
    '+1784':'Saint Vincent and the Grenadines',
    '+685':'Samoa',
    '+378':'San Marino',
    '+239':'São Tomé and Príncipe',
    '+966':'Saudi Arabia',
    '+221':'Senegal',
    '+381':'Serbia',
    '+248':'Seychelles',
    '+232':'Sierra Leone',
    '+65':'Singapore',
    '+1721':'Sint Maarten',
    '+421':'Slovakia',
    '+386':'Slovenia',
    '+677':'Solomon Islands',
    '+252':'Somalia',
    '+27':'South Africa',
    '+82':'South Korea',
    '+211':'South Sudan',
    '+34':'Spain',
    '+94':'Sri Lanka',
    '+249':'Sudan',
    '+597':'Suriname',
    '+4779':'Svalbard and Jan Mayen',
    '+46':'Sweden',
    '+41':'Switzerland',
    '+963':'Syria',
    '+886':'Taiwan',
    '+992':'Tajikistan',
    '+255':'Tanzania',
    '+66':'Thailand',
    '+670':'Timor-Leste',
    '+228':'Togo',
    '+690':'Tokelau',
    '+676':'Tonga',
    '+1868':'Trinidad and Tobago',
    '+216':'Tunisia',
    '+90':'Türkiye',
    '+993':'Turkmenistan',
    '+1649':'Turks and Caicos Islands',
    '+688':'Tuvalu',
    '+256':'Uganda',
    '+380':'Ukraine',
    '+971':'United Arab Emirates',
    '+1340':'United States Virgin Islands',
    '+598':'Uruguay',
    '+998':'Uzbekistan',
    '+678':'Vanuatu',
    '+3906698':'Vatican City',
    '+379':'Vatican City',
    '+58':'Venezuela',
    '+84':'Vietnam',
    '+681':'Wallis and Futuna',
    '+2125288':'Western Sahara',
    '+2125289':'Western Sahara',
    '+967':'Yemen',
    '+260':'Zambia',
    '+263':'Zimbabwe'
  };
  function countryName(code) {
    if (!code) return '--';
    var key = code.toString().trim();
    if (DIAL_NAMES[key]) return DIAL_NAMES[key];
    if (DIAL_NAMES['+' + key]) return DIAL_NAMES['+' + key];
    return key;
  }

  /* ── Sidebar Navigation ── */
  var sectionMap = {
    'dashboard':          'sectionDashboard',
    'users':              'sectionUsers',
    'payments':           'sectionPayments',
    'elite-subscriptions':'sectionEliteSubscriptions',
    'copy-traders':       'sectionCopyTraders',
    'kyc-verifications':  'sectionKycVerifications',
    'market-overview':    'sectionMarketOverview',
    'articles':           'sectionArticles',
    'videos':             'sectionVideos',
    'promotions':         'sectionPromotions',
    'featured-signals':   'sectionFeaturedSignals',
    'announcements':      'sectionAnnouncements',
    'live-classes':       'sectionLiveClasses',
    'bulk-notifications': 'sectionBulkNotifications',
    'registered-contacts':'sectionRegisteredContacts',
    'ai-knowledge':       'sectionAiKnowledge',
    'ai-settings':        'sectionAiSettings',
    'ai-conversations':   'sectionAiConversations',
    'content':            'sectionContent',
    'administrators':    'sectionAdministrators',
    'roles-permissions': 'sectionRolesPermissions',
    'audit-logs':        'sectionAuditLogs',
    'admin-settings':    'sectionAdminSettings'
  };

  var titleMap = {
    'dashboard':'Dashboard','users':'Users','payments':'Payments',
    'elite-subscriptions':'Elite Subscriptions','copy-traders':'Copy Traders',
    'kyc-verifications':'KYC Verifications',
    'market-overview':'Market Overview','articles':'Educational Articles',
    'videos':'Featured Videos','promotions':'Promotions','featured-signals':'Featured Signals',
    'announcements':'Announcements','live-classes':'Live Classes',
    'bulk-notifications':'Bulk Notifications','registered-contacts':'Registered Contacts',
    'ai-knowledge':'AI Knowledge Base','ai-settings':'AI Settings',
    'ai-conversations':'AI Conversations','content':'Site Content',
    'administrators':'Administrator Management','roles-permissions':'Roles & Permissions',
    'audit-logs':'Audit Logs','admin-settings':'Admin Settings'
  };

  var loaded = {};

  function getTargetSection() {
    var hash = window.location.hash.replace('#', '').trim();
    if (hash && sectionMap[hash]) return hash;
    var pathname = window.location.pathname.replace(/^\/admin\/?/, '').replace(/^\//, '').replace(/\/$/, '').trim();
    if (pathname && sectionMap[pathname]) return pathname;
    return 'dashboard';
  }

  function showSection(name, updateUrl) {
    if (updateUrl === undefined) updateUrl = true;
    var secId = sectionMap[name];
    if (!secId || !document.getElementById(secId)) {
      name = 'dashboard';
      secId = sectionMap[name];
    }
    var sec = document.getElementById(secId);
    if (!sec) return;

    // Hide all sections
    document.querySelectorAll('.section').forEach(function(s){ s.style.display='none'; });
    // Deactivate all sidebar links and clear aria-current
    document.querySelectorAll('.sidebar-link').forEach(function(l){
      l.classList.remove('active');
      l.removeAttribute('aria-current');
    });

    sec.style.display = '';

    // Update document title for accessibility and browser history
    var pageTitle = titleMap[name] || 'Dashboard';
    document.title = pageTitle + ' | BM Forex Hub Admin';

    // Activate sidebar link
    var link = document.querySelector('.sidebar-link[data-section="'+name+'"]');
    if (link) {
      link.classList.add('active');
      link.setAttribute('aria-current', 'page');
    }

    // Sync URL without triggering full page reload
    if (updateUrl) {
      try {
        var newHash = '#' + name;
        if (window.location.hash !== newHash) {
          history.pushState(null, '', newHash);
        }
      } catch(err) {
        window.location.hash = '#' + name;
      }
    }

    // Load data on first visit
    if (!loaded[name]) {
      loaded[name] = true;
      if (name === 'users') loadUsers();
      else if (name === 'payments') loadPayments();
      else if (name === 'elite-subscriptions') { loadEliteSubscriptions(); loadEliteEnrollments(); }
      else if (name === 'copy-traders') loadCopyTraders();
      else if (name === 'kyc-verifications') { if (window.loadKycVerifications) window.loadKycVerifications(); }
      else if (name === 'dashboard') loadDashboard();
      else if (name === 'articles') loadArticles();
      else if (name === 'videos') loadVideos();
      else if (name === 'promotions') loadPromotions();
      else if (name === 'market-overview') loadMO();
      else if (name === 'featured-signals') loadSignals();
      else if (name === 'announcements') loadAnnouncements();
      else if (name === 'live-classes') loadLiveClasses();
      else if (name === 'registered-contacts') loadContacts();
      else if (name === 'ai-knowledge') loadAiKb();
      else if (name === 'ai-conversations') loadAiLogs();
      else if (name === 'ai-settings') loadAiSettings();
      else if (name === 'content') loadContent();
      else if (name === 'administrators') loadAdministrators();
      else if (name === 'roles-permissions') loadRolesPermissions();
      else if (name === 'audit-logs') loadAuditLogs();
      else if (name === 'admin-settings') loadAdminSettings();
    }
  }

  // Client-side router event listeners (instant switching, back/forward history support)
  window.addEventListener('popstate', function() {
    showSection(getTargetSection(), false);
  });
  window.addEventListener('hashchange', function() {
    showSection(getTargetSection(), false);
  });

  // Bind sidebar links
  document.querySelectorAll('.sidebar-link').forEach(function(link){
    link.addEventListener('click', function(e){
      e.preventDefault();
      var sec = this.getAttribute('data-section');
      if (sec) {
        showSection(sec, true);
      }
      // Close mobile drawer on link navigation
      if (window.innerWidth < 1024) {
        closeMobileSidebar();
      }
    });
  });

  /* ── Mobile Sidebar Drawer Controls (Image 2) ── */
  function openMobileSidebar() {
    var sb = document.getElementById('sidebar');
    var ov = document.getElementById('sidebarOverlay');
    if (sb) sb.classList.add('open');
    if (ov) {
      ov.classList.add('active');
      ov.classList.add('show');
    }
    document.body.classList.add('sidebar-open');
    document.body.classList.add('drawer-open');
    updateDrawerClock();
  }

  function closeMobileSidebar() {
    var sb = document.getElementById('sidebar');
    var ov = document.getElementById('sidebarOverlay');
    if (sb) sb.classList.remove('open');
    if (ov) {
      ov.classList.remove('active');
      ov.classList.remove('show');
    }
    document.body.classList.remove('sidebar-open');
    document.body.classList.remove('drawer-open');
  }

  /* ── Header Responsive Synchronization (No toggle buttons or title in DOM on desktop) ── */
  var sidebarToggleEl = document.getElementById('sidebarToggle');
  var topbarLeftEl = document.getElementById('topbarLeft') || document.querySelector('.topbar-left');

  function bindSidebarToggle() {
    if (sidebarToggleEl && !sidebarToggleEl.dataset.bound) {
      sidebarToggleEl.dataset.bound = 'true';
      sidebarToggleEl.addEventListener('click', function(e) {
        e.preventDefault();
        e.stopPropagation();
        var sb = document.getElementById('sidebar');
        if (sb && sb.classList.contains('open')) {
          closeMobileSidebar();
        } else {
          openMobileSidebar();
        }
      });
    }
  }

  function syncDesktopHeader() {
    var isDesktop = window.innerWidth >= 1024;
    var toggleInDom = document.getElementById('sidebarToggle');
    if (isDesktop) {
      // Completely remove toggle button from DOM on desktop (not just CSS hidden)
      if (toggleInDom && toggleInDom.parentNode) {
        toggleInDom.parentNode.removeChild(toggleInDom);
      }
      if (topbarLeftEl) {
        topbarLeftEl.style.display = 'none';
      }
    } else {
      if (!document.getElementById('sidebarToggle') && sidebarToggleEl && topbarLeftEl) {
        topbarLeftEl.insertBefore(sidebarToggleEl, topbarLeftEl.firstChild);
      }
      if (topbarLeftEl) {
        topbarLeftEl.style.display = 'flex';
      }
      bindSidebarToggle();
    }
  }

  bindSidebarToggle();
  syncDesktopHeader();
  window.addEventListener('resize', syncDesktopHeader);

  var drawerCloseBtn = document.getElementById('drawerCloseBtn');
  if (drawerCloseBtn) {
    drawerCloseBtn.addEventListener('click', function(e) {
      e.preventDefault();
      e.stopPropagation();
      closeMobileSidebar();
    });
  }

  var mobileCloseBtn = document.getElementById('sidebarMobileClose');
  if (mobileCloseBtn) {
    mobileCloseBtn.addEventListener('click', function(e) {
      e.preventDefault();
      e.stopPropagation();
      closeMobileSidebar();
    });
  }

  var overlay = document.getElementById('sidebarOverlay');
  if (overlay) {
    overlay.addEventListener('click', function(){
      closeMobileSidebar();
    });
  }

  // Escape key handler for drawer and modals
  document.addEventListener('keydown', function(e) {
    if (e.key === 'Escape' || e.keyCode === 27) {
      closeMobileSidebar();
      document.querySelectorAll('.modal-overlay.show').forEach(function(m){
        m.classList.remove('show');
      });
      var appMenu = document.getElementById('appearanceDropdownMenu');
      if (appMenu) appMenu.classList.remove('open');
    }
  });

  /* ── Drawer Real-Time Digital Clock (Mobile/Tablet Drawer Only) ── */
  function updateDrawerClock() {
    if (window.innerWidth >= 1024) return;
    var timeEl = document.getElementById('drawerClockTime');
    var dateEl = document.getElementById('drawerClockDate');
    if (!timeEl && !dateEl) return;
    var now = new Date();
    if (timeEl) {
      timeEl.textContent = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
    }
    if (dateEl) {
      dateEl.textContent = now.toLocaleDateString([], { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' });
    }
  }
  updateDrawerClock();
  setInterval(updateDrawerClock, 1000);

  /* ── Header Icon Controls (Image 1) ── */
  // 1. Search button
  var topbarSearchBtn = document.getElementById('topbarSearchBtn');
  if (topbarSearchBtn) {
    topbarSearchBtn.addEventListener('click', function(e) {
      e.preventDefault();
      var modal = document.getElementById('globalSearchModal');
      if (modal) {
        modal.classList.add('show');
        var inp = document.getElementById('modalGlobalSearchInput');
        if (inp) { inp.focus(); inp.select(); }
      } else {
        var s = document.getElementById('adminSearchInput');
        if (s) { s.focus(); s.select(); }
      }
    });
  }

  // 2. Bot / AI Assistant button
  var topbarBotBtn = document.getElementById('topbarBotBtn');
  if (topbarBotBtn) {
    topbarBotBtn.addEventListener('click', function(e) {
      e.preventDefault();
      showSection('ai-knowledge');
      window.location.hash = '#ai-knowledge';
      if (window.innerWidth < 1024) closeMobileSidebar();
    });
  }

  // 3. Notifications button
  var topbarNotificationsBtn = document.getElementById('topbarNotificationsBtn');
  if (topbarNotificationsBtn) {
    topbarNotificationsBtn.addEventListener('click', function(e) {
      e.preventDefault();
      showSection('bulk-notifications');
      window.location.hash = '#bulk-notifications';
      if (window.innerWidth < 1024) closeMobileSidebar();
    });
  }

  // 4. Modal Global Search Execution
  var modalSearchInput = document.getElementById('modalGlobalSearchInput');
  var modalSearchResults = document.getElementById('modalSearchResults');
  if (modalSearchInput && modalSearchResults) {
    modalSearchInput.addEventListener('input', function() {
      var q = this.value.trim().toLowerCase();
      if (!q) {
        modalSearchResults.innerHTML = '<div style="padding:16px 0;text-align:center;color:var(--ink-dim);font-size:0.8rem;">Type a keyword to quickly navigate or search across the platform.</div>';
        return;
      }
      var matches = [];
      // Search in admin sections
      var sections = [
        { id: 'dashboard', name: 'Dashboard Overview', cat: 'Navigation' },
        { id: 'users', name: 'Users Management', cat: 'Management' },
        { id: 'payments', name: 'Payments & Transactions', cat: 'Management' },
        { id: 'elite-subscriptions', name: 'Elite Subscriptions', cat: 'Management' },
        { id: 'copy-traders', name: 'Copy Traders & MT5', cat: 'Management' },
        { id: 'kyc-verifications', name: 'KYC Verifications', cat: 'Management' },
        { id: 'market-overview', name: 'Market Overview', cat: 'Content' },
        { id: 'articles', name: 'Educational Articles', cat: 'Content' },
        { id: 'videos', name: 'Featured Videos', cat: 'Content' },
        { id: 'promotions', name: 'Promotions', cat: 'Content' },
        { id: 'featured-signals', name: 'Featured Signals', cat: 'Content' },
        { id: 'announcements', name: 'Announcements', cat: 'Communications' },
        { id: 'live-classes', name: 'Live Classes', cat: 'Communications' },
        { id: 'bulk-notifications', name: 'Bulk Notifications', cat: 'Communications' },
        { id: 'registered-contacts', name: 'Registered Contacts', cat: 'Communications' },
        { id: 'ai-knowledge', name: 'AI Knowledge Base', cat: 'AI' },
        { id: 'ai-settings', name: 'AI Settings', cat: 'AI' },
        { id: 'ai-conversations', name: 'AI Conversations', cat: 'AI' },
        { id: 'content', name: 'Site Content CMS', cat: 'Platform' },
        { id: 'administrators', name: 'Administrator Management', cat: 'Admin' },
        { id: 'roles-permissions', name: 'Roles & Permissions', cat: 'Admin' },
        { id: 'audit-logs', name: 'System & Admin Audit Logs', cat: 'Admin' },
        { id: 'admin-settings', name: 'Admin Security Settings', cat: 'Admin' }
      ];
      sections.forEach(function(s) {
        if (s.name.toLowerCase().indexOf(q) !== -1 || s.id.indexOf(q) !== -1) {
          matches.push({ type: 'Section: ' + s.cat, title: s.name, target: s.id });
        }
      });
      // Search in users if available
      if (Array.isArray(allUsers)) {
        allUsers.slice(0, 50).forEach(function(u) {
          var name = u.full_name || u.username || '';
          var email = u.email || '';
          if (name.toLowerCase().indexOf(q) !== -1 || email.toLowerCase().indexOf(q) !== -1) {
            matches.push({ type: 'User', title: name + ' (' + email + ')', target: 'users' });
          }
        });
      }

      if (!matches.length) {
        modalSearchResults.innerHTML = '<div style="padding:16px 0;text-align:center;color:var(--ink-dim);font-size:0.8rem;">No matching sections or records found.</div>';
        return;
      }
      var html = '<div style="display:flex;flex-direction:column;gap:4px;">';
      matches.slice(0, 10).forEach(function(m) {
        html += '<button type="button" class="search-result-row" data-target="' + m.target + '" style="display:flex;align-items:center;justify-content:space-between;width:100%;padding:10px 12px;border-radius:8px;background:var(--panel-raised);border:1px solid var(--hairline);color:var(--ink);text-align:left;cursor:pointer;font-size:0.85rem;">' +
                '<span><strong>' + m.title + '</strong></span>' +
                '<span style="font-size:0.7rem;color:var(--blue);font-family:var(--font-mono);">' + m.type + ' &rarr;</span>' +
                '</button>';
      });
      html += '</div>';
      modalSearchResults.innerHTML = html;
      modalSearchResults.querySelectorAll('.search-result-row').forEach(function(row) {
        row.addEventListener('click', function() {
          var target = this.getAttribute('data-target');
          if (target) {
            showSection(target);
            window.location.hash = '#' + target;
            var m = document.getElementById('globalSearchModal');
            if (m) m.classList.remove('show');
            if (window.innerWidth < 1024) closeMobileSidebar();
          }
        });
      });
    });
  }

  /* ── Desktop Docked Hover-to-Expand Sidebar (ArcadeFX 80ms in / 180ms out) ── */
  var sidebarEl = document.getElementById('sidebar');
  var hoverInTimer = null;
  var hoverOutTimer = null;

  function clearSidebarTimers() {
    if (hoverInTimer) { clearTimeout(hoverInTimer); hoverInTimer = null; }
    if (hoverOutTimer) { clearTimeout(hoverOutTimer); hoverOutTimer = null; }
  }

  if (sidebarEl) {
    sidebarEl.addEventListener('pointerenter', function(e) {
      if (window.innerWidth < 1024 || e.pointerType === 'touch') return;
      if (e.buttons !== 0) return; // Ignore drag/selection
      clearSidebarTimers();
      sidebarEl.classList.add('is-transitioning');
      hoverInTimer = setTimeout(function() {
        sidebarEl.classList.add('is-expanded');
      }, 80);
    });

    sidebarEl.addEventListener('pointerleave', function(e) {
      if (window.innerWidth < 1024 || e.pointerType === 'touch') return;
      clearSidebarTimers();
      sidebarEl.classList.add('is-transitioning');
      hoverOutTimer = setTimeout(function() {
        sidebarEl.classList.remove('is-expanded');
      }, 180);
    });

    sidebarEl.addEventListener('focusin', function() {
      if (window.innerWidth < 1024) return;
      clearSidebarTimers();
      sidebarEl.classList.add('is-expanded');
    });

    sidebarEl.addEventListener('focusout', function(e) {
      if (window.innerWidth < 1024) return;
      if (!sidebarEl.contains(e.relatedTarget)) {
        sidebarEl.classList.remove('is-expanded');
      }
    });

    sidebarEl.addEventListener('transitionend', function() {
      sidebarEl.classList.remove('is-transitioning');
    });

    window.addEventListener('blur', function() {
      clearSidebarTimers();
      sidebarEl.classList.remove('is-expanded');
    });

    document.documentElement.addEventListener('mouseleave', function() {
      clearSidebarTimers();
      sidebarEl.classList.remove('is-expanded');
    });
  }

  // Global Keyboard Shortcuts (Ctrl+K for search, Escape for menus/sidebar)
  window.addEventListener('keydown', function(e) {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      var s = document.getElementById('adminSearchInput') || document.getElementById('topbarSearch');
      if (s) {
        s.focus();
        if (s.select) s.select();
      }
    } else if (e.key === 'Escape') {
      clearSidebarTimers();
      if (sidebarEl) sidebarEl.classList.remove('is-expanded');
      closeMobileSidebar();
    }
  });

  /* ── Reactive Chart & Theme Synchronization ── */
  window.addEventListener('bmThemeChange', function() {
    if (typeof renderTrendGraph === 'function') {
      renderTrendGraph();
    }
  });

  /* ── Modal Helpers ── */
  window.openModal = function(id){ var m = document.getElementById(id); if(m) m.classList.add('show'); };
  window.closeModal = function(id){ var m = document.getElementById(id); if(m) m.classList.remove('show'); };
  document.querySelectorAll('.modal-close').forEach(function(btn){
    btn.addEventListener('click', function(){
      var m = this.closest('.modal-overlay');
      if (m) m.classList.remove('show');
    });
  });
  document.querySelectorAll('.modal-overlay').forEach(function(m){
    m.addEventListener('click', function(e){ if(e.target===this) this.classList.remove('show'); });
  });

  /* ── Live Platform KPI Loader (Subscriptions, Payments, KYC, Accounts) ── */
  function loadPlatformKpis() {
    var pSubs = sbGet('subscriptions', 'select=status,amount_usd,plan_name').catch(function(){ return []; });
    var pPays = sbGet('payments', 'select=status,amount_usd,amount_kes,currency').catch(function(){ return []; });
    var pKyc  = sbGet('kyc_verifications', 'select=status').catch(function(){ return []; });
    var pAccs = sbGet('trading_accounts', 'select=id').catch(function(){ return []; });
    var pPos  = sbGet('reconstructed_positions', 'select=id').catch(function(){ return []; });
    var pUsers= sbGet('profiles', 'select=id,status,role').catch(function(){ return []; });

    Promise.all([pSubs, pPays, pKyc, pAccs, pPos, pUsers]).then(function(res){
      var subs = Array.isArray(res[0]) ? res[0] : [];
      var pays = Array.isArray(res[1]) ? res[1] : [];
      var kyc  = Array.isArray(res[2]) ? res[2] : [];
      var accs = Array.isArray(res[3]) ? res[3] : [];
      var pos  = Array.isArray(res[4]) ? res[4] : [];
      var users= Array.isArray(res[5]) ? res[5] : [];

      // 1. Subscriptions Analytics
      var activeSubs = subs.filter(function(s){ return (s.status||'').toLowerCase() === 'active'; }).length;
      var expiredSubs = subs.filter(function(s){ return (s.status||'').toLowerCase() === 'expired'; }).length;
      var elActiveSubs = document.getElementById('statActiveSubs');
      if (elActiveSubs) elActiveSubs.textContent = activeSubs.toLocaleString();
      var elActiveSubsSub = document.getElementById('statActiveSubsSub');
      if (elActiveSubsSub) elActiveSubsSub.textContent = activeSubs + ' active / ' + subs.length + ' total subs';

      var elDbSubsTotal = document.getElementById('dbSubsTotal');
      if (elDbSubsTotal) elDbSubsTotal.textContent = subs.length.toLocaleString();
      var elDbSubsSub = document.getElementById('dbSubsSub');
      if (elDbSubsSub) elDbSubsSub.textContent = activeSubs + ' active / ' + expiredSubs + ' expired';

      // 2. Payments & Confirmed Revenue Analytics
      var succeededPays = pays.filter(function(p){
        var st = (p.status||'').toLowerCase();
        return st === 'succeeded' || st === 'completed';
      });
      var pendingPays = pays.filter(function(p){
        var st = (p.status||'').toLowerCase();
        return st === 'pending';
      });

      var sumRevUsd = 0;
      succeededPays.forEach(function(p){
        sumRevUsd += parseFloat(p.amount_usd || 0);
      });

      var elRev = document.getElementById('statConfirmedRevenue');
      if (elRev) elRev.textContent = '$' + sumRevUsd.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });

      var elPendPay = document.getElementById('statPendingPayments');
      if (elPendPay) elPendPay.textContent = pendingPays.length.toLocaleString();

      var elDbPayTotal = document.getElementById('dbPayTotal');
      if (elDbPayTotal) elDbPayTotal.textContent = pays.length.toLocaleString();
      var elDbPaySub = document.getElementById('dbPaySub');
      if (elDbPaySub) elDbPaySub.textContent = succeededPays.length + ' succeeded ($' + sumRevUsd.toFixed(2) + ')';

      // 3. KYC Analytics
      var pendingKyc = kyc.filter(function(k){
        var st = (k.status||'').toLowerCase();
        return st === 'pending' || st === 'in review' || st === 'in progress' || st === 'resubmitted';
      }).length;
      var approvedKyc = kyc.filter(function(k){
        var st = (k.status||'').toLowerCase();
        return st === 'approved';
      }).length;

      var elPendKyc = document.getElementById('statPendingKyc');
      if (elPendKyc) elPendKyc.textContent = pendingKyc.toLocaleString();

      var elDbKycTotal = document.getElementById('dbKycTotal');
      if (elDbKycTotal) elDbKycTotal.textContent = kyc.length.toLocaleString();
      var elDbKycSub = document.getElementById('dbKycSub');
      if (elDbKycSub) elDbKycSub.textContent = approvedKyc + ' approved / ' + pendingKyc + ' in review';

      // 4. Accounts & Reconstructed Positions
      var elDbAccs = document.getElementById('dbAccountsTotal');
      if (elDbAccs) elDbAccs.textContent = accs.length.toLocaleString();
      var elDbAccsSub = document.getElementById('dbAccountsSub');
      if (elDbAccsSub) elDbAccsSub.textContent = accs.length + ' live MT5 accounts';

      var elDbPos = document.getElementById('dbPositionsTotal');
      if (elDbPos) elDbPos.textContent = pos.length.toLocaleString();
      var elDbPosSub = document.getElementById('dbPositionsSub');
      if (elDbPosSub) elDbPosSub.textContent = pos.length + ' historical & active positions';

      // 5. User Profiles Detailed
      var activeUsers = users.filter(function(u){ return (u.status||'').toLowerCase() === 'active'; }).length;
      var suspendedUsers = users.filter(function(u){ return (u.status||'').toLowerCase() === 'suspended'; }).length;
      var elDbUsers = document.getElementById('dbUsersTotal');
      if (elDbUsers) elDbUsers.textContent = users.length.toLocaleString();
      var elDbUsersSub = document.getElementById('dbUsersSub');
      if (elDbUsersSub) elDbUsersSub.textContent = activeUsers + ' active / ' + suspendedUsers + ' suspended';

      // Load activity feed
      loadRecentActivity();
    }).catch(function(e){
      console.warn('Live KPI load note:', e);
    });
  }

  /* ── Dashboard Stats ── */
  function loadDashboard() {
    var syncEl = document.getElementById('chartSyncText');
    if (syncEl) syncEl.textContent = 'Synchronizing with database...';

    loadPlatformKpis();

    var days = trendChartState.days || 30;

    // Use direct database aggregation RPC for authoritative performance metrics
    fetch(SB_URL + '/rest/v1/rpc/get_admin_dashboard_analytics', {
      method: 'POST',
      headers: {
        'apikey': SB_KEY,
        'Authorization': getAuthBearer(),
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ p_days: days })
    })
    .then(function(r) {
      if (!r.ok) throw new Error('Database analytics query returned status ' + r.status);
      return r.json();
    })
    .then(function(data) {
      if (!data || typeof data !== 'object') throw new Error('Invalid analytics response format');

      var total = data.total_users || 0;
      var newWeek = data.new_this_week || 0;
      var activeWeek = data.active_this_week || newWeek;
      var newToday = data.new_today || 0;

      var elTotal = document.getElementById('statTotal');
      if (elTotal) elTotal.textContent = total.toLocaleString();
      var elActive = document.getElementById('statActive');
      if (elActive) elActive.textContent = activeWeek.toLocaleString();
      var elNewWeek = document.getElementById('statNewWeek');
      if (elNewWeek) elNewWeek.textContent = newWeek.toLocaleString();
      var elNewToday = document.getElementById('statNewToday');
      if (elNewToday) elNewToday.textContent = newToday.toLocaleString();

      if (syncEl) {
        syncEl.textContent = 'Synchronized with Supabase DB at ' + (data.sync_time || new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }));
      }

      trendChartState.dbMetrics = data;
      trendChartState.trendSeries = Array.isArray(data.trend) ? data.trend : [];
      initTrendChartControls();
      renderTrendGraph();
    })
    .catch(function(e) {
      console.warn('RPC analytics failed, falling back to client query:', e);
      if (syncEl) syncEl.textContent = 'Data connection offline: ' + e.message;

      // Fallback: client-side fetch if RPC is unavailable
      var p1 = sbGetAll('profiles', 'id,created_at').catch(function(){ return []; });
      var p2 = fetchAllAuthUsers().catch(function(){ return []; });
      var p3 = sbGet('payments', 'select=*&order=created_at.desc&limit=500').catch(function(){ return []; });

      Promise.all([p1, p2, p3]).then(function(results) {
        var profileList = Array.isArray(results[0]) ? results[0] : [];
        var authList = Array.isArray(results[1]) ? results[1] : [];
        var paymentList = Array.isArray(results[2]) ? results[2] : [];

        var profileMap = {};
        profileList.forEach(function(p){ if(p.id) profileMap[p.id] = p; });

        var mergedUsers = profileList.slice();
        authList.forEach(function(au){
          if(au.id && !profileMap[au.id]){
            mergedUsers.push({
              id: au.id,
              created_at: au.created_at || au.confirmed_at || new Date().toISOString()
            });
          }
        });

        var now = Date.now();
        var weekAgo = now - 7 * 86400000;
        var todayStart = new Date(); todayStart.setHours(0,0,0,0);
        var total = mergedUsers.length;
        var newWeek = mergedUsers.filter(function(u){ return u.created_at && new Date(u.created_at).getTime() > weekAgo; }).length;
        var newToday = mergedUsers.filter(function(u){ return u.created_at && new Date(u.created_at).getTime() >= todayStart.getTime(); }).length;

        var elTotal = document.getElementById('statTotal');
        if (elTotal) elTotal.textContent = total.toLocaleString();
        var elActive = document.getElementById('statActive');
        if (elActive) elActive.textContent = newWeek.toLocaleString();
        var elNewWeek = document.getElementById('statNewWeek');
        if (elNewWeek) elNewWeek.textContent = newWeek.toLocaleString();
        var elNewToday = document.getElementById('statNewToday');
        if (elNewToday) elNewToday.textContent = newToday.toLocaleString();

        trendChartState.users = mergedUsers;
        trendChartState.payments = paymentList;
        initTrendChartControls();
        renderTrendGraph();
      });
    });
  }

  /* ── Modern Financial Spline Area Graph Engine ── */
  var trendChartState = {
    users: [],
    payments: [],
    metric: 'users', // 'users' or 'revenue'
    days: 30,
    hoverIdx: -1,
    points: []
  };

  var _controlsBound = false;
  function initTrendChartControls() {
    if (_controlsBound) return;
    _controlsBound = true;

    // Time-range selector buttons
    document.querySelectorAll('.chart-range-btn').forEach(function(btn) {
      btn.addEventListener('click', function() {
        document.querySelectorAll('.chart-range-btn').forEach(function(b){ b.classList.remove('active'); });
        this.classList.add('active');
        trendChartState.days = parseInt(this.dataset.days, 10) || 30;
        trendChartState.hoverIdx = -1;
        loadDashboard();
      });
    });

    // Metric selector buttons (Registrations vs Revenue)
    document.querySelectorAll('.chart-metric-btn').forEach(function(btn) {
      btn.addEventListener('click', function() {
        document.querySelectorAll('.chart-metric-btn').forEach(function(b){ b.classList.remove('active'); });
        this.classList.add('active');
        trendChartState.metric = this.dataset.metric || 'users';
        trendChartState.hoverIdx = -1;
        renderTrendGraph();
      });
    });

    window.addEventListener('resize', function() {
      if ((trendChartState.users && trendChartState.users.length) || (trendChartState.payments && trendChartState.payments.length)) {
        renderTrendGraph();
      }
    });
  }

  function buildTrendChart(users) {
    if (Array.isArray(users)) {
      trendChartState.users = users;
    }
    initTrendChartControls();
    renderTrendGraph();
  }

  function renderTrendGraph() {
    var canvas = document.getElementById('trendChart');
    if (!canvas || !canvas.getContext) return;
    var ctx = canvas.getContext('2d');
    var isLight = document.documentElement.getAttribute('data-theme') === 'light';
    var metric = trendChartState.metric || 'users';
    var days = trendChartState.days || 30;
    var emptyEl = document.getElementById('trendChartEmpty');

    var counts = [];
    var labels = [];
    var fullDates = [];
    var now = new Date();

    // Prefer direct database time-series buckets if available from RPC
    if (trendChartState.trendSeries && trendChartState.trendSeries.length > 0) {
      trendChartState.trendSeries.forEach(function(item) {
        labels.push(item.label || item.date);
        fullDates.push(item.full_date || item.date);
        counts.push(metric === 'revenue' ? parseFloat(item.revenue || 0) : parseInt(item.users || 0, 10));
      });
    } else if (days === 1) {
      // 1 Day mode fallback: 24 hourly buckets
      for (var h = 23; h >= 0; h--) {
        var startH = new Date(now.getTime() - (h + 1) * 3600000);
        var endH = new Date(now.getTime() - h * 3600000);
        labels.push(endH.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }));
        fullDates.push(endH.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }) + ' ' + endH.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }));

        if (metric === 'users') {
          var uCount = (trendChartState.users || []).filter(function(u){
            if (!u.created_at) return false;
            var t = new Date(u.created_at).getTime();
            return t >= startH.getTime() && t < endH.getTime();
          }).length;
          counts.push(uCount);
        } else {
          var revSum = 0;
          (trendChartState.payments || []).forEach(function(p){
            if (p.created_at && (p.status === 'succeeded' || !p.status)) {
              var t = new Date(p.created_at).getTime();
              if (t >= startH.getTime() && t < endH.getTime()) {
                revSum += parseFloat(p.amount_kes || 0);
              }
            }
          });
          counts.push(revSum);
        }
      }
    } else {
      // Multi-day mode fallback: daily buckets
      for (var i = days - 1; i >= 0; i--) {
        var d = new Date(now);
        d.setDate(d.getDate() - i);
        var dayStr = d.toISOString().slice(0, 10);
        labels.push(d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }));
        fullDates.push(d.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' }));

        if (metric === 'users') {
          var uCount = (trendChartState.users || []).filter(function(u){
            return u.created_at && u.created_at.slice(0, 10) === dayStr;
          }).length;
          counts.push(uCount);
        } else {
          var revSum = 0;
          (trendChartState.payments || []).forEach(function(p){
            if (p.created_at && p.created_at.slice(0, 10) === dayStr && (p.status === 'succeeded' || !p.status)) {
              revSum += parseFloat(p.amount_kes || 0);
            }
          });
          counts.push(revSum);
        }
      }
    }

    var totalPeriod = counts.reduce(function(a, b){ return a + b; }, 0);
    var avgDaily = days === 1 ? (totalPeriod / 24).toFixed(1) : (totalPeriod / days).toFixed(1);
    var maxVal = Math.max.apply(null, counts.concat([1]));

    // Update KPI chip metrics and Main Financial / Metric Summary
    var elPeriod = document.getElementById('chartPeriodTotal');
    var elAvg = document.getElementById('chartDailyAvg');
    var elPeak = document.getElementById('chartPeakDay');
    var elSummaryLabel = document.getElementById('chartSummaryLabel');
    var elSummaryVal = document.getElementById('chartSummaryVal');
    var elSubtitle = document.getElementById('chartSubtitle');

    var totalUsersVal = (trendChartState.dbMetrics && trendChartState.dbMetrics.total_users != null)
      ? trendChartState.dbMetrics.total_users
      : ((trendChartState.users || []).length);
    var totalRevVal = (trendChartState.dbMetrics && trendChartState.dbMetrics.total_revenue != null)
      ? trendChartState.dbMetrics.total_revenue
      : totalPeriod;

    if (metric === 'users') {
      if (elSummaryLabel) elSummaryLabel.textContent = 'TOTAL REGISTERED TRADERS';
      if (elSummaryVal) elSummaryVal.textContent = totalUsersVal.toLocaleString();
      if (elSubtitle) elSubtitle.textContent = 'Real-time analytical spline trajectory based on registered trader activity';
      if (elPeriod) elPeriod.textContent = totalPeriod.toLocaleString() + ' users';
      if (elAvg) elAvg.textContent = avgDaily + (days === 1 ? ' / hr' : ' / day');
      if (elPeak) elPeak.textContent = maxVal.toLocaleString() + ' max';
    } else {
      var periodText = days === 1 ? 'TODAY' : days + ' DAYS';
      if (elSummaryLabel) elSummaryLabel.textContent = 'TOTAL PLATFORM REVENUE (' + periodText + ')';
      if (elSummaryVal) elSummaryVal.textContent = 'KES ' + Math.round(totalRevVal).toLocaleString();
      if (elSubtitle) elSubtitle.textContent = 'Real-time analytical spline trajectory based on gross payment transaction volume';
      if (elPeriod) elPeriod.textContent = 'KES ' + Math.round(totalPeriod).toLocaleString();
      if (elAvg) elAvg.textContent = 'KES ' + Math.round(avgDaily).toLocaleString() + (days === 1 ? ' / hr' : ' / day');
      if (elPeak) elPeak.textContent = 'KES ' + Math.round(maxVal).toLocaleString() + ' max';
    }

    // Toggle empty state if dataset has no recorded elements
    if (emptyEl) {
      if (totalPeriod === 0 && (!trendChartState.trendSeries || trendChartState.trendSeries.length === 0) && (trendChartState.users.length === 0 && trendChartState.payments.length === 0)) {
        emptyEl.style.display = 'flex';
      } else {
        emptyEl.style.display = 'none';
      }
    }

    // High DPI Canvas Scaling
    var dpr = window.devicePixelRatio || 1;
    var parent = canvas.parentElement;
    var cssW = parent ? parent.clientWidth : 600;
    var cssH = 240;

    canvas.width = cssW * dpr;
    canvas.height = cssH * dpr;
    canvas.style.width = cssW + 'px';
    canvas.style.height = cssH + 'px';

    ctx.save();
    ctx.scale(dpr, dpr);

    var pad = { top: 25, right: 20, bottom: 35, left: metric === 'revenue' ? 64 : 42 };
    var chartW = cssW - pad.left - pad.right;
    var chartH = cssH - pad.top - pad.bottom;

    ctx.clearRect(0, 0, cssW, cssH);

    // Subtle horizontal gridlines and Y-axis labels
    var gridSteps = 4;
    var yMax = Math.ceil(maxVal * 1.2) || (metric === 'revenue' ? 1000 : 1);
    ctx.lineWidth = 1;
    ctx.font = '10px Inter, system-ui, -apple-system, sans-serif';
    ctx.textAlign = 'right';

    for (var g = 0; g <= gridSteps; g++) {
      var gy = pad.top + chartH - (chartH * (g / gridSteps));
      ctx.strokeStyle = isLight ? 'rgba(16, 42, 42, 0.08)' : 'rgba(255, 255, 255, 0.05)';
      ctx.beginPath();
      ctx.moveTo(pad.left, gy);
      ctx.lineTo(cssW - pad.right, gy);
      ctx.stroke();

      ctx.fillStyle = isLight ? '#526579' : 'rgba(255, 255, 255, 0.45)';
      var rawYVal = Math.round((yMax * g) / gridSteps);
      var valLabel = rawYVal;
      if (metric === 'revenue') {
        if (rawYVal >= 1000000) valLabel = (rawYVal / 1000000).toFixed(1) + 'M';
        else if (rawYVal >= 1000) valLabel = Math.round(rawYVal / 1000) + 'k';
        valLabel = 'KES ' + valLabel;
      }
      ctx.fillText(valLabel, pad.left - 8, gy + 3.5);
    }

    // Calculate coordinate points
    var points = [];
    var totalPoints = counts.length;
    var stepX = chartW / Math.max(1, (totalPoints - 1));
    for (var idx = 0; idx < totalPoints; idx++) {
      var px = pad.left + idx * stepX;
      var py = pad.top + chartH - ((counts[idx] / yMax) * chartH);
      points.push({
        x: px,
        y: py,
        count: counts[idx],
        label: labels[idx],
        fullDate: fullDates[idx],
        metric: metric
      });
    }
    trendChartState.points = points;

    // Draw Smooth Spline Gradient Area Fill
    if (points.length > 1) {
      var grad = ctx.createLinearGradient(0, pad.top, 0, pad.top + chartH);
      if (isLight) {
        grad.addColorStop(0, 'rgba(0, 87, 184, 0.20)');
        grad.addColorStop(0.6, 'rgba(0, 87, 184, 0.04)');
        grad.addColorStop(1, 'rgba(0, 87, 184, 0.00)');
        ctx.strokeStyle = '#0057B8';
      } else {
        grad.addColorStop(0, 'rgba(50, 132, 255, 0.28)');
        grad.addColorStop(0.6, 'rgba(50, 132, 255, 0.06)');
        grad.addColorStop(1, 'rgba(50, 132, 255, 0.00)');
        ctx.strokeStyle = '#3284FF';
      }
      ctx.lineWidth = 2.5;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';

      ctx.beginPath();
      ctx.moveTo(points[0].x, pad.top + chartH);
      ctx.lineTo(points[0].x, points[0].y);

      for (var p = 0; p < points.length - 1; p++) {
        var p0 = points[p === 0 ? p : p - 1];
        var p1 = points[p];
        var p2 = points[p + 1];
        var p3 = points[p + 2 < points.length ? p + 2 : p + 1];

        var cp1x = p1.x + (p2.x - p0.x) / 6;
        var cp1y = p1.y + (p2.y - p0.y) / 6;
        var cp2x = p2.x - (p3.x - p1.x) / 6;
        var cp2y = p2.y - (p3.y - p1.y) / 6;

        ctx.bezierCurveTo(cp1x, cp1y, cp2x, cp2y, p2.x, p2.y);
      }

      ctx.lineTo(points[points.length - 1].x, pad.top + chartH);
      ctx.closePath();
      ctx.fillStyle = grad;
      ctx.fill();

      // Draw Smooth Stroke Line
      ctx.beginPath();
      ctx.moveTo(points[0].x, points[0].y);
      for (var p = 0; p < points.length - 1; p++) {
        var p0 = points[p === 0 ? p : p - 1];
        var p1 = points[p];
        var p2 = points[p + 1];
        var p3 = points[p + 2 < points.length ? p + 2 : p + 1];

        var cp1x = p1.x + (p2.x - p0.x) / 6;
        var cp1y = p1.y + (p2.y - p0.y) / 6;
        var cp2x = p2.x - (p3.x - p1.x) / 6;
        var cp2y = p2.y - (p3.y - p1.y) / 6;

        ctx.bezierCurveTo(cp1x, cp1y, cp2x, cp2y, p2.x, p2.y);
      }
      ctx.stroke();
    }

    // X-Axis Date Labels (adaptive distribution)
    ctx.fillStyle = isLight ? '#526579' : 'rgba(255, 255, 255, 0.45)';
    ctx.font = '10px Inter, system-ui, -apple-system, sans-serif';
    ctx.textAlign = 'center';
    var labelInterval = days === 1 ? 4 : (days <= 7 ? 1 : (days <= 14 ? 2 : (days <= 30 ? 5 : (days <= 90 ? 15 : (days <= 180 ? 30 : 60)))));

    points.forEach(function(pt, idx) {
      if (idx % labelInterval === 0 || idx === points.length - 1) {
        ctx.fillText(pt.label, pt.x, cssH - 12);
      }
    });

    // Draw active hover guide crosshair and pulsating point
    var hIdx = trendChartState.hoverIdx;
    if (hIdx >= 0 && hIdx < points.length) {
      var hPoint = points[hIdx];

      // Vertical guide line
      ctx.strokeStyle = isLight ? 'rgba(0, 87, 184, 0.35)' : 'rgba(50, 132, 255, 0.45)';
      ctx.lineWidth = 1;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.moveTo(hPoint.x, pad.top);
      ctx.lineTo(hPoint.x, pad.top + chartH);
      ctx.stroke();
      ctx.setLineDash([]); // reset dash

      // Outer glow circle
      ctx.beginPath();
      ctx.arc(hPoint.x, hPoint.y, 8, 0, Math.PI * 2);
      ctx.fillStyle = isLight ? 'rgba(0, 87, 184, 0.18)' : 'rgba(50, 132, 255, 0.25)';
      ctx.fill();

      // Inner solid point
      ctx.beginPath();
      ctx.arc(hPoint.x, hPoint.y, 4.5, 0, Math.PI * 2);
      ctx.fillStyle = isLight ? '#FFFFFF' : '#080A0B';
      ctx.fill();
      ctx.strokeStyle = isLight ? '#0057B8' : '#3284FF';
      ctx.lineWidth = 2.5;
      ctx.stroke();
    }

    ctx.restore();
    setupChartHoverInteractions(canvas, points);
  }

  function setupChartHoverInteractions(canvas, points) {
    if (canvas._hoverBound) return;
    canvas._hoverBound = true;
    var tooltip = document.getElementById('trendChartTooltip');

    canvas.addEventListener('mousemove', function(e) {
      var rect = canvas.getBoundingClientRect();
      var mouseX = e.clientX - rect.left;
      var mouseY = e.clientY - rect.top;

      var currentPts = trendChartState.points || [];
      if (!currentPts.length) return;

      // Find closest point
      var closestIdx = -1;
      var minDist = Infinity;
      currentPts.forEach(function(pt, idx) {
        var dist = Math.abs(pt.x - mouseX);
        if (dist < minDist) {
          minDist = dist;
          closestIdx = idx;
        }
      });

      if (closestIdx !== -1 && minDist < 45) {
        trendChartState.hoverIdx = closestIdx;
        renderTrendGraph();

        if (tooltip) {
          var pt = currentPts[closestIdx];
          var valFormatted = pt.metric === 'revenue'
            ? '<span>KES ' + Math.round(pt.count).toLocaleString() + '</span> revenue'
            : '<span>' + pt.count.toLocaleString() + '</span> new registration' + (pt.count === 1 ? '' : 's');

          tooltip.innerHTML = '<div class="chart-tooltip__date">' + esc(pt.fullDate) + '</div><div class="chart-tooltip__val">' + valFormatted + '</div>';
          tooltip.style.display = 'block';

          // Clamp tooltip inside container
          var wrap = canvas.parentElement;
          var wrapW = wrap ? wrap.clientWidth : 600;
          var tipW = 160;
          var leftPos = Math.max(12, Math.min(pt.x - (tipW / 2), wrapW - tipW - 12));
          tooltip.style.left = leftPos + 'px';
          tooltip.style.top = Math.max(8, pt.y - 48) + 'px';
        }
      } else {
        hideTooltip();
      }
    });

    canvas.addEventListener('mouseleave', function() {
      hideTooltip();
    });

    function hideTooltip() {
      if (trendChartState.hoverIdx !== -1) {
        trendChartState.hoverIdx = -1;
        renderTrendGraph();
      }
      if (tooltip) tooltip.style.display = 'none';
    }
  }

  /* ── Users ── */
  var usersPage = 0; var usersPerPage = 20; var allUsers = [];
  function loadUsers() {
    sbGetAll('profiles', '*').then(function(profiles){
      var profileList = Array.isArray(profiles) ? profiles : [];
      return fetchAllAuthUsers().then(function(authUsers){
        var authList = Array.isArray(authUsers) ? authUsers : [];
        var profileMap = {};
        profileList.forEach(function(p){ if(p.id) profileMap[p.id] = p; });

        var merged = profileList.slice();
        var authMap = {};
        authList.forEach(function(au){
          authMap[au.id] = au;
          if(au.id && !profileMap[au.id]){
            merged.push({
              id: au.id,
              email: au.email,
              username: (au.user_metadata && au.user_metadata.username) || (au.email ? au.email.split('@')[0] : 'User'),
              first_name: (au.user_metadata && au.user_metadata.first_name) || '',
              last_name: (au.user_metadata && au.user_metadata.last_name) || '',
              country_code: (au.user_metadata && au.user_metadata.country_code) || '',
              phone: au.phone || (au.user_metadata && au.user_metadata.phone) || '',
              role: 'user',
              status: 'active',
              created_at: au.created_at || au.confirmed_at || new Date().toISOString(),
              last_login: au.last_sign_in_at || null
            });
          }
        });

        merged.forEach(function(u){
          var au = authMap[u.id];
          if (au) {
            if (!u.email && au.email) u.email = au.email;
            if (au.last_sign_in_at) u.last_login = au.last_sign_in_at;
            if (!u.phone && au.phone) u.phone = au.phone;
          }
        });

        allUsers = merged;
        populateUserDatalists();
        renderUsers();
      }).catch(function(){
        allUsers = profileList;
        populateUserDatalists();
        renderUsers();
      });
    }).catch(function(e){ console.error('Users load error:', e); });
  }
  function fetchAllAuthUsers() {
    // Client-side authentication uses standard RLS on public.profiles
    // Calling /auth/v1/admin/users requires service_role key; skip when running client-side with anon key
    return Promise.resolve([]);
  }
  function renderUsers() {
    var search = (document.getElementById('userSearch') ? document.getElementById('userSearch').value : '').toLowerCase().trim();
    var filterStatus = document.getElementById('userFilterStatus') ? document.getElementById('userFilterStatus').value : 'all';
    var sortBy = document.getElementById('userSortBy') ? document.getElementById('userSortBy').value : 'joined_desc';

    var filtered = allUsers.filter(function(u){
      var matchesSearch = !search ||
        (u.username||'').toLowerCase().includes(search) ||
        (u.email||'').toLowerCase().includes(search) ||
        (u.first_name||'').toLowerCase().includes(search) ||
        (u.last_name||'').toLowerCase().includes(search) ||
        (u.phone||'').includes(search);
      if (!matchesSearch) return false;

      var st = (u.status || 'active').toLowerCase();
      var role = (u.role || 'user').toLowerCase();

      if (filterStatus === 'active') return st === 'active';
      if (filterStatus === 'suspended') return st === 'suspended';
      if (filterStatus === 'admin') return role === 'admin' || role === 'super_admin';
      if (filterStatus === 'user') return role !== 'admin' && role !== 'super_admin';
      return true;
    });

    // Sorting logic
    filtered.sort(function(a, b) {
      if (sortBy === 'joined_asc') {
        return new Date(a.created_at || 0).getTime() - new Date(b.created_at || 0).getTime();
      } else if (sortBy === 'name_asc') {
        var nameA = (a.username || a.first_name || a.email || '').toLowerCase();
        var nameB = (b.username || b.first_name || b.email || '').toLowerCase();
        return nameA.localeCompare(nameB);
      } else { // joined_desc
        return new Date(b.created_at || 0).getTime() - new Date(a.created_at || 0).getTime();
      }
    });

    var totalPages = Math.ceil(filtered.length / usersPerPage) || 1;
    if (usersPage >= totalPages) usersPage = totalPages - 1;
    if (usersPage < 0) usersPage = 0;

    var tbody = document.getElementById('userTableBody');
    var start = usersPage * usersPerPage;
    var page = filtered.slice(start, start + usersPerPage);

    if (!page.length) {
      tbody.innerHTML = '<tr><td colspan="9" class="table-empty">No users found matching criteria.</td></tr>';
      document.getElementById('tableCount').textContent = '0 users';
      var pagEl = document.getElementById('pagination');
      if (pagEl) pagEl.innerHTML = '';
      return;
    }

    tbody.innerHTML = page.map(function(u){
      var lastLogin = u.last_login ? fmtDate(u.last_login) : '--';
      var country = countryName(u.country_code);
      var statusVal = (u.status || 'active').toLowerCase();
      var isSuspended = statusVal === 'suspended';
      var isDeleted = statusVal === 'deleted';

      var actionsHtml = '<button class="btn-primary-sm" onclick="viewUser(\''+u.id+'\')">View</button> ';
      if (!isDeleted) {
        if (isSuspended) {
          actionsHtml += '<button class="btn-primary-sm" style="background:#f59e0b;border-color:#f59e0b;margin-left:2px;" onclick="reinstateUser(\''+u.id+'\')">Reinstate</button> ';
        } else {
          actionsHtml += '<button class="btn-primary-sm" style="background:#d97706;border-color:#d97706;margin-left:2px;" onclick="openSuspendUserModal(\''+u.id+'\')">Suspend</button> ';
        }
        actionsHtml += '<button class="btn-primary-sm" style="background:#ef4444;border-color:#ef4444;margin-left:2px;" onclick="openDeleteUserModal(\''+u.id+'\')">Delete</button>';
      } else {
        actionsHtml += '<span style="font-size:0.75rem;color:#94a3b8;font-style:italic;">Deleted</span>';
      }

      return '<tr>'
        + '<td data-label="Name"><strong>'+esc(u.username||u.first_name||'--')+'</strong></td>'
        + '<td data-label="Email">'+esc(u.email||'--')+'</td>'
        + '<td data-label="Phone">'+esc(u.phone||'--')+'</td>'
        + '<td data-label="Country">'+country+'</td>'
        + '<td data-label="Role">'+esc(u.role||'user')+'</td>'
        + '<td data-label="Joined">'+fmtDate(u.created_at)+'</td>'
        + '<td data-label="Last Login">'+lastLogin+'</td>'
        + '<td data-label="Status"><span class="account-status account-status--'+statusVal+'">'+esc(statusVal)+'</span></td>'
        + '<td data-label="Actions" style="white-space:nowrap;">'+actionsHtml+'</td>'
        + '</tr>';
    }).join('');

    var startItem = filtered.length > 0 ? (start + 1) : 0;
    var endItem = Math.min(start + usersPerPage, filtered.length);
    document.getElementById('tableCount').textContent = 'Showing ' + startItem + ' - ' + endItem + ' of ' + filtered.length + ' users';

    // Render pagination buttons
    var pagEl = document.getElementById('pagination');
    if (pagEl) {
      var pagHtml = '';
      pagHtml += '<button type="button" class="btn-page" ' + (usersPage === 0 ? 'disabled' : '') + ' onclick="window.setUsersPage(' + (usersPage - 1) + ')">&larr; Prev</button>';

      var pStart = Math.max(0, usersPage - 2);
      var pEnd = Math.min(totalPages, pStart + 5);
      if (pEnd - pStart < 5) pStart = Math.max(0, pEnd - 5);

      for (var pIdx = pStart; pIdx < pEnd; pIdx++) {
        pagHtml += '<button type="button" class="btn-page ' + (pIdx === usersPage ? 'active' : '') + '" onclick="window.setUsersPage(' + pIdx + ')">' + (pIdx + 1) + '</button>';
      }

      pagHtml += '<button type="button" class="btn-page" ' + (usersPage >= totalPages - 1 ? 'disabled' : '') + ' onclick="window.setUsersPage(' + (usersPage + 1) + ')">Next &rarr;</button>';
      pagEl.innerHTML = pagHtml;
    }
  }

  window.setUsersPage = function(page) {
    usersPage = page;
    renderUsers();
  };

  var userSearch = document.getElementById('userSearch');
  if (userSearch) userSearch.addEventListener('input', function(){ usersPage=0; renderUsers(); });
  var userFilterStatus = document.getElementById('userFilterStatus');
  if (userFilterStatus) userFilterStatus.addEventListener('change', function(){ usersPage=0; renderUsers(); });
  var userSortBy = document.getElementById('userSortBy');
  if (userSortBy) userSortBy.addEventListener('change', function(){ usersPage=0; renderUsers(); });
  var refreshBtn = document.getElementById('refreshBtn');
  if (refreshBtn) refreshBtn.addEventListener('click', function(){ loaded.users=false; loadUsers(); });

  window.viewUser = function(id) {
    var u = allUsers.find(function(x){return x.id===id;});
    if (!u) return;
    document.getElementById('modalUsername').textContent = u.username || u.email || 'User';
    document.getElementById('modalBody').innerHTML = '<div style="display:grid;gap:10px;font-size:.88rem;">'
      + '<div><strong>Email:</strong> '+esc(u.email||'--')+'</div>'
      + '<div><strong>Phone:</strong> '+esc(u.phone||'--')+'</div>'
      + '<div><strong>Role:</strong> '+esc(u.role||'user')+'</div>'
      + '<div><strong>Status:</strong> '+esc(u.status||'active')+'</div>'
      + '<div><strong>Joined:</strong> '+fmtDate(u.created_at)+'</div>'
      + '<div><strong>Last Login:</strong> '+(u.last_sign_in_at ? fmtDate(u.last_sign_in_at) : (u.last_login ? fmtDate(u.last_login) : '--'))+'</div>'
      + '<div><strong>Country:</strong> '+countryName(u.country_code)+'</div>'
      + '</div>';
    openModal('userModal');
  };

  /* ── User Suspend & Delete Actions ── */
  window.openSuspendUserModal = function(id) {
    var u = allUsers.find(function(x){ return x.id === id; });
    if (!u) return;
    document.getElementById('suspendUserId').value = u.id;
    document.getElementById('suspendReason').value = '';
    document.getElementById('suspendModalUserInfo').textContent = 'User: ' + (u.username || u.email || id) + ' (' + (u.email || 'No email') + ')';
    openModal('suspendUserModal');
  };

  window.openDeleteUserModal = function(id) {
    var u = allUsers.find(function(x){ return x.id === id; });
    if (!u) return;
    document.getElementById('deleteUserId').value = u.id;
    document.getElementById('deleteTargetEmail').value = u.email || '';
    document.getElementById('deleteConfirmationInput').value = '';
    document.getElementById('deleteReason').value = '';
    document.getElementById('deleteModalUserInfo').textContent = 'User: ' + (u.username || u.email || id) + ' (' + (u.email || 'No email') + ')';
    openModal('deleteUserModal');
  };

  window.reinstateUser = function(id) {
    var u = allUsers.find(function(x){ return x.id === id; });
    if (!u) return;
    if (!confirm('Are you sure you want to reinstate user "' + (u.email || u.username || id) + '"?')) return;

    fetch('api/user-management.php', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'reinstate', user_id: id })
    }).then(function(r){ return r.json(); }).then(function(res){
      if (res.success) {
        alert(res.message || 'User reinstated successfully.');
        loaded.users = false;
        loadUsers();
      } else {
        alert('Error: ' + (res.error || 'Failed to reinstate user.'));
      }
    }).catch(function(err){
      alert('Network error while reinstating user.');
    });
  };

  var suspendForm = document.getElementById('suspendUserForm');
  if (suspendForm) {
    suspendForm.addEventListener('submit', function(e){
      e.preventDefault();
      var userId = document.getElementById('suspendUserId').value;
      var reason = document.getElementById('suspendReason').value.trim();
      var submitBtn = document.getElementById('suspendSubmitBtn');

      if (reason.length < 5) {
        alert('Please provide a suspension reason of at least 5 characters.');
        return;
      }

      submitBtn.disabled = true;
      submitBtn.textContent = 'Suspending...';

      fetch('api/user-management.php', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'suspend', user_id: userId, reason: reason })
      }).then(function(r){ return r.json(); }).then(function(res){
        submitBtn.disabled = false;
        submitBtn.textContent = 'Confirm Suspension';

        if (res.success) {
          closeModal('suspendUserModal');
          alert(res.message || 'User account suspended successfully.');
          loaded.users = false;
          loadUsers();
        } else {
          alert('Error: ' + (res.error || 'Failed to suspend user account.'));
        }
      }).catch(function(err){
        submitBtn.disabled = false;
        submitBtn.textContent = 'Confirm Suspension';
        alert('Network error while executing suspension.');
      });
    });
  }

  var deleteForm = document.getElementById('deleteUserForm');
  if (deleteForm) {
    deleteForm.addEventListener('submit', function(e){
      e.preventDefault();
      var userId = document.getElementById('deleteUserId').value;
      var targetEmail = document.getElementById('deleteTargetEmail').value;
      var confirmation = document.getElementById('deleteConfirmationInput').value.trim();
      var reason = document.getElementById('deleteReason').value.trim();
      var submitBtn = document.getElementById('deleteSubmitBtn');

      if (reason.length < 5) {
        alert('Please provide a mandatory deletion reason of at least 5 characters.');
        return;
      }

      submitBtn.disabled = true;
      submitBtn.textContent = 'Deleting...';

      fetch('api/user-management.php', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'delete',
          user_id: userId,
          target_email: targetEmail,
          confirmation: confirmation,
          reason: reason
        })
      }).then(function(r){ return r.json(); }).then(function(res){
        submitBtn.disabled = false;
        submitBtn.textContent = 'Confirm Soft-Delete';

        if (res.success) {
          closeModal('deleteUserModal');
          alert(res.message || 'User account deleted and PII anonymized successfully.');
          loaded.users = false;
          loadUsers();
        } else {
          alert('Error: ' + (res.error || 'Failed to delete user account.'));
        }
      }).catch(function(err){
        submitBtn.disabled = false;
        submitBtn.textContent = 'Confirm Soft-Delete';
        alert('Network error while deleting user.');
      });
    });
  }

  /* ── Payments ── */
  var allPayments = [];
  var payPage = 0;
  var payPerPage = 20;

  function loadPayments() {
    sbGet('payments', 'select=*&order=created_at.desc&limit=500').then(function(data){
      allPayments = Array.isArray(data) ? data : [];
      renderPayments();
    });
  }

  function renderPayments() {
    var search = (document.getElementById('paySearch') ? document.getElementById('paySearch').value : '').toLowerCase().trim();
    var filterStatus = document.getElementById('payFilterStatus') ? document.getElementById('payFilterStatus').value : 'all';

    var filtered = allPayments.filter(function(p){
      var matchesSearch = !search ||
        (p.plan||'').toLowerCase().includes(search) ||
        (p.merchant_txn_id||'').toLowerCase().includes(search) ||
        (p.user_id||'').toLowerCase().includes(search) ||
        (p.phone||'').includes(search);
      if (!matchesSearch) return false;

      var st = (p.status || '').toLowerCase();
      if (filterStatus === 'succeeded') return st === 'succeeded' || st === 'completed';
      if (filterStatus === 'pending') return st === 'pending';
      if (filterStatus === 'failed') return st === 'failed';
      return true;
    });

    var revenueUsd = 0;
    var completed = 0;
    var pending = 0;

    allPayments.forEach(function(p){
      var st = (p.status || '').toLowerCase();
      if (st === 'succeeded' || st === 'completed') {
        revenueUsd += parseFloat(p.amount_usd || 0);
        completed++;
      } else if (st === 'pending') {
        pending++;
      }
    });

    if (document.getElementById('payRevenue')) {
      document.getElementById('payRevenue').textContent = '$' + revenueUsd.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    }
    if (document.getElementById('payCompleted')) document.getElementById('payCompleted').textContent = completed;
    if (document.getElementById('payPending')) document.getElementById('payPending').textContent = pending;

    var totalPages = Math.ceil(filtered.length / payPerPage) || 1;
    if (payPage >= totalPages) payPage = totalPages - 1;
    if (payPage < 0) payPage = 0;

    var start = payPage * payPerPage;
    var page = filtered.slice(start, start + payPerPage);
    var tbody = document.getElementById('payTableBody');

    if (!page.length) {
      tbody.innerHTML = '<tr><td colspan="8" class="table-empty">No payments found matching criteria.</td></tr>';
      if (document.getElementById('payTableCount')) document.getElementById('payTableCount').textContent = '0 transactions';
      var pagEl = document.getElementById('payPagination');
      if (pagEl) pagEl.innerHTML = '';
      return;
    }

    tbody.innerHTML = page.map(function(p){
      var st = (p.status || 'pending').toLowerCase();
      var statusCls = (st === 'succeeded' || st === 'completed') ? 'active' : st === 'pending' ? 'pending' : 'inactive';
      var formattedAmt = p.amount_usd ? ('$' + Number(p.amount_usd).toFixed(2)) : ((p.currency || 'KES') + ' ' + Number(p.amount || 0).toLocaleString());

      return '<tr>'
        + '<td data-label="User">' + esc(p.user_id ? (p.user_id.substring(0, 16) + '...') : '--') + '</td>'
        + '<td data-label="Plan">' + esc(p.plan || '--') + '</td>'
        + '<td data-label="Amount" style="font-weight:600;color:var(--ink);">' + esc(formattedAmt) + '</td>'
        + '<td data-label="Status"><span class="account-status account-status--' + statusCls + '">' + esc(p.status || '--') + '</span></td>'
        + '<td data-label="Date">' + fmtDate(p.created_at) + '</td>'
        + '<td data-label="Phone">' + esc(p.phone || '--') + '</td>'
        + '<td data-label="Reference" style="font-family:var(--font-mono);font-size:.72rem">' + esc(p.merchant_txn_id || '--') + '</td>'
        + '<td data-label="Actions"><button class="btn-primary-sm" onclick="viewUser(\'' + p.user_id + '\')">User</button></td>'
        + '</tr>';
    }).join('');

    var startItem = filtered.length > 0 ? (start + 1) : 0;
    var endItem = Math.min(start + payPerPage, filtered.length);
    if (document.getElementById('payTableCount')) {
      document.getElementById('payTableCount').textContent = 'Showing ' + startItem + ' - ' + endItem + ' of ' + filtered.length + ' transactions';
    }

    var pagEl = document.getElementById('payPagination');
    if (pagEl) {
      var pagHtml = '';
      pagHtml += '<button type="button" class="btn-page" ' + (payPage === 0 ? 'disabled' : '') + ' onclick="window.setPayPage(' + (payPage - 1) + ')">&larr; Prev</button>';

      var pStart = Math.max(0, payPage - 2);
      var pEnd = Math.min(totalPages, pStart + 5);
      if (pEnd - pStart < 5) pStart = Math.max(0, pEnd - 5);

      for (var i = pStart; i < pEnd; i++) {
        pagHtml += '<button type="button" class="btn-page ' + (i === payPage ? 'active' : '') + '" onclick="window.setPayPage(' + i + ')">' + (i + 1) + '</button>';
      }

      pagHtml += '<button type="button" class="btn-page " ' + (payPage >= totalPages - 1 ? 'disabled' : '') + ' onclick="window.setPayPage(' + (payPage + 1) + ')">Next &rarr;</button>';
      pagEl.innerHTML = pagHtml;
    }
  }

  window.setPayPage = function(page) {
    payPage = page;
    renderPayments();
  };

  var paySearch = document.getElementById('paySearch');
  if (paySearch) paySearch.addEventListener('input', function(){ payPage=0; renderPayments(); });
  var payFilterStatus = document.getElementById('payFilterStatus');
  if (payFilterStatus) payFilterStatus.addEventListener('change', function(){ payPage=0; renderPayments(); });

  function populateUserDatalists() {
    var dl = document.getElementById('grantUserList');
    if (!dl) return;
    var seen = {};
    var html = '';
    allUsers.forEach(function(u){
      if (u.username && !seen[u.username.toLowerCase()]) {
        seen[u.username.toLowerCase()] = true;
        html += '<option value="' + esc(u.username) + '">' + esc(u.username) + (u.email ? ' (' + esc(u.email) + ')' : '') + '</option>';
      }
      if (u.email && !seen[u.email.toLowerCase()]) {
        seen[u.email.toLowerCase()] = true;
        html += '<option value="' + esc(u.email) + '">' + esc(u.email) + (u.username ? ' (@' + esc(u.username) + ')' : '') + '</option>';
      }
    });
    dl.innerHTML = html;
  }

  /* ── Safe Multi-Path Admin API Fetcher ── */
  var ADMIN_API_ENDPOINTS = [
    'https://admin.bmforexhub.exchange/api/subscription-management.php',
    'api/subscription-management.php',
    'api/admin/subscription-management.php',
    '../api/admin/subscription-management.php'
  ];

  function safeAdminFetch(payload, queryParams) {
    var qs = queryParams ? ('?' + new URLSearchParams(queryParams).toString()) : '';
    var isGet = !payload;
    var action = (queryParams && queryParams.action) || (payload && payload.action) || '';

    function querySupabaseDirectly() {
      if (action === 'list_elite' || action === 'list_elite_enrollments') {
        return sbGetAll('subscriptions', '*').then(function(rows) {
          var normalized = (rows || []).map(function(r) {
            return {
              id: r.id,
              user_id: r.user_id,
              username: r.username || 'Trader',
              email: r.customer_email || r.user_email || r.email || '',
              plan: r.plan_name || r.plan_id || r.plan_key || 'BM Elites',
              plan_name: r.plan_name || r.plan_id || r.plan_key || 'BM Elites',
              status: r.status || (r.is_active ? 'active' : 'expired'),
              starts_at: r.current_period_start || r.created_at,
              expires_at: r.current_period_end || r.expires_at || r.end_date,
              amount_usd: r.amount_usd || 0,
              amount_kes: r.amount_kes || 0,
              granted_by: r.granted_by || 'Admin',
              created_at: r.created_at,
              notes: r.notes || ''
            };
          });
          return { success: true, data: normalized };
        }).catch(function(err) {
          console.warn('Supabase subscriptions direct query note:', err);
          return { success: true, data: [] };
        });
      }
      if (action === 'list_copy_traders') {
        return sbGetAll('copy_traders', '*').then(function(rows) {
          return { success: true, data: rows || [] };
        }).catch(function() {
          return { success: true, data: [] };
        });
      }
      return Promise.reject(new Error('Subscription management service is currently offline or unreachable.'));
    }

    function tryFetch(idx) {
      if (idx >= ADMIN_API_ENDPOINTS.length) {
        return querySupabaseDirectly();
      }
      var url = ADMIN_API_ENDPOINTS[idx] + qs;
      var opts = {
        method: isGet ? 'GET' : 'POST',
        headers: {
          'Accept': 'application/json',
          'Content-Type': 'application/json'
        },
        credentials: 'same-origin'
      };
      if (!isGet) {
        opts.body = JSON.stringify(payload);
      }

      return fetch(url, opts).then(function(r) {
        if (!r.ok) {
          if (idx < ADMIN_API_ENDPOINTS.length - 1) {
            return tryFetch(idx + 1);
          }
          return querySupabaseDirectly();
        }
        return r.text().then(function(txt) {
          var trimmed = (txt || '').trim();
          // Detect static unexecuted PHP script or HTML error page
          if (trimmed.startsWith('<?php') || (trimmed.startsWith('<') && !trimmed.startsWith('<?xml'))) {
            if (idx < ADMIN_API_ENDPOINTS.length - 1) {
              return tryFetch(idx + 1);
            }
            return querySupabaseDirectly();
          }
          try {
            return JSON.parse(txt);
          } catch(err) {
            if (idx < ADMIN_API_ENDPOINTS.length - 1) {
              return tryFetch(idx + 1);
            }
            return querySupabaseDirectly();
          }
        });
      }).catch(function() {
        if (idx < ADMIN_API_ENDPOINTS.length - 1) {
          return tryFetch(idx + 1);
        }
        return querySupabaseDirectly();
      });
    }

    return tryFetch(0);
  }

  /* ── Elite Subscriptions Management ── */
  var allEliteMembers = [];
  function loadEliteSubscriptions() {
    var tbody = document.getElementById('eliteTableBody');
    if (tbody) tbody.innerHTML = '<tr><td colspan="9" class="table-empty"><span class="table-loading-pulse"></span>Loading Elite members...</td></tr>';

    safeAdminFetch(null, { action: 'list_elite' })
      .then(function(res){
        allEliteMembers = (res && res.data && Array.isArray(res.data)) ? res.data : [];
        renderEliteSubscriptions();
      })
      .catch(function(err){
        console.error('Failed to load Elite members:', err);
        if (tbody) {
          tbody.innerHTML = '<tr><td colspan="9" class="table-empty" style="color:var(--coral); padding:24px;">' +
            '<div style="font-weight:600; margin-bottom:4px;">Unable to load Elite members</div>' +
            '<div style="font-size:0.75rem; opacity:0.8; font-family:var(--font-mono);">' + esc(err.message) + '</div>' +
            '</td></tr>';
        }
      });
  }

  function renderEliteSubscriptions() {
    var search = (document.getElementById('eliteSearchInput') ? document.getElementById('eliteSearchInput').value : '').toLowerCase();
    var filterStatus = document.getElementById('eliteFilterStatus') ? document.getElementById('eliteFilterStatus').value : 'all';

    var filtered = allEliteMembers.filter(function(m){
      var uname = (m.username || '').toLowerCase();
      var email = (m.email || '').toLowerCase();
      var plan = (m.plan_name || m.plan || '').toLowerCase();
      var matchesSearch = !search || uname.includes(search) || email.includes(search) || plan.includes(search);
      
      var isExpired = m.expires_at ? new Date(m.expires_at).getTime() < Date.now() : false;
      var status = isExpired ? 'expired' : (m.status || 'active');

      var matchesStatus = (filterStatus === 'all') ||
        (filterStatus === 'active' && !isExpired && status !== 'cancelled') ||
        (filterStatus === 'expired' && isExpired) ||
        (filterStatus === 'cancelled' && status === 'cancelled');

      return matchesSearch && matchesStatus;
    });

    var activeCount = 0;
    var totalCapital = 0;
    allEliteMembers.forEach(function(m){
      var isExp = m.expires_at ? new Date(m.expires_at).getTime() < Date.now() : false;
      if (!isExp && m.status !== 'cancelled') {
        activeCount++;
        totalCapital += parseFloat(m.amount_usd || 0);
      }
    });

    if (document.getElementById('eliteStatActive')) document.getElementById('eliteStatActive').textContent = activeCount;
    if (document.getElementById('eliteStatCapital')) document.getElementById('eliteStatCapital').textContent = '$' + totalCapital.toLocaleString();
    if (document.getElementById('eliteStatTotal')) document.getElementById('eliteStatTotal').textContent = allEliteMembers.length;

    var tbody = document.getElementById('eliteTableBody');
    if (!tbody) return;

    if (!filtered.length) {
      tbody.innerHTML = '<tr><td colspan="9" class="table-empty">No Elite subscription records found.</td></tr>';
      if (document.getElementById('eliteShowingCount')) document.getElementById('eliteShowingCount').textContent = '0 members';
      return;
    }

    tbody.innerHTML = filtered.map(function(m){
      var isExp = m.expires_at ? new Date(m.expires_at).getTime() < Date.now() : false;
      var statusLabel = isExp ? 'expired' : (m.status || 'active');
      var statusCls = isExp ? 'inactive' : (statusLabel === 'active' || statusLabel === 'succeeded' ? 'active' : 'pending');

      var usdFormatted = '$' + Number(m.amount_usd || 0).toLocaleString();
      var kesFormatted = 'KES ' + Number(m.amount_kes || m.amount || 0).toLocaleString();

      var isPermanent = (m.id && String(m.id).startsWith('perm-')) || m.granted_by === 'System (Permanent)';

      var actionsHtml = '';
      if (!isPermanent) {
        actionsHtml = '<div style="display:flex;gap:4px;">'
          + '<button class="action-btn" title="Extend by 30 Days" onclick="extendEliteSub(\''+esc(m.id)+'\')">+30d</button>'
          + '<button class="action-btn danger" title="Revoke access" onclick="revokeEliteSub(\''+esc(m.id)+'\')">&times;</button>'
          + '</div>';
      } else {
        actionsHtml = '<span style="font-size:0.7rem;color:#F0B429;font-weight:600;">PERMANENT VIP</span>';
      }

      return '<tr>'
        + '<td data-label="Member"><strong>@'+esc(m.username||'--')+'</strong>'+(m.email ? '<br><small style="color:#7F8B99">'+esc(m.email)+'</small>' : '')+'</td>'
        + '<td data-label="Tier Plan"><span style="color:#fff;font-weight:600;">'+esc(m.plan_name||m.plan||'BM Elites')+'</span></td>'
        + '<td data-label="Capital USD" style="color:#16C784;font-weight:600;">'+usdFormatted+'</td>'
        + '<td data-label="Amount KES" style="color:#8FA3B8;">'+kesFormatted+'</td>'
        + '<td data-label="Start Date">'+fmtDate(m.starts_at || m.created_at)+'</td>'
        + '<td data-label="Expires At" style="font-weight:500;">'+(isPermanent ? 'Permanent' : fmtDateTime(m.expires_at))+'</td>'
        + '<td data-label="Status"><span class="account-status account-status--'+statusCls+'">'+esc(statusLabel.toUpperCase())+'</span></td>'
        + '<td data-label="Granted By"><span style="font-size:0.75rem;color:#8FA3B8;">'+esc(m.granted_by||'Admin')+'</span></td>'
        + '<td data-label="Actions">'+actionsHtml+'</td>'
        + '</tr>';
    }).join('');

    if (document.getElementById('eliteShowingCount')) {
      document.getElementById('eliteShowingCount').textContent = 'Showing ' + filtered.length + ' of ' + allEliteMembers.length + ' records';
    }
  }

  var eliteSearch = document.getElementById('eliteSearchInput');
  if (eliteSearch) eliteSearch.addEventListener('input', renderEliteSubscriptions);
  var eliteFilter = document.getElementById('eliteFilterStatus');
  if (eliteFilter) eliteFilter.addEventListener('change', renderEliteSubscriptions);
  var eliteRefresh = document.getElementById('eliteRefreshBtn');
  if (eliteRefresh) eliteRefresh.addEventListener('click', function(){
    loadEliteSubscriptions();
    if (typeof loadEliteEnrollments === 'function') loadEliteEnrollments();
  });

  /* ── Elite Circle Enrollments Audit Trail ── */
  var allEliteEnrollments = [];
  function loadEliteEnrollments() {
    var tbody = document.getElementById('eliteEnrollTableBody');
    if (tbody) tbody.innerHTML = '<tr><td colspan="9" class="table-empty"><span class="table-loading-pulse"></span>Loading enrollment records...</td></tr>';

    safeAdminFetch(null, { action: 'list_elite_enrollments' })
      .then(function(res){
        allEliteEnrollments = (res && res.data && Array.isArray(res.data)) ? res.data : [];
        renderEliteEnrollments();
      })
      .catch(function(err){
        console.error('Failed to load Elite enrollments:', err);
        if (tbody) {
          tbody.innerHTML = '<tr><td colspan="9" class="table-empty" style="color:var(--coral); padding:24px;">' +
            '<div style="font-weight:600; margin-bottom:4px;">Unable to load enrollment records</div>' +
            '<div style="font-size:0.75rem; opacity:0.8; font-family:var(--font-mono);">' + esc(err.message) + '</div>' +
            '</td></tr>';
        }
      });
  }

  function renderEliteEnrollments() {
    var search = (document.getElementById('eliteEnrollSearchInput') ? document.getElementById('eliteEnrollSearchInput').value : '').toLowerCase();

    var filtered = allEliteEnrollments.filter(function(e){
      var name = (e.member_name || '').toLowerCase();
      var idNum = (e.id_passport_number || '').toLowerCase();
      var email = (e.email || '').toLowerCase();
      var phone = (e.phone || '').toLowerCase();
      var country = (e.country || '').toLowerCase();
      return !search || name.includes(search) || idNum.includes(search) || email.includes(search) || phone.includes(search) || country.includes(search);
    });

    var tbody = document.getElementById('eliteEnrollTableBody');
    if (!tbody) return;

    if (document.getElementById('eliteEnrollShowingCount')) {
      document.getElementById('eliteEnrollShowingCount').textContent = 'Showing ' + filtered.length + ' of ' + allEliteEnrollments.length + ' enrollments';
    }

    if (!filtered.length) {
      tbody.innerHTML = '<tr><td colspan="9" class="table-empty">No Elite enrollment records found.</td></tr>';
      return;
    }

    tbody.innerHTML = filtered.map(function(e){
      var amtFormatted = (e.currency || 'USD') + ' ' + Number(e.investment_amount || 0).toLocaleString();
      var mailStatusCls = e.email_status === 'sent' ? 'active' : (e.email_status === 'failed' ? 'inactive' : 'pending');
      var mailStatusText = e.email_status === 'sent' ? '✓ Sent' : (e.email_status || 'Pending');

      return '<tr>'
        + '<td><strong>'+esc(e.member_name||'--')+'</strong><br><small style="color:#7F8B99">User ID: '+esc((e.user_id||'').substring(0,8))+'...</small></td>'
        + '<td><strong style="color:#F0B429;font-family:monospace;">'+esc(e.id_passport_number||'--')+'</strong></td>'
        + '<td>'+esc(e.email||'--')+'<br><small style="color:#7F8B99">'+esc(e.phone||'--')+'</small></td>'
        + '<td>'+esc(e.country||'--')+'</td>'
        + '<td style="color:#16C784;font-weight:700;">'+amtFormatted+'</td>'
        + '<td><small>Start: '+esc(e.investment_start_date||'--')+'</small><br><strong style="color:#1677FF;">End: '+esc(e.expected_cycle_completion_date||'--')+'</strong></td>'
        + '<td><span style="font-family:monospace;font-size:0.75rem;background:rgba(22,119,255,0.12);color:#1677FF;padding:2px 6px;border-radius:4px;">v'+esc(e.terms_version||'1.0')+' ('+esc(e.terms_effective_date||'2026-01-05')+')</span></td>'
        + '<td>'+fmtDate(e.accepted_at || e.created_at)+'<br><small style="color:#7F8B99;font-family:monospace;">IP: '+esc(e.accepted_ip_address||'--')+'</small></td>'
        + '<td><span class="status-badge status-badge--'+mailStatusCls+'">'+mailStatusText+'</span></td>'
        + '</tr>';
    }).join('');
  }

  var eliteEnrollSearch = document.getElementById('eliteEnrollSearchInput');
  if (eliteEnrollSearch) eliteEnrollSearch.addEventListener('input', renderEliteEnrollments);
  var eliteEnrollRefresh = document.getElementById('eliteEnrollRefreshBtn');
  if (eliteEnrollRefresh) eliteEnrollRefresh.addEventListener('click', loadEliteEnrollments);

  // Modal Triggers
  var grantSubBtn = document.getElementById('grantSubBtn');
  if (grantSubBtn) grantSubBtn.addEventListener('click', function(){
    populateUserDatalists();
    var alertEl = document.getElementById('grantFormAlert');
    if (alertEl) { alertEl.className = 'grant-alert'; alertEl.textContent = ''; }
    openModal('grantModal');
  });

  var grantEliteModalBtn = document.getElementById('grantEliteModalBtn');
  if (grantEliteModalBtn) grantEliteModalBtn.addEventListener('click', function(){
    populateUserDatalists();
    openModal('grantEliteModal');
  });

  // Preset Duration Pills in Grant Modal
  document.querySelectorAll('.grant-preset-btn').forEach(function(pbtn){
    pbtn.addEventListener('click', function(){
      document.querySelectorAll('.grant-preset-btn').forEach(function(b){ b.classList.remove('active'); });
      this.classList.add('active');
      var days = this.dataset.days;
      var durationInput = document.getElementById('grantFormDuration');
      if (durationInput && days) {
        durationInput.value = days;
      }
    });
  });

  var grantFormCancelBtn = document.getElementById('grantFormCancelBtn');
  if (grantFormCancelBtn) {
    grantFormCancelBtn.addEventListener('click', function(){
      closeModal('grantModal');
    });
  }

  function showGrantAlert(msg, type) {
    var alertEl = document.getElementById('grantFormAlert');
    if (!alertEl) { alert(msg); return; }
    alertEl.textContent = msg;
    alertEl.className = 'grant-alert show ' + (type || 'error');
  }

  // Grant Subscription Form Submit
  var grantForm = document.getElementById('grantForm');
  if (grantForm) {
    grantForm.addEventListener('submit', function(e){
      e.preventDefault();
      var alertEl = document.getElementById('grantFormAlert');
      if (alertEl) { alertEl.className = 'grant-alert'; alertEl.textContent = ''; }

      var username = (document.getElementById('grantFormUsername').value || '').trim();
      var plan = (document.getElementById('grantFormPlan').value || '').trim();
      var duration = parseInt(document.getElementById('grantFormDuration').value, 10);
      var notes = (document.getElementById('grantFormNotes').value || '').trim();

      // Frontend Form Validation
      if (!username) {
        showGrantAlert('Please enter target username or email address.', 'error');
        return;
      }
      if (!plan) {
        showGrantAlert('Please select a subscription plan.', 'error');
        return;
      }
      if (isNaN(duration) || duration <= 0) {
        showGrantAlert('Please enter a valid duration in days (minimum 1 day).', 'error');
        return;
      }

      var submitBtn = document.getElementById('grantFormSubmitBtn');
      if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.innerHTML = '<span class="spinner-sm"></span><span>Granting Subscription...</span>';
      }

      safeAdminFetch({
        action: 'grant_subscription',
        username: username,
        plan: plan,
        duration_days: duration,
        notes: notes
      })
      .then(function(res){
        if (submitBtn) {
          submitBtn.disabled = false;
          submitBtn.innerHTML = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 5v14M5 12h14"/></svg><span>Grant Subscription</span>';
        }

        if (res && res.success) {
          showGrantAlert(res.message || 'Subscription granted successfully!', 'success');
          setTimeout(function(){
            closeModal('grantModal');
            grantForm.reset();
            if (alertEl) { alertEl.className = 'grant-alert'; }
            if (typeof loadPayments === 'function') loadPayments();
            if (typeof loadEliteSubscriptions === 'function') loadEliteSubscriptions();
          }, 1200);
        } else {
          showGrantAlert((res && (res.error || res.message)) ? (res.error || res.message) : 'Unable to grant subscription. Please verify user details.', 'error');
        }
      })
      .catch(function(err){
        if (submitBtn) {
          submitBtn.disabled = false;
          submitBtn.innerHTML = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 5v14M5 12h14"/></svg><span>Grant Subscription</span>';
        }
        showGrantAlert('Unable to grant subscription: ' + (err.message || 'Server connection error'), 'error');
      });
    });
  }

  // Auto update amount based on elite tier selection
  var grantElitePlanSel = document.getElementById('grantElitePlan');
  var grantEliteAmountInput = document.getElementById('grantEliteAmount');
  if (grantElitePlanSel && grantEliteAmountInput) {
    var eliteTierPricing = {
      'elite_starter': 1000,
      'elite_intermediate': 2000,
      'elite_advanced': 3000,
      'elite_professional': 5000,
      'elite_premium': 6000,
      'elite_elite': 10000
    };
    grantElitePlanSel.addEventListener('change', function(){
      var amt = eliteTierPricing[this.value] || 10000;
      grantEliteAmountInput.value = amt;
    });
  }

  // Grant Elite Form Submit
  var grantEliteForm = document.getElementById('grantEliteForm');
  if (grantEliteForm) {
    grantEliteForm.addEventListener('submit', function(e){
      e.preventDefault();
      var username = (document.getElementById('grantEliteUsername').value || '').trim();
      var plan = document.getElementById('grantElitePlan').value;
      var amount = parseFloat(document.getElementById('grantEliteAmount').value) || 10000;
      var duration = parseInt(document.getElementById('grantEliteDuration').value, 10) || 30;

      if (!username) {
        alert('Please enter username or email for Elite plan.');
        return;
      }

      var submitBtn = document.getElementById('grantEliteSubmitBtn');
      if (submitBtn) { 
        submitBtn.disabled = true; 
        submitBtn.innerHTML = '<span class="spinner-sm"></span><span>Verifying & Granting in Supabase...</span>'; 
      }

      safeAdminFetch({
        action: 'grant_elite',
        username: username,
        plan: plan,
        amount: amount,
        duration_days: duration,
        notes: 'Admin Grant via Elite Subscriptions Panel'
      })
      .then(function(res){
        if (submitBtn) { submitBtn.disabled = false; submitBtn.textContent = 'Grant Elite Plan'; }
        if (res && res.success) {
          alert(res.message || 'BM Elites access granted and verified in Supabase successfully!');
          closeModal('grantEliteModal');
          grantEliteForm.reset();
          loadEliteSubscriptions();
        } else {
          alert('Error granting Elite access: ' + ((res && (res.error || res.message)) || 'Unknown error'));
        }
      })
      .catch(function(err){
        if (submitBtn) { submitBtn.disabled = false; submitBtn.textContent = 'Grant Elite Plan'; }
        alert('Error granting Elite plan: ' + (err.message || 'Connection error'));
      });
    });
  }

  // Revoke Subscription helper
  window.revokeEliteSub = function(id) {
    if (!confirm('Are you sure you want to revoke this Elite subscription? The user will immediately lose Elite access.')) return;
    safeAdminFetch({ action: 'revoke_subscription', id: id })
    .then(function(res){
      if (res && res.success) {
        alert(res.message || 'Subscription access revoked in Supabase.');
        loadEliteSubscriptions();
      } else {
        alert('Error: ' + ((res && (res.error || res.message)) || 'Failed to revoke'));
      }
    })
    .catch(function(err){ alert('Request failed: ' + err.message); });
  };

  // Extend Subscription helper
  window.extendEliteSub = function(id) {
    var days = prompt('Enter number of days to extend subscription by:', '30');
    if (!days || isNaN(days) || parseInt(days, 10) <= 0) return;
    safeAdminFetch({ action: 'extend_subscription', id: id, days: parseInt(days, 10) })
    .then(function(res){
      if (res && res.success) {
        alert(res.message || 'Subscription extended and verified in Supabase.');
        loadEliteSubscriptions();
      } else {
        alert('Error: ' + ((res && (res.error || res.message)) || 'Failed to extend'));
      }
    })
    .catch(function(err){ alert('Request failed: ' + err.message); });
  };

  /* ── Copy Traders Section ── */
  var allCopyTraders = [];

  function loadCopyTraders() {
    var tbody = document.getElementById('copyTraderTableBody');
    if (tbody) tbody.innerHTML = '<tr><td colspan="9" class="table-empty"><span class="spinner-sm"></span> Loading Copy Traders from Supabase...</td></tr>';

    safeAdminFetch({ action: 'list_copy_traders' })
      .then(function(res){
        allCopyTraders = (res && Array.isArray(res.data)) ? res.data : [];
        renderCopyTraders();
      })
      .catch(function(err){
        if (tbody) tbody.innerHTML = '<tr><td colspan="9" class="table-empty" style="color:var(--red);">Error loading copy traders: ' + esc(err.message) + '</td></tr>';
      });
  }

  function renderCopyTraders() {
    var tbody = document.getElementById('copyTraderTableBody');
    if (!tbody) return;

    var q = (document.getElementById('copyTraderSearchInput') ? document.getElementById('copyTraderSearchInput').value : '').toLowerCase().trim();
    var filter = document.getElementById('copyTraderFilterStatus') ? document.getElementById('copyTraderFilterStatus').value : 'all';

    var filtered = allCopyTraders.filter(function(t){
      var st = (t.mt5_status || 'Pending').toLowerCase();
      var subSt = (t.subscription_status || 'active').toLowerCase();
      if (filter === 'active' && st !== 'active') return false;
      if (filter === 'pending' && st !== 'pending') return false;
      if (filter === 'awaiting' && !st.includes('awaiting')) return false;
      if (filter === 'cancelled' && st !== 'cancelled' && subSt !== 'cancelled') return false;

      if (q) {
        var match = (t.username || '').toLowerCase().includes(q)
          || (t.email || '').toLowerCase().includes(q)
          || (t.full_name || '').toLowerCase().includes(q)
          || (t.broker_name || '').toLowerCase().includes(q)
          || (t.mt5_login || '').toLowerCase().includes(q)
          || (t.mt5_server || '').toLowerCase().includes(q);
        if (!match) return false;
      }
      return true;
    });

    // Update Stat Cards
    var activeCount = 0;
    var pendingCount = 0;
    var totalCount = allCopyTraders.length;

    allCopyTraders.forEach(function(t){
      var st = (t.mt5_status || '').toLowerCase();
      if (st === 'active' || (t.subscription_status === 'active' && st !== 'cancelled')) activeCount++;
      if (st === 'pending' || st.includes('awaiting')) pendingCount++;
    });

    if (document.getElementById('copyTraderStatActive')) document.getElementById('copyTraderStatActive').textContent = activeCount;
    if (document.getElementById('copyTraderStatPending')) document.getElementById('copyTraderStatPending').textContent = pendingCount;
    if (document.getElementById('copyTraderStatTotal')) document.getElementById('copyTraderStatTotal').textContent = totalCount;

    if (!filtered.length) {
      tbody.innerHTML = '<tr><td colspan="9" class="table-empty">No copy trading records matching your search/filter criteria.</td></tr>';
      if (document.getElementById('copyTraderShowingCount')) {
        document.getElementById('copyTraderShowingCount').textContent = 'Showing 0 of ' + allCopyTraders.length + ' records';
      }
      return;
    }

    tbody.innerHTML = filtered.map(function(t){
      var mt5Status = t.mt5_status || 'Pending';
      var statusCls = 'pending';
      if (mt5Status.toLowerCase() === 'active') statusCls = 'active';
      else if (mt5Status.toLowerCase() === 'cancelled') statusCls = 'inactive';
      else if (mt5Status.toLowerCase().includes('awaiting')) statusCls = 'pending';
      else if (mt5Status.toLowerCase() === 'disconnected') statusCls = 'inactive';

      var isPermanent = t.is_permanent || (t.expires_at && t.expires_at.startsWith('2036'));
      var isSubActive = t.subscription_status === 'active';

      var actionsHtml = '';
      if (!t.is_permanent) {
        actionsHtml = '<div style="display:flex;gap:6px;flex-wrap:wrap;">'
          + '<button class="action-btn" onclick="openManageCopyTrader(\''+esc(t.id)+'\')" title="Manage & View Credentials">Manage</button>'
          + (t.subscription_id ? '<button class="action-btn" onclick="extendCopyTraderSub(\''+esc(t.subscription_id)+'\')" title="Extend Duration">Extend</button>' : '')
          + (isSubActive ? '<button class="action-btn danger" onclick="revokeCopyTraderSub(\''+esc(t.subscription_id || t.id)+'\')" title="Revoke Access">Revoke</button>' : '')
          + '</div>';
      } else {
        actionsHtml = '<span style="font-size:0.7rem;color:#F0B429;font-weight:600;">PERMANENT VIP</span>';
      }

      var passDisplay = t.mt5_password_set 
        ? '<span style="font-family:monospace;font-size:0.8rem;color:#16C784;">•••••••• <button type="button" class="action-btn" style="padding:2px 6px;font-size:0.7rem;" onclick="revealPasswordAction(\''+esc(t.id)+'\')">👁️</button></span>'
        : '<span style="color:#7F8B99;font-size:0.75rem;">Not set</span>';

      var brokerServer = (t.broker_name && t.broker_name !== '--') 
        ? ('<strong>'+esc(t.broker_name)+'</strong><br><small style="color:#7F8B99">'+esc(t.mt5_server)+'</small>') 
        : '<span style="color:#7F8B99;">--</span>';

      return '<tr>'
        + '<td data-label="Trader"><strong>@'+esc(t.username||'--')+'</strong>'+(t.email ? '<br><small style="color:#7F8B99">'+esc(t.email)+'</small>' : '')+'</td>'
        + '<td data-label="Plan"><span style="color:#fff;font-weight:600;">'+esc(t.plan_name||'Copy Trading Integration')+'</span></td>'
        + '<td data-label="Broker & Server">'+brokerServer+'</td>'
        + '<td data-label="MT5 Login" style="font-family:monospace;font-weight:600;color:'+(t.mt5_login !== '--' ? '#1677FF' : '#7F8B99')+';">'+esc(t.mt5_login||'--')+'</td>'
        + '<td data-label="Password">'+passDisplay+'</td>'
        + '<td data-label="MT5 Status"><span class="account-status account-status--'+statusCls+'">'+esc(mt5Status.toUpperCase())+'</span></td>'
        + '<td data-label="Expires At" style="font-weight:500;">'+(isPermanent ? 'Lifetime' : fmtDateTime(t.expires_at))+'</td>'
        + '<td data-label="Granted By"><span style="font-size:0.75rem;color:#8FA3B8;">'+esc(t.granted_by||'Admin')+'</span></td>'
        + '<td data-label="Actions">'+actionsHtml+'</td>'
        + '</tr>';
    }).join('');

    if (document.getElementById('copyTraderShowingCount')) {
      document.getElementById('copyTraderShowingCount').textContent = 'Showing ' + filtered.length + ' of ' + allCopyTraders.length + ' records';
    }
  }

  // Copy Traders Event Bindings
  var copyTraderSearch = document.getElementById('copyTraderSearchInput');
  if (copyTraderSearch) copyTraderSearch.addEventListener('input', renderCopyTraders);
  var copyTraderFilter = document.getElementById('copyTraderFilterStatus');
  if (copyTraderFilter) copyTraderFilter.addEventListener('change', renderCopyTraders);
  var copyTraderRefresh = document.getElementById('copyTraderRefreshBtn');
  if (copyTraderRefresh) copyTraderRefresh.addEventListener('click', loadCopyTraders);

  // Grant Copy Trader Modal trigger
  var grantCopyTraderModalBtn = document.getElementById('grantCopyTraderModalBtn');
  if (grantCopyTraderModalBtn) {
    grantCopyTraderModalBtn.addEventListener('click', function(){
      populateUserDatalists();
      var alertEl = document.getElementById('grantCopyTraderAlert');
      if (alertEl) { alertEl.className = 'grant-alert'; alertEl.textContent = ''; }
      openModal('grantCopyTraderModal');
    });
  }

  var grantCopyTraderModalClose = document.getElementById('grantCopyTraderModalClose');
  if (grantCopyTraderModalClose) grantCopyTraderModalClose.addEventListener('click', function(){ closeModal('grantCopyTraderModal'); });
  var grantCopyTraderCancelBtn = document.getElementById('grantCopyTraderCancelBtn');
  if (grantCopyTraderCancelBtn) grantCopyTraderCancelBtn.addEventListener('click', function(){ closeModal('grantCopyTraderModal'); });

  // Preset pills in Copy Trading Grant modal
  document.querySelectorAll('.grant-preset-btn.ct-preset').forEach(function(pbtn){
    pbtn.addEventListener('click', function(){
      document.querySelectorAll('.grant-preset-btn.ct-preset').forEach(function(b){ b.classList.remove('active'); });
      this.classList.add('active');
      var days = this.dataset.days;
      var durationInput = document.getElementById('grantCopyTraderDuration');
      if (durationInput && days) durationInput.value = days;
    });
  });

  function showGrantCtAlert(msg, type) {
    var alertEl = document.getElementById('grantCopyTraderAlert');
    if (!alertEl) { alert(msg); return; }
    alertEl.textContent = msg;
    alertEl.className = 'grant-alert show ' + (type || 'error');
  }

  // Grant Copy Trader Form Submit
  var grantCopyTraderForm = document.getElementById('grantCopyTraderForm');
  if (grantCopyTraderForm) {
    grantCopyTraderForm.addEventListener('submit', function(e){
      e.preventDefault();
      var username = (document.getElementById('grantCopyTraderUsername').value || '').trim();
      var duration = parseInt(document.getElementById('grantCopyTraderDuration').value, 10) || 36500;
      var notes = (document.getElementById('grantCopyTraderNotes').value || '').trim();

      var broker = (document.getElementById('grantCtBroker') ? document.getElementById('grantCtBroker').value : '').trim();
      var server = (document.getElementById('grantCtServer') ? document.getElementById('grantCtServer').value : '').trim();
      var login  = (document.getElementById('grantCtLogin') ? document.getElementById('grantCtLogin').value : '').trim();
      var pass   = document.getElementById('grantCtPassword') ? document.getElementById('grantCtPassword').value : '';

      if (!username) {
        showGrantCtAlert('Please enter target username or email address.', 'error');
        return;
      }

      var submitBtn = document.getElementById('grantCopyTraderSubmitBtn');
      if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.innerHTML = '<span class="spinner-sm"></span><span>Verifying in Supabase...</span>';
      }

      safeAdminFetch({
        action: 'grant_copytrading',
        username: username,
        duration_days: duration,
        notes: notes,
        broker_name: broker,
        mt5_server: server,
        mt5_login: login,
        mt5_password: pass
      })
      .then(function(res){
        if (submitBtn) {
          submitBtn.disabled = false;
          submitBtn.innerHTML = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 5v14M5 12h14"/></svg><span>Grant Copy Trading</span>';
        }

        if (res && res.success) {
          showGrantCtAlert(res.message || 'Copy Trading granted successfully!', 'success');
          setTimeout(function(){
            closeModal('grantCopyTraderModal');
            grantCopyTraderForm.reset();
            loadCopyTraders();
          }, 1200);
        } else {
          showGrantCtAlert((res && (res.error || res.message)) ? (res.error || res.message) : 'Unable to grant Copy Trading access.', 'error');
        }
      })
      .catch(function(err){
        if (submitBtn) {
          submitBtn.disabled = false;
          submitBtn.innerHTML = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 5v14M5 12h14"/></svg><span>Grant Copy Trading</span>';
        }
        showGrantCtAlert('Unable to grant Copy Trading: ' + (err.message || 'Connection error'), 'error');
      });
    });
  }

  // Manage Copy Trader Modal Handlers
  window.openManageCopyTrader = function(id) {
    var trader = allCopyTraders.find(function(t){ return t.id === id || t.user_id === id; });
    if (!trader) { alert('Trader record not found.'); return; }

    document.getElementById('manageCtId').value = trader.id || '';
    document.getElementById('manageCtUserId').value = trader.user_id || '';
    document.getElementById('manageCtTraderInfo').value = (trader.full_name || trader.username || 'Trader') + ' (@' + (trader.username||'--') + ' • ' + (trader.email||'no email') + ')';
    document.getElementById('manageCtBroker').value = (trader.broker_name && trader.broker_name !== '--') ? trader.broker_name : '';
    document.getElementById('manageCtServer').value = (trader.mt5_server && trader.mt5_server !== '--') ? trader.mt5_server : '';
    document.getElementById('manageCtLogin').value = (trader.mt5_login && trader.mt5_login !== '--') ? trader.mt5_login : '';
    document.getElementById('manageCtPassword').value = '';
    document.getElementById('manageCtStatus').value = trader.mt5_status || 'Active';
    document.getElementById('manageCtNotes').value = trader.notes || '';

    openModal('manageCopyTraderModal');
  };

  var manageCtCloseBtn = document.getElementById('manageCtCloseBtn');
  if (manageCtCloseBtn) manageCtCloseBtn.addEventListener('click', function(){ closeModal('manageCopyTraderModal'); });
  var manageCtModalClose = document.getElementById('manageCopyTraderModalClose');
  if (manageCtModalClose) manageCtModalClose.addEventListener('click', function(){ closeModal('manageCopyTraderModal'); });

  var manageCtCopyLoginBtn = document.getElementById('manageCtCopyLoginBtn');
  if (manageCtCopyLoginBtn) {
    manageCtCopyLoginBtn.addEventListener('click', function(){
      var loginVal = document.getElementById('manageCtLogin').value;
      if (!loginVal) return;
      navigator.clipboard.writeText(loginVal).then(function(){
        manageCtCopyLoginBtn.textContent = '✓ Copied';
        setTimeout(function(){ manageCtCopyLoginBtn.textContent = '📋'; }, 2000);
      });
    });
  }

  var manageCtRevealPassBtn = document.getElementById('manageCtRevealPassBtn');
  if (manageCtRevealPassBtn) {
    manageCtRevealPassBtn.addEventListener('click', function(){
      var id = document.getElementById('manageCtId').value;
      if (!id) return;

      manageCtRevealPassBtn.textContent = 'Decrypting...';
      safeAdminFetch({ action: 'reveal_copy_trader_password', id: id })
        .then(function(res){
          if (res && res.success && res.password) {
            var passInput = document.getElementById('manageCtPassword');
            passInput.type = 'text';
            passInput.value = res.password;
            navigator.clipboard.writeText(res.password);
            manageCtRevealPassBtn.textContent = '✓ Copied!';
            setTimeout(function(){ manageCtRevealPassBtn.textContent = '👁️ Reveal'; }, 3000);
          } else {
            alert('Password not available: ' + ((res && (res.error || res.message)) || 'No password recorded'));
            manageCtRevealPassBtn.textContent = '👁️ Reveal';
          }
        })
        .catch(function(err){
          alert('Error decrypting password: ' + err.message);
          manageCtRevealPassBtn.textContent = '👁️ Reveal';
        });
    });
  }

  window.revealPasswordAction = function(id) {
    safeAdminFetch({ action: 'reveal_copy_trader_password', id: id })
      .then(function(res){
        if (res && res.success && res.password) {
          navigator.clipboard.writeText(res.password);
          alert('MT5 Password for Account ' + (res.mt5_login||'') + ':\n\n' + res.password + '\n\n(Password has been copied to your clipboard. Audit log recorded.)');
        } else {
          alert('Unable to retrieve password: ' + ((res && (res.error || res.message)) || 'No password stored'));
        }
      })
      .catch(function(err){ alert('Error: ' + err.message); });
  };

  // Manage Copy Trader Form Submit
  var manageCopyTraderForm = document.getElementById('manageCopyTraderForm');
  if (manageCopyTraderForm) {
    manageCopyTraderForm.addEventListener('submit', function(e){
      e.preventDefault();
      var id     = document.getElementById('manageCtId').value;
      var userId = document.getElementById('manageCtUserId').value;
      var broker = document.getElementById('manageCtBroker').value.trim();
      var server = document.getElementById('manageCtServer').value.trim();
      var login  = document.getElementById('manageCtLogin').value.trim();
      var pass   = document.getElementById('manageCtPassword').value;
      var status = document.getElementById('manageCtStatus').value;
      var notes  = document.getElementById('manageCtNotes').value.trim();

      var submitBtn = document.getElementById('manageCtSubmitBtn');
      if (submitBtn) { submitBtn.disabled = true; submitBtn.textContent = 'Saving...'; }

      safeAdminFetch({
        action: 'update_copy_trader',
        id: id,
        user_id: userId,
        broker_name: broker,
        mt5_server: server,
        mt5_login: login,
        mt5_password: pass,
        status: status,
        notes: notes
      })
      .then(function(res){
        if (submitBtn) { submitBtn.disabled = false; submitBtn.textContent = 'Save Changes'; }
        if (res && res.success) {
          alert('Copy Trader account details updated successfully!');
          closeModal('manageCopyTraderModal');
          loadCopyTraders();
        } else {
          alert('Error: ' + ((res && (res.error || res.message)) || 'Failed to update'));
        }
      })
      .catch(function(err){
        if (submitBtn) { submitBtn.disabled = false; submitBtn.textContent = 'Save Changes'; }
        alert('Request failed: ' + err.message);
      });
    });
  }

  // Revoke Copy Trader Subscription
  window.revokeCopyTraderSub = function(id) {
    if (!confirm('Are you sure you want to revoke Copy Trading access for this user? They will immediately lose access to MT5 copy trading synchronization.')) return;
    safeAdminFetch({ action: 'revoke_subscription', id: id })
      .then(function(res){
        if (res && res.success) {
          alert(res.message || 'Copy Trading subscription revoked in Supabase.');
          loadCopyTraders();
        } else {
          alert('Error: ' + ((res && (res.error || res.message)) || 'Failed to revoke'));
        }
      })
      .catch(function(err){ alert('Request failed: ' + err.message); });
  };

  // Extend Copy Trader Subscription
  window.extendCopyTraderSub = function(id) {
    var days = prompt('Enter number of days to extend Copy Trading subscription by:', '30');
    if (!days || isNaN(days) || parseInt(days, 10) <= 0) return;
    safeAdminFetch({ action: 'extend_subscription', id: id, days: parseInt(days, 10) })
      .then(function(res){
        if (res && res.success) {
          alert(res.message || 'Copy Trading subscription extended and verified in Supabase.');
          loadCopyTraders();
        } else {
          alert('Error: ' + ((res && (res.error || res.message)) || 'Failed to extend'));
        }
      })
      .catch(function(err){ alert('Request failed: ' + err.message); });
  };

  /* ── Articles ── */
  function loadArticles() {
    sbGet('educational_articles', 'select=*&order=created_at.desc').then(function(data){
      var tbody = document.getElementById('articleTableBody');
      if (!Array.isArray(data) || !data.length) { tbody.innerHTML = '<tr><td colspan="5" class="table-empty">No articles.</td></tr>'; return; }
      tbody.innerHTML = data.map(function(a){
        return '<tr><td><strong>'+esc(a.title)+'</strong></td><td>'+esc(a.category||'')+'</td><td><span class="account-status account-status--'+(a.status==='published'?'active':'inactive')+'">'+esc(a.status)+'</span></td><td>'+fmtDate(a.created_at)+'</td><td><button class="action-btn" onclick="editArticle(\''+a.id+'\')">Edit</button><button class="action-btn danger" onclick="deleteArticle(\''+a.id+'\')">Delete</button></td></tr>';
      }).join('');
    });
  }

  /* ── Videos ── */
  function loadVideos() {
    sbGet('featured_videos', 'select=*&order=created_at.desc').then(function(data){
      var tbody = document.getElementById('videoTableBody');
      if (!Array.isArray(data) || !data.length) { tbody.innerHTML = '<tr><td colspan="4" class="table-empty">No videos.</td></tr>'; return; }
      tbody.innerHTML = data.map(function(v){
        return '<tr><td><strong>'+esc(v.title)+'</strong></td><td><span class="account-status account-status--'+(v.status==='published'?'active':'inactive')+'">'+esc(v.status)+'</span></td><td>'+fmtDate(v.created_at)+'</td><td><button class="action-btn" onclick="editVideo(\''+v.id+'\')">Edit</button><button class="action-btn danger" onclick="deleteVideo(\''+v.id+'\')">Delete</button></td></tr>';
      }).join('');
    });
  }

  /* ── Promotions ── */
  function loadPromotions() {
    sbGet('promotions', 'select=*&order=created_at.desc').then(function(data){
      var tbody = document.getElementById('promoTableBody');
      if (!Array.isArray(data) || !data.length) { tbody.innerHTML = '<tr><td colspan="5" class="table-empty">No promotions.</td></tr>'; return; }
      tbody.innerHTML = data.map(function(p){
        return '<tr><td><strong>'+esc(p.title)+'</strong></td><td><span class="account-status account-status--'+(p.status==='active'?'active':'inactive')+'">'+esc(p.status)+'</span></td><td>'+fmtDate(p.start_date)+'</td><td>'+fmtDate(p.end_date)+'</td><td><button class="action-btn" onclick="editPromo(\''+p.id+'\')">Edit</button><button class="action-btn danger" onclick="deletePromo(\''+p.id+'\')">Delete</button></td></tr>';
      }).join('');
    });
  }

  /* ── Market Overview ── */
  function loadMO() {
    sbGet('market_overview_announcements', 'select=*&order=created_at.desc').then(function(data){
      var tbody = document.getElementById('moTableBody');
      if (!Array.isArray(data) || !data.length) { tbody.innerHTML = '<tr><td colspan="4" class="table-empty">No announcements.</td></tr>'; return; }
      tbody.innerHTML = data.map(function(m){
        return '<tr><td><strong>'+esc(m.title)+'</strong></td><td><span class="account-status account-status--'+(m.status==='published'?'active':'inactive')+'">'+esc(m.status)+'</span></td><td>'+esc(String(m.priority||0))+'</td><td><button class="action-btn" onclick="editMo(\''+m.id+'\')">Edit</button><button class="action-btn danger" onclick="deleteMo(\''+m.id+'\')">Delete</button></td></tr>';
      }).join('');
    });
  }

  /* ── Featured Signals ── */
  function loadSignals() {
    sbGet('featured_signals', 'select=*&order=created_at.desc').then(function(data){
      var tbody = document.getElementById('signalTableBody');
      if (!Array.isArray(data) || !data.length) { tbody.innerHTML = '<tr><td colspan="8" class="table-empty">No signals.</td></tr>'; return; }
      tbody.innerHTML = data.map(function(s){
        return '<tr><td>'+esc(s.pair||'')+'</td><td>'+esc(s.direction||'')+'</td><td>'+esc(s.entry||'')+'</td><td>'+esc(s.take_profit||'')+'</td><td>'+esc(s.stop_loss||'')+'</td><td>'+esc(String(s.confidence||''))+'</td><td><span class="account-status account-status--'+(s.status==='published'?'active':'inactive')+'">'+esc(s.status)+'</span></td><td><button class="action-btn" onclick="editSignal(\''+s.id+'\')">Edit</button><button class="action-btn danger" onclick="deleteSignal(\''+s.id+'\')">Delete</button></td></tr>';
      }).join('');
    });
  }

  /* ── Announcements ── */
  function loadAnnouncements() {
    sbGet('announcements', 'select=*&order=created_at.desc').then(function(data){
      var tbody = document.getElementById('announceTableBody');
      if (!Array.isArray(data) || !data.length) { tbody.innerHTML = '<tr><td colspan="5" class="table-empty">No announcements.</td></tr>'; return; }
      tbody.innerHTML = data.map(function(a){
        return '<tr><td><strong>'+esc(a.title)+'</strong></td><td>'+esc((a.message||'').substring(0,80))+'</td><td><span class="account-status account-status--'+(a.is_active?'active':'inactive')+'">'+(a.is_active?'Active':'Inactive')+'</span></td><td>'+fmtDate(a.created_at)+'</td><td><button class="action-btn" onclick="editAnnounce(\''+a.id+'\')">Edit</button><button class="action-btn danger" onclick="deleteAnnounce(\''+a.id+'\')">Delete</button></td></tr>';
      }).join('');
    });
  }

  /* ── Live Classes ── */
  function loadLiveClasses() {
    sbGet('live_classes', 'select=*&order=scheduled_at.desc').then(function(data){
      var tbody = document.getElementById('liveClassesTableBody');
      if (!Array.isArray(data) || !data.length) { tbody.innerHTML = '<tr><td colspan="7" class="table-empty">No live classes.</td></tr>'; return; }
      tbody.innerHTML = data.map(function(c){
        return '<tr><td><strong>'+esc(c.title)+'</strong></td><td>'+esc(c.instructor||'')+'</td><td>'+fmtDateTime(c.scheduled_at)+'</td><td>'+esc(String(c.duration||''))+' min</td><td>'+(c.is_live?'<span class="status-dot status-dot--active">Live</span>':'<span class="status-dot status-dot--pending">Scheduled</span>')+'</td><td>--</td><td><button class="action-btn" onclick="editLiveClass(\''+c.id+'\')">Edit</button><button class="action-btn danger" onclick="deleteLiveClass(\''+c.id+'\')">Delete</button></td></tr>';
      }).join('');
    });
  }

  /* ── Registered Contacts ── */
  var allContacts = [];
  function loadContacts() {
    sbGet('profiles', 'select=*&order=created_at.desc&limit=1000').then(function(data){
      allContacts = Array.isArray(data) ? data : [];
      var total = allContacts.length;
      var withPhone = allContacts.filter(function(c){ return c.phone; }).length;
      var withEmail = allContacts.filter(function(c){ return c.email; }).length;
      var todayStart = new Date(); todayStart.setHours(0,0,0,0);
      var newToday = allContacts.filter(function(c){ return c.created_at && new Date(c.created_at).getTime() >= todayStart.getTime(); }).length;
      document.getElementById('statContactsTotal').textContent = total;
      document.getElementById('statContactsVerified').textContent = total;
      document.getElementById('statContactsPhone').textContent = withPhone;
      document.getElementById('statContactsEmail').textContent = withEmail;
      document.getElementById('statContactsToday').textContent = newToday;
      renderContacts();
    });
  }
  function renderContacts() {
    var search = (document.getElementById('contactsSearchInput').value||'').toLowerCase();
    var statusFilter = document.getElementById('contactsFilterStatus').value;
    var filtered = allContacts.filter(function(c){
      if (search && !(c.username||'').toLowerCase().includes(search) && !(c.email||'').toLowerCase().includes(search) && !(c.phone||'').includes(search)) return false;
      if (statusFilter !== 'all' && c.status !== statusFilter) return false;
      return true;
    });
    var tbody = document.getElementById('contactsTableBody');
    if (!filtered.length) { tbody.innerHTML = '<tr><td colspan="10" class="table-empty">No contacts found.</td></tr>'; return; }
    tbody.innerHTML = filtered.slice(0,200).map(function(c){
      var statusCls = c.status || 'active';
      return '<tr>'
        + '<td class="chk-col"><input type="checkbox" class="user-chk contact-chk" value="'+c.id+'"></td>'
        + '<td><strong>'+esc(c.username||c.first_name||'--')+'</strong></td>'
        + '<td>'+esc(c.username||'--')+'</td>'
        + '<td>'+esc(c.email||'--')+'</td>'
        + '<td>'+esc(c.phone||'--')+'</td>'
        + '<td>'+countryName(c.country_code)+'</td>'
        + '<td>'+fmtDate(c.created_at)+'</td>'
        + '<td><span class="contact-verified contact-verified--yes">Active</span></td>'
        + '<td><span class="account-status account-status--'+statusCls+'">'+esc(statusCls)+'</span></td>'
        + '<td><button class="btn-primary-sm" onclick="viewUser(\''+c.id+'\')">View</button></td>'
        + '</tr>';
    }).join('');
    document.getElementById('contactsShowingCount').textContent = 'Showing ' + Math.min(filtered.length,200) + ' of ' + filtered.length + ' users';
  }
  var contactsSearch = document.getElementById('contactsSearchInput');
  if (contactsSearch) contactsSearch.addEventListener('input', renderContacts);
  var contactsFilterVerif = document.getElementById('contactsFilterVerif');
  if (contactsFilterVerif) contactsFilterVerif.addEventListener('change', renderContacts);
  var contactsFilterStatus = document.getElementById('contactsFilterStatus');
  if (contactsFilterStatus) contactsFilterStatus.addEventListener('change', renderContacts);

  /* ── AI Knowledge Base ── */
  function loadAiKb() {
    sbGet('ai_knowledge_base', 'select=*&order=category asc').then(function(data){
      var tbody = document.getElementById('aiKnowledgeTableBody');
      if (!Array.isArray(data) || !data.length) { tbody.innerHTML = '<tr><td colspan="6" class="table-empty">No knowledge entries.</td></tr>'; return; }
      tbody.innerHTML = data.map(function(k){
        return '<tr><td>'+esc(k.category||'')+'</td><td><strong>'+esc(k.question||'')+'</strong></td><td>'+esc((k.answer||'').substring(0,80))+'</td><td style="font-family:var(--font-mono);font-size:.72rem">'+esc(k.keywords||'')+'</td><td><span class="account-status account-status--'+(k.published?'active':'inactive')+'">'+(k.published?'Published':'Draft')+'</span></td><td><button class="btn-primary-sm" onclick="openModal(\'aiKbModal\')">Edit</button></td></tr>';
      }).join('');
    }).catch(function(){ document.getElementById('aiKnowledgeTableBody').innerHTML = '<tr><td colspan="6" class="table-empty">Knowledge base table not found.</td></tr>'; });
  }

  /* ── AI Conversations ── */
  function loadAiLogs() {
    sbGet('ai_conversations', 'select=*&order=created_at desc&limit=200').then(function(data){
      var tbody = document.getElementById('aiLogsTableBody');
      if (!Array.isArray(data) || !data.length) { tbody.innerHTML = '<tr><td colspan="7" class="table-empty">No conversations logged.</td></tr>'; return; }
      tbody.innerHTML = data.map(function(c){
        var statusCls = c.escalated ? 'inactive' : 'active';
        return '<tr><td style="font-family:var(--font-mono);font-size:.72rem">'+esc((c.session_id||'').substring(0,12))+'</td><td>'+esc(c.user_id||'--')+'</td><td>'+esc((c.user_message||'').substring(0,60))+'</td><td>'+esc((c.ai_response||'').substring(0,60))+'</td><td><span class="account-status account-status--'+statusCls+'">'+(c.escalated?'Escalated':'AI Handled')+'</span></td><td>'+esc(c.ip_address||'--')+'</td><td>'+fmtDateTime(c.created_at)+'</td></tr>';
      }).join('');
    }).catch(function(){ document.getElementById('aiLogsTableBody').innerHTML = '<tr><td colspan="7" class="table-empty">Conversations table not found.</td></tr>'; });
  }

  /* ── AI Settings ── */
  function loadAiSettings() {
    sbGet('ai_settings', 'select=*&limit=1').then(function(data){
      if (!Array.isArray(data) || !data.length) return;
      var s = data[0];
      var el = document.getElementById('aiSetEnabled'); if(el) el.checked = s.enabled !== false;
      var wg = document.getElementById('aiSetWelcomeMsg'); if(wg) wg.value = s.welcome_message || '';
      var sq = document.getElementById('aiSetSuggestedQ'); if(sq) sq.value = (s.suggested_questions||[]).join('\n');
      var pl = document.getElementById('aiSetPersonality'); if(pl) pl.value = s.personality || '';
      var oh = document.getElementById('aiSetOfficeHours'); if(oh) oh.value = s.office_hours || '';
      var fb = document.getElementById('aiSetFallbackMsg'); if(fb) fb.value = s.fallback_message || '';
      var es = document.getElementById('aiSetEscalationMsg'); if(es) es.value = s.escalation_message || '';
      var wa = document.getElementById('aiSetWhatsappUrl'); if(wa) wa.value = s.whatsapp_url || '';
    }).catch(function(){});
  }

  /* ── Content Creation & CRUD Event Wireups ── */

  function wireModalTrigger(btnId, modalId, onOpen) {
    var btn = document.getElementById(btnId);
    if (btn) {
      btn.addEventListener('click', function() {
        if (typeof onOpen === 'function') onOpen();
        openModal(modalId);
      });
    }
  }
  function wireModalClose(closeBtnId, modalId) {
    var btn = document.getElementById(closeBtnId);
    if (btn) {
      btn.addEventListener('click', function() {
        closeModal(modalId);
      });
    }
  }

  // 1. Featured Videos CRUD
  wireModalTrigger('addVideoBtn', 'videoModal', function() {
    if (document.getElementById('videoForm')) document.getElementById('videoForm').reset();
    if (document.getElementById('videoFormId')) document.getElementById('videoFormId').value = '';
    if (document.getElementById('videoModalTitle')) document.getElementById('videoModalTitle').textContent = 'Add Video';
  });
  wireModalClose('videoModalClose', 'videoModal');

  var videoForm = document.getElementById('videoForm');
  if (videoForm) {
    videoForm.addEventListener('submit', function(e) {
      e.preventDefault();
      var id = document.getElementById('videoFormId').value;
      var title = (document.getElementById('videoFormTitle').value || '').trim();
      var desc = (document.getElementById('videoFormDesc').value || '').trim();
      var url = (document.getElementById('videoFormUrl').value || '').trim();
      var thumb = (document.getElementById('videoFormThumb').value || '').trim();
      var status = document.getElementById('videoFormStatus').value;

      if (!title || !url) {
        alert('Please fill in required fields (Title and Video URL).');
        return;
      }

      var payload = { title: title, description: desc, video_url: url, thumbnail: thumb, status: status };
      if (id) payload.id = id;

      fetch('api/videos.php', {
        method: id ? 'PATCH' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      })
      .then(function(r){ return r.json(); })
      .then(function(res) {
        if (res && res.success) {
          alert('Video saved successfully.');
          closeModal('videoModal');
          videoForm.reset();
          loadVideos();
        } else {
          alert('Error saving video: ' + ((res && res.error) || 'Failed'));
        }
      })
      .catch(function(err) { alert('Request failed: ' + err.message); });
    });
  }

  window.editVideo = function(id) {
    fetch('api/videos.php?id=' + encodeURIComponent(id))
      .then(function(r){ return r.json(); })
      .then(function(res) {
        var item = (res.data && res.data[0]) ? res.data[0] : null;
        if (!item) return;
        document.getElementById('videoFormId').value = item.id;
        document.getElementById('videoFormTitle').value = item.title || '';
        document.getElementById('videoFormDesc').value = item.description || '';
        document.getElementById('videoFormUrl').value = item.video_url || item.url || '';
        document.getElementById('videoFormThumb').value = item.thumbnail || '';
        document.getElementById('videoFormStatus').value = item.status || 'published';
        document.getElementById('videoModalTitle').textContent = 'Edit Video';
        openModal('videoModal');
      });
  };

  window.deleteVideo = function(id) {
    if (!confirm('Are you sure you want to permanently delete this video?')) return;
    fetch('api/videos.php?id=' + encodeURIComponent(id), { method: 'DELETE' })
      .then(function(r){ return r.json(); })
      .then(function(res) {
        if (res && res.success) {
          alert('Video deleted.');
          loadVideos();
        } else {
          alert('Failed to delete video.');
        }
      });
  };

  // 2. Promotions CRUD
  wireModalTrigger('addPromoBtn', 'promoModal', function() {
    if (document.getElementById('promoForm')) document.getElementById('promoForm').reset();
    if (document.getElementById('promoFormId')) document.getElementById('promoFormId').value = '';
    if (document.getElementById('promoModalTitle')) document.getElementById('promoModalTitle').textContent = 'Add Promotion';
  });
  wireModalClose('promoModalClose', 'promoModal');

  var promoForm = document.getElementById('promoForm');
  if (promoForm) {
    promoForm.addEventListener('submit', function(e) {
      e.preventDefault();
      var id = document.getElementById('promoFormId').value;
      var title = (document.getElementById('promoFormTitle').value || '').trim();
      var desc = (document.getElementById('promoFormDesc').value || '').trim();
      var banner = (document.getElementById('promoFormBanner').value || '').trim();
      var btnText = (document.getElementById('promoFormBtn').value || '').trim();
      var link = (document.getElementById('promoFormLink').value || '').trim();
      var start = document.getElementById('promoFormStart').value;
      var end = document.getElementById('promoFormEnd').value;
      var status = document.getElementById('promoFormStatus').value;

      if (!title) { alert('Please enter promotion title.'); return; }

      var payload = {
        title: title, description: desc, banner_url: banner,
        button_text: btnText, button_link: link, start_date: start,
        end_date: end, status: status
      };
      if (id) payload.id = id;

      fetch('api/promotions.php', {
        method: id ? 'PATCH' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      })
      .then(function(r){ return r.json(); })
      .then(function(res) {
        if (res && res.success) {
          alert('Promotion saved successfully.');
          closeModal('promoModal');
          promoForm.reset();
          loadPromotions();
        } else {
          alert('Error saving promotion: ' + ((res && res.error) || 'Failed'));
        }
      })
      .catch(function(err) { alert('Request failed: ' + err.message); });
    });
  }

  window.editPromo = function(id) {
    fetch('api/promotions.php?id=' + encodeURIComponent(id))
      .then(function(r){ return r.json(); })
      .then(function(res) {
        var item = (res.data && res.data[0]) ? res.data[0] : null;
        if (!item) return;
        document.getElementById('promoFormId').value = item.id;
        document.getElementById('promoFormTitle').value = item.title || '';
        document.getElementById('promoFormDesc').value = item.description || '';
        document.getElementById('promoFormBanner').value = item.banner_url || '';
        document.getElementById('promoFormBtn').value = item.button_text || '';
        document.getElementById('promoFormLink').value = item.button_link || '';
        document.getElementById('promoFormStart').value = item.start_date ? item.start_date.substring(0,10) : '';
        document.getElementById('promoFormEnd').value = item.end_date ? item.end_date.substring(0,10) : '';
        document.getElementById('promoFormStatus').value = item.status || 'active';
        document.getElementById('promoModalTitle').textContent = 'Edit Promotion';
        openModal('promoModal');
      });
  };

  window.deletePromo = function(id) {
    if (!confirm('Are you sure you want to permanently delete this promotion?')) return;
    fetch('api/promotions.php?id=' + encodeURIComponent(id), { method: 'DELETE' })
      .then(function(r){ return r.json(); })
      .then(function(res) {
        if (res && res.success) {
          alert('Promotion deleted.');
          loadPromotions();
        } else {
          alert('Failed to delete promotion.');
        }
      });
  };

  // 3. Featured Signals CRUD
  wireModalTrigger('addSignalBtn', 'signalModal', function() {
    if (document.getElementById('signalForm')) document.getElementById('signalForm').reset();
    if (document.getElementById('signalFormId')) document.getElementById('signalFormId').value = '';
    if (document.getElementById('signalModalTitle')) document.getElementById('signalModalTitle').textContent = 'Add Signal';
  });
  wireModalClose('signalModalClose', 'signalModal');

  var signalForm = document.getElementById('signalForm');
  if (signalForm) {
    signalForm.addEventListener('submit', function(e) {
      e.preventDefault();
      var id = document.getElementById('signalFormId').value;
      var pair = (document.getElementById('signalFormPair').value || '').trim();
      var dir = document.getElementById('signalFormDir').value;
      var entry = (document.getElementById('signalFormEntry').value || '').trim();
      var tp = (document.getElementById('signalFormTp').value || '').trim();
      var sl = (document.getElementById('signalFormSl').value || '').trim();
      var risk = (document.getElementById('signalFormRisk').value || '').trim();
      var conf = parseInt(document.getElementById('signalFormConf').value, 10) || 75;
      var status = document.getElementById('signalFormStatus').value;

      if (!pair || !entry || !tp || !sl) {
        alert('Please fill in required signal fields (Pair, Entry, TP, SL).');
        return;
      }

      var payload = {
        pair: pair, direction: dir, entry: entry, take_profit: tp,
        stop_loss: sl, risk_desc: risk, confidence: conf, status: status
      };
      if (id) payload.id = id;

      var method = id ? 'PATCH' : 'POST';
      sbPost('featured_signals' + (id ? '?id=eq.' + encodeURIComponent(id) : ''), payload, method)
        .then(function(res) {
          alert('Signal saved successfully.');
          closeModal('signalModal');
          signalForm.reset();
          loadSignals();
        })
        .catch(function(err) { alert('Error saving signal: ' + err.message); });
    });
  }

  window.editSignal = function(id) {
    sbGet('featured_signals', 'id=eq.' + encodeURIComponent(id)).then(function(data) {
      var item = (Array.isArray(data) && data[0]) ? data[0] : null;
      if (!item) return;
      document.getElementById('signalFormId').value = item.id;
      document.getElementById('signalFormPair').value = item.pair || '';
      document.getElementById('signalFormDir').value = item.direction || 'buy';
      document.getElementById('signalFormEntry').value = item.entry || '';
      document.getElementById('signalFormTp').value = item.take_profit || '';
      document.getElementById('signalFormSl').value = item.stop_loss || '';
      document.getElementById('signalFormRisk').value = item.risk_desc || '';
      document.getElementById('signalFormConf').value = item.confidence || 75;
      document.getElementById('signalFormStatus').value = item.status || 'published';
      document.getElementById('signalModalTitle').textContent = 'Edit Signal';
      openModal('signalModal');
    });
  };

  window.deleteSignal = function(id) {
    if (!confirm('Are you sure you want to delete this signal?')) return;
    sbDelete('featured_signals?id=eq.' + encodeURIComponent(id)).then(function() {
      alert('Signal deleted.');
      loadSignals();
    });
  };

  // 4. Live Classes CRUD
  wireModalTrigger('addLiveClassBtn', 'liveClassModal', function() {
    if (document.getElementById('liveClassForm')) document.getElementById('liveClassForm').reset();
    if (document.getElementById('liveClassFormId')) document.getElementById('liveClassFormId').value = '';
    if (document.getElementById('liveClassModalTitle')) document.getElementById('liveClassModalTitle').textContent = 'New Live Class';
  });
  wireModalClose('liveClassModalClose', 'liveClassModal');

  var liveClassForm = document.getElementById('liveClassForm');
  if (liveClassForm) {
    liveClassForm.addEventListener('submit', function(e) {
      e.preventDefault();
      var id = (document.getElementById('liveClassFormId') || {}).value || '';
      var titleEl = document.getElementById('liveClassFormTitle');
      var title = (titleEl ? titleEl.value : '').trim();
      var instructorEl = document.getElementById('liveClassFormInstructor');
      var instructor = (instructorEl ? instructorEl.value : '').trim();
      var photoEl = document.getElementById('liveClassFormInstructorPhoto');
      var photo = (photoEl ? photoEl.value : '').trim();
      var descEl = document.getElementById('liveClassFormDescription') || document.getElementById('liveClassFormDesc');
      var desc = (descEl ? descEl.value : '').trim();
      var catEl = document.getElementById('liveClassFormCategory');
      var category = catEl ? catEl.value : 'Trading Strategy';
      var dateEl = document.getElementById('liveClassFormDate');
      var timeEl = document.getElementById('liveClassFormTime');
      var startDtEl = document.getElementById('liveClassFormStartDatetime');
      var date = dateEl ? dateEl.value : '';
      var time = timeEl ? timeEl.value : '';
      var durEl = document.getElementById('liveClassFormDuration');
      var duration = durEl ? (parseInt(durEl.value, 10) || 60) : 60;
      var isLiveEl = document.getElementById('liveClassFormIsLive');
      var isLive = isLiveEl ? isLiveEl.checked : false;
      var meetingUrlEl = document.getElementById('liveClassFormLink') || document.getElementById('liveClassFormMeetingUrl');
      var meetingUrl = (meetingUrlEl ? meetingUrlEl.value : '').trim();

      if (!title || !instructor) {
        alert('Please fill in required fields (Title, Instructor).');
        return;
      }

      var scheduledAt = '';
      if (startDtEl && startDtEl.value) {
        scheduledAt = new Date(startDtEl.value).toISOString();
      } else if (date && time) {
        scheduledAt = new Date(date + 'T' + time + ':00').toISOString();
      } else {
        scheduledAt = new Date().toISOString();
      }

      var payload = {
        title: title, instructor: instructor, instructor_photo: photo,
        description: desc, category: category, scheduled_at: scheduledAt,
        duration: duration, is_live: isLive, meeting_url: meetingUrl
      };
      if (id) payload.id = id;

      sbPost('live_classes' + (id ? '?id=eq.' + encodeURIComponent(id) : ''), payload, id ? 'PATCH' : 'POST')
        .then(function(res) {
          alert('Live class saved successfully.');
          closeModal('liveClassModal');
          liveClassForm.reset();
          loadLiveClasses();
        })
        .catch(function(err) { alert('Error saving live class: ' + err.message); });
    });
  }

  window.editLiveClass = function(id) {
    sbGet('live_classes', 'id=eq.' + encodeURIComponent(id)).then(function(data) {
      var item = (Array.isArray(data) && data[0]) ? data[0] : null;
      if (!item) return;
      var setVal = function(id, val) {
        var el = document.getElementById(id);
        if (el) el.value = (val !== null && val !== undefined) ? val : '';
      };
      setVal('liveClassFormId', item.id);
      setVal('liveClassFormTitle', item.title || '');
      setVal('liveClassFormInstructor', item.instructor || '');
      setVal('liveClassFormInstructorPhoto', item.instructor_photo || '');
      setVal('liveClassFormDescription', item.description || '');
      setVal('liveClassFormDesc', item.description || '');
      setVal('liveClassFormCategory', item.category || 'Trading Strategy');
      if (item.scheduled_at) {
        var d = new Date(item.scheduled_at);
        setVal('liveClassFormDate', d.toISOString().substring(0,10));
        setVal('liveClassFormTime', d.toTimeString().substring(0,5));
        setVal('liveClassFormStartDatetime', d.toISOString().substring(0,16));
      }
      setVal('liveClassFormDuration', item.duration || 60);
      var isLiveEl = document.getElementById('liveClassFormIsLive');
      if (isLiveEl) isLiveEl.checked = !!item.is_live;
      setVal('liveClassFormLink', item.meeting_url || '');
      setVal('liveClassFormMeetingUrl', item.meeting_url || '');
      var modalTitle = document.getElementById('liveClassModalTitle');
      if (modalTitle) modalTitle.textContent = 'Edit Live Class';
      openModal('liveClassModal');
    });
  };

  window.deleteLiveClass = function(id) {
    if (!confirm('Are you sure you want to delete this live class?')) return;
    sbDelete('live_classes?id=eq.' + encodeURIComponent(id)).then(function() {
      alert('Live class deleted.');
      loadLiveClasses();
    });
  };

  // 5. Educational Articles CRUD
  wireModalTrigger('addArticleBtn', 'articleModal', function() {
    if (document.getElementById('articleForm')) document.getElementById('articleForm').reset();
    if (document.getElementById('articleFormId')) document.getElementById('articleFormId').value = '';
    if (document.getElementById('articleModalTitle')) document.getElementById('articleModalTitle').textContent = 'Add Article';
  });
  wireModalClose('articleModalClose', 'articleModal');

  var articleForm = document.getElementById('articleForm');
  if (articleForm) {
    articleForm.addEventListener('submit', function(e) {
      e.preventDefault();
      var id = (document.getElementById('articleFormId') || {}).value || '';
      var titleEl = document.getElementById('articleFormTitle');
      var title = (titleEl ? titleEl.value : '').trim();
      var descEl = document.getElementById('articleFormDesc');
      var desc = (descEl ? descEl.value : '').trim();
      var contentEl = document.getElementById('articleFormContent');
      var content = (contentEl ? contentEl.value : '').trim();
      var catEl = document.getElementById('articleFormCat') || document.getElementById('articleFormCategory');
      var cat = catEl ? catEl.value : 'General';
      var statusEl = document.getElementById('articleFormStatus');
      var status = statusEl ? statusEl.value : 'published';

      if (!title || !content) { alert('Please enter article title and content.'); return; }

      var payload = { title: title, description: desc, content: content, category: cat, status: status };
      if (id) payload.id = id;

      sbPost('educational_articles' + (id ? '?id=eq.' + encodeURIComponent(id) : ''), payload, id ? 'PATCH' : 'POST')
        .then(function() {
          alert('Article saved successfully.');
          closeModal('articleModal');
          articleForm.reset();
          loadArticles();
        })
        .catch(function(err) { alert('Error saving article: ' + err.message); });
    });
  }

  window.editArticle = function(id) {
    sbGet('educational_articles', 'id=eq.' + encodeURIComponent(id)).then(function(data) {
      var item = (Array.isArray(data) && data[0]) ? data[0] : null;
      if (!item) return;
      var setVal = function(id, val) {
        var el = document.getElementById(id);
        if (el) el.value = (val !== null && val !== undefined) ? val : '';
      };
      setVal('articleFormId', item.id);
      setVal('articleFormTitle', item.title || '');
      setVal('articleFormDesc', item.description || '');
      setVal('articleFormContent', item.content || '');
      setVal('articleFormCat', item.category || 'Forex Basics');
      setVal('articleFormCategory', item.category || 'Forex Basics');
      setVal('articleFormStatus', item.status || 'published');
      var modalTitle = document.getElementById('articleModalTitle');
      if (modalTitle) modalTitle.textContent = 'Edit Article';
      openModal('articleModal');
    });
  };

  window.deleteArticle = function(id) {
    if (!confirm('Are you sure you want to delete this article?')) return;
    sbDelete('educational_articles?id=eq.' + encodeURIComponent(id)).then(function() {
      alert('Article deleted.');
      loadArticles();
    });
  };

  // 6. Announcements CRUD
  wireModalTrigger('addAnnounceBtn', 'announceModal', function() {
    if (document.getElementById('announceForm')) document.getElementById('announceForm').reset();
    var annIdEl = document.getElementById('announceFormId') || document.getElementById('annFormId');
    if (annIdEl) annIdEl.value = '';
  });
  wireModalClose('announceModalClose', 'announceModal');
  wireModalClose('annModalClose', 'announceModal');

  var announceForm = document.getElementById('announceForm');
  if (announceForm) {
    announceForm.addEventListener('submit', function(e) {
      e.preventDefault();
      var id = (document.getElementById('announceFormId') || document.getElementById('annFormId') || {}).value || '';
      var titleEl = document.getElementById('announceFormTitle') || document.getElementById('annFormTitle');
      var title = (titleEl ? titleEl.value : '').trim();
      var msgEl = document.getElementById('announceFormMsg') || document.getElementById('annFormMessage');
      var msg = (msgEl ? msgEl.value : '').trim();
      var activeEl = document.getElementById('announceFormActive') || document.getElementById('annFormActive');
      var active = activeEl ? activeEl.checked : true;

      if (!title || !msg) { alert('Please enter announcement title and message.'); return; }

      var payload = { title: title, message: msg, is_active: active };
      if (id) payload.id = id;

      sbPost('announcements' + (id ? '?id=eq.' + encodeURIComponent(id) : ''), payload, id ? 'PATCH' : 'POST')
        .then(function() {
          alert('Announcement saved successfully.');
          closeModal('announceModal');
          announceForm.reset();
          loadAnnouncements();
        })
        .catch(function(err) { alert('Error saving announcement: ' + err.message); });
    });
  }

  window.editAnnounce = function(id) {
    sbGet('announcements', 'id=eq.' + encodeURIComponent(id)).then(function(data) {
      var item = (Array.isArray(data) && data[0]) ? data[0] : null;
      if (!item) return;
      var setVal = function(id, val) {
        var el = document.getElementById(id);
        if (el) el.value = (val !== null && val !== undefined) ? val : '';
      };
      setVal('announceFormId', item.id);
      setVal('annFormId', item.id);
      setVal('announceFormTitle', item.title || '');
      setVal('annFormTitle', item.title || '');
      setVal('announceFormMsg', item.message || '');
      setVal('annFormMessage', item.message || '');
      var activeEl = document.getElementById('announceFormActive') || document.getElementById('annFormActive');
      if (activeEl) activeEl.checked = !!item.is_active;
      openModal('announceModal');
    });
  };

  window.deleteAnnounce = function(id) {
    if (!confirm('Are you sure you want to delete this announcement?')) return;
    sbDelete('announcements?id=eq.' + encodeURIComponent(id)).then(function() {
      alert('Announcement deleted.');
      loadAnnouncements();
    });
  };

  /* ── Live Recent Activity Feed ── */
  function loadRecentActivity() {
    var feedEl = document.getElementById('activityFeedList');
    if (!feedEl) return;

    var pAudit = sbGet('audit_logs', 'select=id,action,created_at,ip_address,details_json&order=created_at.desc&limit=8').catch(function(){ return []; });
    var pAdmin = sbGet('admin_audit_logs', 'select=id,action,created_at,details,admin_id&order=created_at.desc&limit=8').catch(function(){ return []; });
    var pPays  = sbGet('payments', 'select=id,amount_usd,currency,status,created_at&order=created_at.desc&limit=8').catch(function(){ return []; });
    var pUsers = sbGet('profiles', 'select=id,first_name,last_name,email,created_at&order=created_at.desc&limit=8').catch(function(){ return []; });

    Promise.all([pAudit, pAdmin, pPays, pUsers]).then(function(res) {
      var audits = Array.isArray(res[0]) ? res[0] : [];
      var admins = Array.isArray(res[1]) ? res[1] : [];
      var pays   = Array.isArray(res[2]) ? res[2] : [];
      var users  = Array.isArray(res[3]) ? res[3] : [];

      var items = [];
      admins.forEach(function(l) {
        items.push({
          time: l.created_at,
          category: 'Admin Action',
          catClass: 'badge-warning',
          title: l.action || 'Administrative Event',
          actor: l.admin_id || 'Super Admin',
          status: 'Recorded',
          statusClass: 'badge-success'
        });
      });
      audits.forEach(function(l) {
        items.push({
          time: l.created_at,
          category: 'System Audit',
          catClass: 'badge-teal',
          title: l.action || 'System Event',
          actor: l.ip_address || 'System Internal',
          status: 'Logged',
          statusClass: 'badge-success'
        });
      });
      pays.forEach(function(p) {
        var isSuccess = (p.status||'').toLowerCase() === 'succeeded';
        items.push({
          time: p.created_at,
          category: 'Payment',
          catClass: 'badge-gold',
          title: (p.currency || 'USD') + ' ' + (parseFloat(p.amount_usd||0).toFixed(2)) + ' Settlement',
          actor: 'Trader Transaction',
          status: p.status || 'pending',
          statusClass: isSuccess ? 'badge-success' : 'badge-warning'
        });
      });
      users.forEach(function(u) {
        var name = (u.first_name || '') + ' ' + (u.last_name || '');
        if (!name.trim()) name = u.email || 'Trader';
        items.push({
          time: u.created_at,
          category: 'New User',
          catClass: 'badge-blue',
          title: 'Account Registration: ' + name,
          actor: u.email || 'Trader Signup',
          status: 'Active',
          statusClass: 'badge-success'
        });
      });

      items.sort(function(a,b) { return new Date(b.time) - new Date(a.time); });
      var topItems = items.slice(0, 10);

      if (topItems.length === 0) {
        feedEl.innerHTML = '<tr><td colspan="5" style="text-align:center;padding:20px;color:var(--ink-dim);">No platform activity recorded yet.</td></tr>';
        return;
      }

      feedEl.innerHTML = topItems.map(function(item) {
        return '<tr>' +
          '<td data-label="Timestamp" style="font-family:var(--font-mono);font-size:0.75rem;color:var(--ink-dim);">' + esc(fmtDateTime(item.time)) + '</td>' +
          '<td data-label="Category"><span class="badge ' + esc(item.catClass) + '">' + esc(item.category) + '</span></td>' +
          '<td data-label="Event Title" style="font-weight:500;color:var(--ink);">' + esc(item.title) + '</td>' +
          '<td data-label="Actor / Target" style="font-size:0.8rem;color:var(--ink-muted);">' + esc(item.actor) + '</td>' +
          '<td data-label="Status"><span class="badge ' + esc(item.statusClass) + '">' + esc(item.status) + '</span></td>' +
        '</tr>';
      }).join('');
    }).catch(function(err) {
      feedEl.innerHTML = '<tr><td colspan="5" style="text-align:center;padding:20px;color:var(--coral);">Failed to load activity feed: ' + esc(err.message) + '</td></tr>';
    });
  }

  var btnRefreshAct = document.getElementById('btnRefreshActivity');
  if (btnRefreshAct) {
    btnRefreshAct.addEventListener('click', function() {
      loadRecentActivity();
    });
  }

  /* ── Administrator Management ── */
  var cachedAdmins = [];
  var PERMANENT_SUPER_ADMINS = ['bonfacewana3072@gmail.com', 'gackstoneb@gmail.com'];

  function loadAdministrators() {
    var tbody = document.getElementById('adminsTableBody');
    if (!tbody) return;
    tbody.innerHTML = '<tr><td colspan="7" class="table-empty">Loading administrator profiles from Supabase...</td></tr>';

    sbGet('profiles', 'select=id,first_name,last_name,username,email,role,status,created_at&role=in.(admin,super_admin)&order=created_at.asc')
      .then(function(data) {
        var list = Array.isArray(data) ? data : [];
        cachedAdmins = list;
        renderAdministrators(list);
      })
      .catch(function(err) {
        tbody.innerHTML = '<tr><td colspan="7" class="table-empty" style="color:var(--coral);">Failed to retrieve administrators: ' + esc(err.message) + '</td></tr>';
      });
  }

  function renderAdministrators(list) {
    var tbody = document.getElementById('adminsTableBody');
    if (!tbody) return;

    if (!list || list.length === 0) {
      tbody.innerHTML = '<tr><td colspan="7" class="table-empty">No administrator profiles found.</td></tr>';
      return;
    }

    tbody.innerHTML = list.map(function(admin) {
      var emailLower = (admin.email || '').toLowerCase();
      var isSuper = PERMANENT_SUPER_ADMINS.indexOf(emailLower) !== -1 || (admin.role || '').toLowerCase() === 'super_admin';
      var name = ((admin.first_name || '') + ' ' + (admin.last_name || '')).trim() || admin.username || emailLower.split('@')[0];
      var roleBadge = isSuper 
        ? '<span class="badge badge-gold" style="font-weight:600;"><svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" stroke-width="2" style="display:inline;vertical-align:middle;margin-right:3px;"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>Super Administrator</span>'
        : '<span class="badge badge-blue">Administrator</span>';
      
      var actionHtml = isSuper
        ? '<span class="badge badge-secondary" style="font-size:0.75rem;padding:4px 8px;">Permanent Super Admin</span>'
        : '<button class="btn-primary-sm btn-demote-admin" data-id="' + esc(admin.id) + '" data-email="' + esc(admin.email) + '" style="background:var(--coral);border:none;padding:4px 10px;font-size:0.75rem;border-radius:6px;cursor:pointer;">Revoke Admin</button>';

      return '<tr>' +
        '<td data-label="Administrator">' +
          '<div style="display:flex;align-items:center;gap:10px;">' +
            '<div style="width:34px;height:34px;border-radius:50%;background:var(--panel-raised);border:1px solid var(--hairline);display:flex;align-items:center;justify-content:center;font-weight:600;color:var(--gold);font-size:0.85rem;">' + esc(name.charAt(0).toUpperCase()) + '</div>' +
            '<div><div style="font-weight:600;color:var(--ink);">' + esc(name) + '</div><div style="font-size:0.72rem;color:var(--ink-dim);">' + esc(admin.id) + '</div></div>' +
          '</div>' +
        '</td>' +
        '<td data-label="Email" style="font-family:var(--font-mono);font-size:0.82rem;color:var(--ink);">' + esc(admin.email || '--') + '</td>' +
        '<td data-label="Role Level">' + roleBadge + '</td>' +
        '<td data-label="Access Status"><span class="badge badge-success">Active Authorized</span></td>' +
        '<td data-label="Security Level"><span class="badge badge-teal">Enforced 2FA</span></td>' +
        '<td data-label="Appointed" style="font-size:0.8rem;color:var(--ink-dim);">' + esc(fmtDate(admin.created_at)) + '</td>' +
        '<td data-label="Actions">' + actionHtml + '</td>' +
      '</tr>';
    }).join('');

    // Bind demote buttons
    tbody.querySelectorAll('.btn-demote-admin').forEach(function(btn) {
      btn.addEventListener('click', function() {
        var id = this.getAttribute('data-id');
        var email = this.getAttribute('data-email');
        if (!confirm('Are you sure you want to revoke administrator access for ' + email + '?')) return;

        sbPatch('profiles?id=eq.' + encodeURIComponent(id), { role: 'user' })
          .then(function() {
            sbPost('admin_audit_logs', {
              admin_id: 'admin',
              action: 'REVOKE_ADMIN_ROLE',
              target_type: 'user',
              target_id: id,
              details: { revoked_email: email, time: new Date().toISOString() }
            });
            alert('Administrator privileges revoked for ' + email + '. Account role reverted to User.');
            loadAdministrators();
          })
          .catch(function(err) {
            alert('Failed to revoke privileges: ' + err.message);
          });
      });
    });
  }

  // Admin Search filter
  var adminSearchInput = document.getElementById('adminSearchInput');
  if (adminSearchInput) {
    adminSearchInput.addEventListener('input', function() {
      var q = this.value.trim().toLowerCase();
      if (!q) {
        renderAdministrators(cachedAdmins);
        return;
      }
      var filtered = cachedAdmins.filter(function(a) {
        var full = ((a.first_name || '') + ' ' + (a.last_name || '') + ' ' + (a.username || '') + ' ' + (a.email || '')).toLowerCase();
        return full.indexOf(q) !== -1;
      });
      renderAdministrators(filtered);
    });
  }

  // Modal Grant Admin
  var btnOpenGrantModal = document.getElementById('btnOpenGrantAdminModal');
  var btnCloseGrantModal = document.getElementById('modalGrantAdminClose');
  var btnCancelGrantModal = document.getElementById('btnCancelGrantAdmin');
  var formGrantAdmin = document.getElementById('formGrantAdmin');

  if (btnOpenGrantModal) {
    btnOpenGrantModal.addEventListener('click', function() {
      openModal('modalGrantAdmin');
    });
  }
  if (btnCloseGrantModal) {
    btnCloseGrantModal.addEventListener('click', function() {
      closeModal('modalGrantAdmin');
    });
  }
  if (btnCancelGrantModal) {
    btnCancelGrantModal.addEventListener('click', function() {
      closeModal('modalGrantAdmin');
    });
  }

  if (formGrantAdmin) {
    formGrantAdmin.addEventListener('submit', function(e) {
      e.preventDefault();
      var emailInput = document.getElementById('grantAdminEmail');
      var roleSelect = document.getElementById('grantAdminRole');
      var reasonInput = document.getElementById('grantAdminReason');

      var email = emailInput ? emailInput.value.trim() : '';
      var role = roleSelect ? roleSelect.value : 'admin';
      var reason = reasonInput ? reasonInput.value.trim() : 'Appointed by Super Admin';

      if (!email) { alert('Please enter target user email or UUID.'); return; }

      // Lookup user in profiles
      sbGet('profiles', 'select=id,email,first_name,last_name,role&or=(email.eq.' + encodeURIComponent(email) + ',id.eq.' + encodeURIComponent(email) + ')')
        .then(function(users) {
          if (!Array.isArray(users) || users.length === 0) {
            alert('User profile not found for: ' + email + '. Ensure account exists in database.');
            return;
          }
          var targetUser = users[0];
          return sbPatch('profiles?id=eq.' + encodeURIComponent(targetUser.id), { role: role })
            .then(function() {
              return sbPost('admin_audit_logs', {
                admin_id: 'admin',
                action: 'GRANT_ADMIN_ROLE',
                target_type: 'user',
                target_id: targetUser.id,
                details: {
                  email: targetUser.email,
                  granted_role: role,
                  reason: reason,
                  timestamp: new Date().toISOString()
                }
              });
            })
            .then(function() {
              alert('Successfully granted ' + role.toUpperCase() + ' privileges to ' + targetUser.email);
              closeModal('modalGrantAdmin');
              if (emailInput) emailInput.value = '';
              if (reasonInput) reasonInput.value = '';
              loadAdministrators();
            });
        })
        .catch(function(err) {
          alert('Error granting admin role: ' + err.message);
        });
    });
  }

  /* ── Roles & Permissions ── */
  function loadRolesPermissions() {
    console.log('RBAC Matrix view rendered.');
  }

  /* ── Audit Logs Master View ── */
  var masterAuditLogs = [];
  var auditPage = 1;
  var AUDIT_PER_PAGE = 15;

  function loadAuditLogs() {
    var tbody = document.getElementById('auditLogsMasterBody');
    if (!tbody) return;
    tbody.innerHTML = '<tr><td colspan="7" class="table-empty">Loading immutable audit logs...</td></tr>';

    var pAdmin = sbGet('admin_audit_logs', 'select=*&order=created_at.desc&limit=60').catch(function(){ return []; });
    var pAudit = sbGet('audit_logs', 'select=*&order=created_at.desc&limit=100').catch(function(){ return []; });

    Promise.all([pAdmin, pAudit]).then(function(res) {
      var adminLogs = Array.isArray(res[0]) ? res[0] : [];
      var sysLogs = Array.isArray(res[1]) ? res[1] : [];

      var combined = [];
      adminLogs.forEach(function(l) {
        var detailStr = typeof l.details === 'object' ? JSON.stringify(l.details) : String(l.details || '--');
        combined.push({
          timestamp: l.created_at,
          category: 'admin',
          categoryLabel: 'Admin Action',
          catClass: 'badge-gold',
          action: l.action || 'ADMIN_EVENT',
          actor: l.admin_id || 'Super Admin',
          target: (l.target_type || '') + ': ' + (l.target_id || '--'),
          ip: l.ip_address || '127.0.0.1',
          details: detailStr
        });
      });

      sysLogs.forEach(function(l) {
        var action = l.action || 'SYS_EVENT';
        var cat = 'auth';
        var catLabel = 'Auth Event';
        var catClass = 'badge-blue';

        if (action.indexOf('BRIDGE') !== -1 || action.indexOf('DEVICE') !== -1) {
          cat = 'bridge';
          catLabel = 'Bridge / MT5';
          catClass = 'badge-teal';
        } else if (action.indexOf('PAYMENT') !== -1 || action.indexOf('SUB') !== -1) {
          cat = 'financial';
          catLabel = 'Financial';
          catClass = 'badge-gold';
        }

        var detailStr = typeof l.details_json === 'object' ? JSON.stringify(l.details_json) : String(l.details_json || '--');
        combined.push({
          timestamp: l.created_at,
          category: cat,
          categoryLabel: catLabel,
          catClass: catClass,
          action: action,
          actor: l.user_id ? ('User: ' + l.user_id.slice(0, 8) + '...') : 'System',
          target: (l.entity_type || '') + ': ' + (l.entity_id ? l.entity_id.slice(0, 8) + '...' : '--'),
          ip: l.ip_address || '127.0.0.1',
          details: detailStr
        });
      });

      combined.sort(function(a,b) { return new Date(b.timestamp) - new Date(a.timestamp); });
      masterAuditLogs = combined;
      auditPage = 1;
      renderAuditLogsMaster();
    }).catch(function(err) {
      tbody.innerHTML = '<tr><td colspan="7" class="table-empty" style="color:var(--coral);">Failed to load audit logs: ' + esc(err.message) + '</td></tr>';
    });
  }

  function renderAuditLogsMaster() {
    var tbody = document.getElementById('auditLogsMasterBody');
    var pagEl = document.getElementById('auditMasterPagination');
    if (!tbody) return;

    var catFilter = document.getElementById('auditCategoryFilter');
    var catVal = catFilter ? catFilter.value : 'all';

    var searchInput = document.getElementById('auditSearchInput');
    var q = searchInput ? searchInput.value.trim().toLowerCase() : '';

    var filtered = masterAuditLogs.filter(function(item) {
      if (catVal !== 'all' && item.category !== catVal) return false;
      if (q) {
        var str = (item.action + ' ' + item.actor + ' ' + item.target + ' ' + item.ip + ' ' + item.details).toLowerCase();
        if (str.indexOf(q) === -1) return false;
      }
      return true;
    });

    if (filtered.length === 0) {
      tbody.innerHTML = '<tr><td colspan="7" class="table-empty">No matching audit logs found.</td></tr>';
      if (pagEl) pagEl.innerHTML = '';
      return;
    }

    var totalPages = Math.ceil(filtered.length / AUDIT_PER_PAGE);
    if (auditPage > totalPages) auditPage = totalPages;
    if (auditPage < 1) auditPage = 1;

    var start = (auditPage - 1) * AUDIT_PER_PAGE;
    var slice = filtered.slice(start, start + AUDIT_PER_PAGE);

    tbody.innerHTML = slice.map(function(l) {
      return '<tr>' +
        '<td data-label="Timestamp" style="font-family:var(--font-mono);font-size:0.75rem;color:var(--ink-dim);">' + esc(fmtDateTime(l.timestamp)) + '</td>' +
        '<td data-label="Category"><span class="badge ' + esc(l.catClass) + '">' + esc(l.categoryLabel) + '</span></td>' +
        '<td data-label="Action Event" style="font-family:var(--font-mono);font-size:0.8rem;font-weight:600;color:var(--ink);">' + esc(l.action) + '</td>' +
        '<td data-label="Actor" style="font-size:0.8rem;color:var(--ink-muted);">' + esc(l.actor) + '</td>' +
        '<td data-label="Target Entity" style="font-size:0.8rem;color:var(--ink-dim);">' + esc(l.target) + '</td>' +
        '<td data-label="IP Address" style="font-family:var(--font-mono);font-size:0.75rem;color:var(--ink-dim);">' + esc(l.ip) + '</td>' +
        '<td data-label="Details" style="font-family:var(--font-mono);font-size:0.72rem;max-width:240px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;" title="' + esc(l.details) + '">' + esc(l.details) + '</td>' +
      '</tr>';
    }).join('');

    // Pagination
    if (pagEl) {
      var html = '<span style="font-size:0.8rem;color:var(--ink-dim);margin-right:12px;">Page ' + auditPage + ' of ' + totalPages + ' (' + filtered.length + ' total)</span>';
      if (auditPage > 1) {
        html += '<button type="button" class="btn-primary-sm btn-audit-prev" style="margin-right:6px;">Prev</button>';
      }
      if (auditPage < totalPages) {
        html += '<button type="button" class="btn-primary-sm btn-audit-next">Next</button>';
      }
      pagEl.innerHTML = html;

      var prevBtn = pagEl.querySelector('.btn-audit-prev');
      if (prevBtn) {
        prevBtn.addEventListener('click', function() {
          auditPage--;
          renderAuditLogsMaster();
        });
      }
      var nextBtn = pagEl.querySelector('.btn-audit-next');
      if (nextBtn) {
        nextBtn.addEventListener('click', function() {
          auditPage++;
          renderAuditLogsMaster();
        });
      }
    }
  }

  var btnRefreshAudit = document.getElementById('btnRefreshAuditLogs');
  if (btnRefreshAudit) {
    btnRefreshAudit.addEventListener('click', function() {
      loadAuditLogs();
    });
  }
  var auditCatFilter = document.getElementById('auditCategoryFilter');
  if (auditCatFilter) {
    auditCatFilter.addEventListener('change', function() {
      auditPage = 1;
      renderAuditLogsMaster();
    });
  }
  var auditSearchInp = document.getElementById('auditSearchInput');
  if (auditSearchInp) {
    auditSearchInp.addEventListener('input', function() {
      auditPage = 1;
      renderAuditLogsMaster();
    });
  }

  /* ── Admin Settings ── */
  function loadAdminSettings() {
    var raw = localStorage.getItem('bm_admin_settings');
    var cfg = {};
    try { cfg = JSON.parse(raw || '{}'); } catch(e){}

    var elTimeout = document.getElementById('cfgSessionTimeout');
    if (elTimeout && cfg.sessionTimeout) elTimeout.value = cfg.sessionTimeout;

    var el2fa = document.getElementById('cfgEnforce2fa');
    if (el2fa && typeof cfg.enforce2fa === 'boolean') el2fa.checked = cfg.enforce2fa;

    var elAttempts = document.getElementById('cfgMaxLoginAttempts');
    if (elAttempts && cfg.maxLoginAttempts) elAttempts.value = cfg.maxLoginAttempts;

    var elKycBridge = document.getElementById('cfgRequireKycForBridge');
    if (elKycBridge && typeof cfg.requireKycForBridge === 'boolean') elKycBridge.checked = cfg.requireKycForBridge;

    var elExpireKyc = document.getElementById('cfgAutoExpireKyc');
    if (elExpireKyc && typeof cfg.autoExpireKyc === 'boolean') elExpireKyc.checked = cfg.autoExpireKyc;

    var elStrictAml = document.getElementById('cfgStrictAmlGeo');
    if (elStrictAml && typeof cfg.strictAmlGeo === 'boolean') elStrictAml.checked = cfg.strictAmlGeo;

    var elMaint = document.getElementById('cfgMaintenanceMode');
    if (elMaint && typeof cfg.maintenanceMode === 'boolean') elMaint.checked = cfg.maintenanceMode;

    var elNotice = document.getElementById('cfgBroadcastNotice');
    if (elNotice && cfg.broadcastNotice) elNotice.value = cfg.broadcastNotice;
  }

  var btnSaveSettings = document.getElementById('btnSaveAdminSettings');
  if (btnSaveSettings) {
    btnSaveSettings.addEventListener('click', function() {
      var cfg = {
        sessionTimeout: (document.getElementById('cfgSessionTimeout') || {}).value || '60',
        enforce2fa: !!(document.getElementById('cfgEnforce2fa') || {}).checked,
        maxLoginAttempts: (document.getElementById('cfgMaxLoginAttempts') || {}).value || '5',
        requireKycForBridge: !!(document.getElementById('cfgRequireKycForBridge') || {}).checked,
        autoExpireKyc: !!(document.getElementById('cfgAutoExpireKyc') || {}).checked,
        strictAmlGeo: !!(document.getElementById('cfgStrictAmlGeo') || {}).checked,
        maintenanceMode: !!(document.getElementById('cfgMaintenanceMode') || {}).checked,
        broadcastNotice: (document.getElementById('cfgBroadcastNotice') || {}).value || '',
        updatedAt: new Date().toISOString()
      };

      localStorage.setItem('bm_admin_settings', JSON.stringify(cfg));
      sbPost('admin_audit_logs', {
        admin_id: 'admin',
        action: 'UPDATE_ADMIN_SETTINGS',
        target_type: 'system_settings',
        target_id: 'platform_config',
        details: cfg
      });

      alert('Admin security policies and platform configurations have been saved successfully.');
    });
  }

  /* ── Site Content Management ── */
  function loadContent() {
    var editor = document.getElementById('contentEditor');
    if (!editor) return;

    var saved = {};
    try {
      saved = JSON.parse(localStorage.getItem('bm_site_content') || '{}');
    } catch(e){}

    editor.innerHTML = `
      <div class="content-cms-grid" style="display:grid;gap:18px;margin-top:12px;">
        <div class="users-panel" style="padding:18px;border-radius:12px;background:var(--panel-raised);border:1px solid var(--hairline);">
          <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:14px;">
            <h4 style="margin:0;font-size:0.95rem;font-weight:600;color:var(--ink);">Hero & Platform Branding</h4>
            <span class="live-pill" style="font-size:0.7rem;">LIVE CONTENT</span>
          </div>
          <div style="display:grid;gap:14px;">
            <div>
              <label style="font-size:0.75rem;color:var(--ink-dim);display:block;margin-bottom:6px;text-transform:uppercase;letter-spacing:0.04em;">Main Hero Heading</label>
              <input type="text" id="contentHeroTagline" class="form-input" value="${saved.heroTagline || 'Professional Forex Intelligence & MT5 Bot Management OS'}" style="width:100%;height:38px;padding:0 12px;border-radius:8px;border:1px solid var(--hairline);background:var(--panel);color:var(--ink);">
            </div>
            <div>
              <label style="font-size:0.75rem;color:var(--ink-dim);display:block;margin-bottom:6px;text-transform:uppercase;letter-spacing:0.04em;">Hero Subtext Description</label>
              <textarea id="contentHeroSubtext" class="form-input" rows="2" style="width:100%;padding:8px 12px;border-radius:8px;border:1px solid var(--hairline);background:var(--panel);color:var(--ink);">${saved.heroSubtext || 'Precision algorithmic indicators, real-time institutional sentiment tracking, and high-performance MetaTrader 5 automation.'}</textarea>
            </div>
          </div>
        </div>

        <div class="users-panel" style="padding:18px;border-radius:12px;background:var(--panel-raised);border:1px solid var(--hairline);">
          <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:14px;">
            <h4 style="margin:0;font-size:0.95rem;font-weight:600;color:var(--ink);">Global Announcement Banner</h4>
            <span class="live-pill" style="font-size:0.7rem;">SITEWIDE</span>
          </div>
          <div style="display:grid;gap:14px;">
            <div>
              <label style="font-size:0.75rem;color:var(--ink-dim);display:block;margin-bottom:6px;text-transform:uppercase;letter-spacing:0.04em;">Banner Text</label>
              <input type="text" id="contentBannerText" class="form-input" value="${saved.bannerText || 'Special Launch: Lifetime access to BM Forex Hub Elite signals and bot companion.'}" style="width:100%;height:38px;padding:0 12px;border-radius:8px;border:1px solid var(--hairline);background:var(--panel);color:var(--ink);">
            </div>
            <div style="display:flex;align-items:center;gap:10px;">
              <input type="checkbox" id="contentBannerActive" ${saved.bannerActive !== false ? 'checked' : ''} style="width:16px;height:16px;cursor:pointer;">
              <label for="contentBannerActive" style="font-size:0.85rem;color:var(--ink);cursor:pointer;">Display announcement banner to all platform visitors</label>
            </div>
          </div>
        </div>

        <div class="users-panel" style="padding:18px;border-radius:12px;background:var(--panel-raised);border:1px solid var(--hairline);">
          <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:14px;">
            <h4 style="margin:0;font-size:0.95rem;font-weight:600;color:var(--ink);">Support & Community Contact Channels</h4>
            <span class="live-pill" style="font-size:0.7rem;">CHANNELS</span>
          </div>
          <div style="display:grid;grid-template-columns:repeat(auto-fit, minmax(260px, 1fr));gap:14px;">
            <div>
              <label style="font-size:0.75rem;color:var(--ink-dim);display:block;margin-bottom:6px;text-transform:uppercase;letter-spacing:0.04em;">Official Support Email</label>
              <input type="email" id="contentSupportEmail" class="form-input" value="${saved.supportEmail || 'support@bmforexhub.com'}" style="width:100%;height:38px;padding:0 12px;border-radius:8px;border:1px solid var(--hairline);background:var(--panel);color:var(--ink);">
            </div>
            <div>
              <label style="font-size:0.75rem;color:var(--ink-dim);display:block;margin-bottom:6px;text-transform:uppercase;letter-spacing:0.04em;">Discord Community Invitation Link</label>
              <input type="url" id="contentDiscordUrl" class="form-input" value="${saved.discordUrl || 'https://discord.gg/bmforexhub'}" style="width:100%;height:38px;padding:0 12px;border-radius:8px;border:1px solid var(--hairline);background:var(--panel);color:var(--ink);">
            </div>
          </div>
        </div>
      </div>
    `;

    var saveBtn = document.getElementById('saveContentBtn');
    if (saveBtn && !saveBtn.dataset.bound) {
      saveBtn.dataset.bound = 'true';
      saveBtn.addEventListener('click', function() {
        var heroTagline = document.getElementById('contentHeroTagline')?.value || '';
        var heroSubtext = document.getElementById('contentHeroSubtext')?.value || '';
        var bannerText = document.getElementById('contentBannerText')?.value || '';
        var bannerActive = document.getElementById('contentBannerActive')?.checked ?? true;
        var supportEmail = document.getElementById('contentSupportEmail')?.value || '';
        var discordUrl = document.getElementById('contentDiscordUrl')?.value || '';

        var toSave = {
          heroTagline: heroTagline,
          heroSubtext: heroSubtext,
          bannerText: bannerText,
          bannerActive: bannerActive,
          supportEmail: supportEmail,
          discordUrl: discordUrl,
          updatedAt: new Date().toISOString()
        };

        try {
          localStorage.setItem('bm_site_content', JSON.stringify(toSave));
        } catch(e){}

        logAudit({
          action: 'UPDATE_SITE_CONTENT',
          target_type: 'cms_content',
          target_id: 'site_settings',
          details: toSave
        });

        alert('Site content settings updated and published successfully.');
      });
    }
  }

  /* ── Init Routing ── */
  showSection(getTargetSection(), false);

})();
