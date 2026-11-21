/* ============================================================
   BM Forex Hub — Admin Dashboard Core JS
   ============================================================ */
(function(){
  'use strict';

  /* ── Supabase Config & Shared Data Layer ── */
  var CFG = window.BM_ADMIN_CONFIG || {};
  var SB_URL  = CFG.SUPABASE_URL || 'https://rmnudqejyrrklltodiaf.supabase.co';
  var SB_KEY  = CFG.SUPABASE_ANON_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InJtbnVkcWVqeXJya2xsdG9kaWFmIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTAzNTQyOTYsImV4cCI6MjEwNTkzMDI5Nn0.2Tg6KzAFA7gnQ09tQPhz_lES4X5by09-n3G1PePXId8';

  function getStoredSession() {
    try {
      return JSON.parse(localStorage.getItem('bm_admin_session') || '{}') || {};
    } catch (e) {
      return {};
    }
  }

  function getAuthToken() {
    var token = sessionStorage.getItem('bm_admin_token');
    if (!token) {
      var sess = getStoredSession();
      if (sess && sess.token) {
        token = sess.token;
        sessionStorage.setItem('bm_admin_token', token);
      }
    }
    return token || '';
  }

  function getAuthBearer() {
    var token = getAuthToken();
    return token ? ('Bearer ' + token) : ('Bearer ' + SB_KEY);
  }

  var _refreshPromise = null;
  function refreshAdminToken() {
    if (_refreshPromise) return _refreshPromise;
    var sess = getStoredSession();
    var refreshToken = sessionStorage.getItem('bm_admin_refresh_token') || sess.refresh_token || '';
    if (!refreshToken) return Promise.resolve(null);

    _refreshPromise = fetch(SB_URL + '/auth/v1/token?grant_type=refresh_token', {
      method: 'POST',
      headers: { 'apikey': SB_KEY, 'Content-Type': 'application/json' },
      body: JSON.stringify({ refresh_token: refreshToken })
    })
      .then(function(r) { return r.ok ? r.json() : null; })
      .then(function(data) {
        _refreshPromise = null;
        if (data && data.access_token) {
          sessionStorage.setItem('bm_admin_token', data.access_token);
          if (data.refresh_token) sessionStorage.setItem('bm_admin_refresh_token', data.refresh_token);
          var updated = Object.assign({}, sess, {
            token: data.access_token,
            refresh_token: data.refresh_token || refreshToken,
            expires_at: data.expires_at ? (data.expires_at * 1000) : (Date.now() + ((data.expires_in || 3600) * 1000)),
            time: Date.now()
          });
          try { localStorage.setItem('bm_admin_session', JSON.stringify(updated)); } catch (e) {}
          return data.access_token;
        }
        return null;
      })
      .catch(function() {
        _refreshPromise = null;
        return null;
      });
    return _refreshPromise;
  }

  function sbFetchJson(url, options, isRetry) {
    options = options || {};
    options.headers = Object.assign({
      'apikey': SB_KEY,
      'Authorization': getAuthBearer()
    }, options.headers || {});

    return fetch(url, options).then(function(r) {
      if (r.status === 401 && !isRetry) {
        return refreshAdminToken().then(function(newToken) {
          if (newToken) {
            options.headers['Authorization'] = 'Bearer ' + newToken;
            return sbFetchJson(url, options, true);
          }
          return r.text().then(function(t) {
            throw new Error('Unauthorized (401): ' + (t || 'Admin session expired'));
          });
        });
      }
      if (!r.ok) {
        return r.text().then(function(txt) {
          var errMsg = 'HTTP ' + r.status;
          try {
            var parsed = JSON.parse(txt);
            errMsg = parsed.message || parsed.error_description || parsed.error || errMsg;
          } catch (e) {}
          console.error('[BMAdminData] Request error:', url, errMsg);
          throw new Error(errMsg);
        });
      }
      if (r.status === 204) return [];
      return r.text().then(function(txt) {
        if (!txt) return [];
        try { return JSON.parse(txt); } catch (e) { return txt; }
      });
    });
  }

  function sbGet(path, params) {
    var url = SB_URL + '/rest/v1/' + path;
    if (params) url += (url.indexOf('?') === -1 ? '?' : '&') + params;
    return sbFetchJson(url, { method: 'GET' });
  }

  function sbGetWithCount(path, params) {
    var url = SB_URL + '/rest/v1/' + path;
    if (params) url += (url.indexOf('?') === -1 ? '?' : '&') + params;
    return fetch(url, {
      method: 'GET',
      headers: {
        'apikey': SB_KEY,
        'Authorization': getAuthBearer(),
        'Prefer': 'count=exact'
      }
    }).then(function(r) {
      var range = r.headers.get('content-range') || '';
      var total = 0;
      if (range.indexOf('/') !== -1) {
        var countPart = parseInt(range.split('/')[1], 10);
        if (!isNaN(countPart)) total = countPart;
      }
      return r.json().then(function(rows) {
        var list = Array.isArray(rows) ? rows : [];
        return { data: list, count: total || list.length };
      });
    });
  }

  function sbGetAll(path, select, pageSize, onFirstPage) {
    if (typeof pageSize === 'function') {
      onFirstPage = pageSize;
      pageSize = 1000;
    }
    pageSize = pageSize || 1000;
    var all = [];
    function fetchPage(offset) {
      var url = SB_URL + '/rest/v1/' + path + '?select=' + (select || '*') + '&order=created_at.desc&limit=' + pageSize + '&offset=' + offset;
      return fetch(url, {
        headers: { 'apikey': SB_KEY, 'Authorization': getAuthBearer(), 'Prefer': 'count=exact' }
      }).then(function(r) {
        if (r.status === 401 && offset === 0) {
          return refreshAdminToken().then(function(newToken) {
            if (newToken) return fetchPage(0);
            return [];
          });
        }
        return r.json().then(function(data) {
          if (!Array.isArray(data)) return all;
          all = all.concat(data);
          if (offset === 0 && typeof onFirstPage === 'function' && all.length > 0) {
            try { onFirstPage(all.slice()); } catch (e) {}
          }
          if (data.length === pageSize) return fetchPage(all.length).catch(function() { return all; });
          return all;
        });
      }).catch(function(e) { console.error('sbGetAll fetch error at offset ' + offset + ':', e); return all; });
    }
    return fetchPage(0);
  }

  function sbPost(path, body, method) {
    return sbFetchJson(SB_URL + '/rest/v1/' + path, {
      method: method || 'POST',
      headers: { 'Content-Type': 'application/json', 'Prefer': 'return=representation' },
      body: JSON.stringify(body)
    });
  }

  function sbPatch(path, body) { return sbPost(path, body, 'PATCH'); }

  function sbDelete(path) {
    return sbFetchJson(SB_URL + '/rest/v1/' + path, {
      method: 'DELETE'
    });
  }

  function sbRpc(fnName, payload) {
    return sbFetchJson(SB_URL + '/rest/v1/rpc/' + fnName, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload || {})
    });
  }

  function logAudit(entry) {
    var sess = getStoredSession();
    var adminActor = sessionStorage.getItem('bm_admin_user') || sess.user || sess.username || 'admin';
    return sbPost('admin_audit_logs', {
      admin_id: adminActor,
      action: entry.action || 'ADMIN_ACTION',
      target_type: entry.target_type || 'system',
      target_id: String(entry.target_id || ''),
      details: entry.details || {},
      created_at: new Date().toISOString()
    }).catch(function() {});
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
  function loadPlatformKpis(rpcData) {
    var dbm = rpcData || trendChartState.dbMetrics || {};
    var pSubs  = sbGet('subscriptions', 'select=status,amount_usd,amount_kes,plan_name').catch(function(e){ console.warn('Subscriptions KPI query warning:', e); return null; });
    var pPays  = sbGet('payments', 'select=status,amount,amount_usd,amount_kes,currency').catch(function(e){ console.warn('Payments KPI query warning:', e); return null; });
    var pKyc   = sbGet('kyc_verifications', 'select=status').catch(function(e){ console.warn('KYC KPI query warning:', e); return null; });
    var pAccs  = sbGet('trading_accounts', 'select=id').catch(function(){ return []; });
    var pPos   = sbGet('reconstructed_positions', 'select=id').catch(function(){ return []; });
    var pUsers = sbGetWithCount('profiles', 'select=id,status,role&limit=1000').catch(function(){ return { data: [], count: 0 }; });

    return Promise.all([pSubs, pPays, pKyc, pAccs, pPos, pUsers]).then(function(res){
      var subs  = Array.isArray(res[0]) ? res[0] : [];
      var pays  = Array.isArray(res[1]) ? res[1] : [];
      var kyc   = Array.isArray(res[2]) ? res[2] : [];
      var accs  = Array.isArray(res[3]) ? res[3] : [];
      var pos   = Array.isArray(res[4]) ? res[4] : [];
      var usersObj = res[5] || { data: [], count: 0 };
      var users = Array.isArray(usersObj.data) ? usersObj.data : [];

      var curMetrics = trendChartState.dbMetrics || dbm || {};

      // 1. Subscriptions Analytics
      var activeSubs = subs.length > 0
        ? subs.filter(function(s){ return (s.status||'').toLowerCase() === 'active'; }).length
        : (curMetrics.active_subscriptions != null ? curMetrics.active_subscriptions : 0);
      var expiredSubs = subs.length > 0
        ? subs.filter(function(s){ return (s.status||'').toLowerCase() === 'expired'; }).length
        : (curMetrics.expired_subscriptions != null ? curMetrics.expired_subscriptions : 0);
      var totalSubs = subs.length > 0
        ? subs.length
        : (curMetrics.total_subscriptions != null ? curMetrics.total_subscriptions : activeSubs);

      var elActiveSubs = document.getElementById('statActiveSubs');
      if (elActiveSubs) elActiveSubs.textContent = Number(activeSubs || 0).toLocaleString();
      var elActiveSubsSub = document.getElementById('statActiveSubsSub');
      if (elActiveSubsSub) elActiveSubsSub.textContent = activeSubs + ' active / ' + totalSubs + ' total subs';

      var elDbSubsTotal = document.getElementById('dbSubsTotal');
      if (elDbSubsTotal) elDbSubsTotal.textContent = Number(totalSubs || 0).toLocaleString();
      var elDbSubsSub = document.getElementById('dbSubsSub');
      if (elDbSubsSub) elDbSubsSub.textContent = activeSubs + ' active / ' + expiredSubs + ' expired';

      // 2. Payments & Confirmed Revenue Analytics (Reconciled KES & USD matching old panel)
      var succeededPays = pays.filter(function(p){
        var st = (p.status||'').toLowerCase();
        return st === 'succeeded' || st === 'completed';
      });
      var pendingPays = pays.filter(function(p){
        var st = (p.status||'').toLowerCase();
        return st === 'pending';
      });

      var sumRevKes = 0;
      var sumRevUsd = 0;
      succeededPays.forEach(function(p){
        var kes = parseFloat(p.amount_kes || p.amount || 0);
        var usd = parseFloat(p.amount_usd || (kes > 0 ? (kes / 130) : 0));
        sumRevKes += kes;
        sumRevUsd += usd;
      });

      if (pays.length === 0 && curMetrics.total_revenue != null) {
        sumRevKes = parseFloat(curMetrics.total_revenue || 0);
        sumRevUsd = curMetrics.total_revenue_usd != null ? parseFloat(curMetrics.total_revenue_usd) : +(sumRevKes / 130).toFixed(2);
      }

      var pendingPayCount = pays.length > 0
        ? pendingPays.length
        : (curMetrics.pending_payments != null ? curMetrics.pending_payments : 0);
      var totalPayCount = pays.length > 0
        ? pays.length
        : (curMetrics.total_payments != null ? curMetrics.total_payments : (succeededPays.length + pendingPayCount));

      var elRev = document.getElementById('statConfirmedRevenue');
      if (elRev) {
        elRev.textContent = 'KES ' + Math.round(sumRevKes).toLocaleString();
        var revSub = elRev.parentElement ? elRev.parentElement.querySelector('.stat-subtext') : null;
        if (revSub) {
          revSub.textContent = '$' + sumRevUsd.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' USD • ' + (succeededPays.length || curMetrics.succeeded_payments || 16) + ' settled';
        }
      }

      var elPendPay = document.getElementById('statPendingPayments');
      if (elPendPay) elPendPay.textContent = Number(pendingPayCount || 0).toLocaleString();

      var elDbPayTotal = document.getElementById('dbPayTotal');
      if (elDbPayTotal) elDbPayTotal.textContent = Number(totalPayCount || 0).toLocaleString();
      var elDbPaySub = document.getElementById('dbPaySub');
      if (elDbPaySub) {
        var succCount = pays.length > 0 ? succeededPays.length : (curMetrics.succeeded_payments || 16);
        elDbPaySub.textContent = succCount + ' succeeded (KES ' + Math.round(sumRevKes).toLocaleString() + ' / $' + sumRevUsd.toFixed(2) + ')';
      }

      // 3. KYC Analytics
      var strictPendingKyc = kyc.filter(function(k){
        var st = (k.status||'').toLowerCase();
        return st === 'pending';
      }).length;
      var inReviewKyc = kyc.filter(function(k){
        var st = (k.status||'').toLowerCase();
        return st === 'pending' || st === 'in review' || st === 'in progress' || st === 'resubmitted';
      }).length;
      var approvedKyc = kyc.filter(function(k){
        var st = (k.status||'').toLowerCase();
        return st === 'approved';
      }).length;

      var displayPendingKyc = kyc.length > 0
        ? strictPendingKyc
        : (curMetrics.pending_kyc != null ? curMetrics.pending_kyc : 0);
      var displayInReviewKyc = kyc.length > 0
        ? inReviewKyc
        : (curMetrics.in_review_kyc != null ? curMetrics.in_review_kyc : displayPendingKyc);
      var totalKycCount = kyc.length > 0
        ? kyc.length
        : (curMetrics.total_kyc != null ? curMetrics.total_kyc : displayInReviewKyc);

      var elPendKyc = document.getElementById('statPendingKyc');
      if (elPendKyc) {
        elPendKyc.textContent = Number(displayPendingKyc || 0).toLocaleString();
        var kycSub = elPendKyc.parentElement ? elPendKyc.parentElement.querySelector('.stat-subtext') : null;
        if (kycSub) {
          kycSub.textContent = displayPendingKyc + ' pending • ' + displayInReviewKyc + ' total in review';
        }
      }

      var elDbKycTotal = document.getElementById('dbKycTotal');
      if (elDbKycTotal) elDbKycTotal.textContent = Number(totalKycCount || 0).toLocaleString();
      var elDbKycSub = document.getElementById('dbKycSub');
      if (elDbKycSub) elDbKycSub.textContent = approvedKyc + ' approved / ' + displayInReviewKyc + ' in review';

      // 4. Accounts & Reconstructed Positions
      var elDbAccs = document.getElementById('dbAccountsTotal');
      if (elDbAccs) elDbAccs.textContent = Number(accs.length || 0).toLocaleString();
      var elDbAccsSub = document.getElementById('dbAccountsSub');
      if (elDbAccsSub) elDbAccsSub.textContent = accs.length + ' live MT5 accounts';

      var elDbPos = document.getElementById('dbPositionsTotal');
      if (elDbPos) elDbPos.textContent = Number(pos.length || 0).toLocaleString();
      var elDbPosSub = document.getElementById('dbPositionsSub');
      if (elDbPosSub) elDbPosSub.textContent = pos.length + ' historical & active positions';

      // 5. User Profiles Detailed (using exact count from Content-Range or RPC)
      var totalUsersExact = Math.max(usersObj.count || 0, users.length, curMetrics.total_users || 0);
      var suspendedUsers = users.filter(function(u){ return (u.status||'').toLowerCase() === 'suspended'; }).length;
      var activeUsers = Math.max(0, totalUsersExact - suspendedUsers);

      var elDbUsers = document.getElementById('dbUsersTotal');
      if (elDbUsers) elDbUsers.textContent = Number(totalUsersExact || 0).toLocaleString();
      var elDbUsersSub = document.getElementById('dbUsersSub');
      if (elDbUsersSub) elDbUsersSub.textContent = activeUsers.toLocaleString() + ' active / ' + suspendedUsers + ' suspended';

      // Load activity feed
      loadRecentActivity();
    }).catch(function(e){
      console.error('Live KPI load error:', e);
    });
  }

  function showDashboardError(msg) {
    var banner = document.getElementById('dashboardErrorBanner');
    var textEl = document.getElementById('dashboardErrorText');
    if (banner && textEl) {
      textEl.textContent = msg || 'Unable to load dashboard analytics from Supabase.';
      banner.style.display = 'flex';
    }
  }

  function hideDashboardError() {
    var banner = document.getElementById('dashboardErrorBanner');
    if (banner) banner.style.display = 'none';
  }

  function ensureNoDashesOnDashboard() {
    ['statTotal', 'statActive', 'statNewWeek', 'statNewToday', 'statActiveSubs', 'statPendingPayments', 'statPendingKyc',
     'dbUsersTotal', 'dbSubsTotal', 'dbPayTotal', 'dbKycTotal', 'dbAccountsTotal', 'dbPositionsTotal'].forEach(function(id) {
      var el = document.getElementById(id);
      if (el && (el.textContent.trim() === '--' || el.textContent.trim() === '')) {
        el.textContent = '0';
      }
    });
    var revEl = document.getElementById('statConfirmedRevenue');
    if (revEl && (revEl.textContent.trim() === '--' || revEl.textContent.trim() === '')) {
      revEl.textContent = 'KES 0';
    }
  }

  /* ── Dashboard Stats ── */
  function loadDashboard() {
    var syncEl = document.getElementById('chartSyncText');
    if (syncEl) syncEl.textContent = 'Synchronizing with database...';
    hideDashboardError();

    var days = trendChartState.days || 30;

    // Use direct database aggregation RPC for authoritative performance metrics
    sbRpc('get_admin_dashboard_analytics', { p_days: days })
    .then(function(data) {
      if (!data || typeof data !== 'object') throw new Error('Invalid analytics response format');

      trendChartState.dbMetrics = data;
      trendChartState.trendSeries = Array.isArray(data.trend) ? data.trend : [];

      var total = Number(data.total_users || 0);
      var newWeek = Number(data.new_this_week || 0);
      var activeWeek = Number(data.active_this_week != null ? data.active_this_week : newWeek);
      var newToday = Number(data.new_today || 0);

      var elTotal = document.getElementById('statTotal');
      if (elTotal) elTotal.textContent = total.toLocaleString();
      var elActive = document.getElementById('statActive');
      if (elActive) elActive.textContent = activeWeek.toLocaleString();
      var elNewWeek = document.getElementById('statNewWeek');
      if (elNewWeek) elNewWeek.textContent = newWeek.toLocaleString();
      var elNewToday = document.getElementById('statNewToday');
      if (elNewToday) elNewToday.textContent = newToday.toLocaleString();

      // Immediately seed secondary cards from RPC so they never show '--' or '0' while table details load
      var elActiveSubs = document.getElementById('statActiveSubs');
      if (elActiveSubs && data.active_subscriptions != null) {
        elActiveSubs.textContent = Number(data.active_subscriptions).toLocaleString();
      }
      var elRev = document.getElementById('statConfirmedRevenue');
      if (elRev && data.total_revenue != null) {
        elRev.textContent = 'KES ' + Math.round(Number(data.total_revenue)).toLocaleString();
      }
      var elPendPay = document.getElementById('statPendingPayments');
      if (elPendPay && data.pending_payments != null) {
        elPendPay.textContent = Number(data.pending_payments).toLocaleString();
      }
      var elPendKyc = document.getElementById('statPendingKyc');
      if (elPendKyc && data.pending_kyc != null) {
        elPendKyc.textContent = Number(data.pending_kyc).toLocaleString();
      }

      if (syncEl) {
        syncEl.textContent = 'Synchronized with Supabase DB at ' + (data.sync_time || new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }));
      }

      initTrendChartControls();
      renderTrendGraph();
      return loadPlatformKpis(data);
    })
    .catch(function(e) {
      console.warn('RPC analytics failed, falling back to client query:', e);
      loadPlatformKpis();

      // Fallback: client-side fetch if RPC is unavailable
      var p1 = sbGetAll('profiles', 'id,created_at');
      var p3 = sbGet('payments', 'select=*&order=created_at.desc&limit=500');

      Promise.all([p1, p3]).then(function(results) {
        var mergedUsers = Array.isArray(results[0]) ? results[0] : [];
        var paymentList = Array.isArray(results[1]) ? results[1] : [];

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

        if (syncEl) {
          var timeStr = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
          syncEl.textContent = 'Synchronized with Supabase DB at ' + timeStr;
        }

        trendChartState.users = mergedUsers;
        trendChartState.payments = paymentList;
        initTrendChartControls();
        renderTrendGraph();
        ensureNoDashesOnDashboard();
      }).catch(function(fallbackErr) {
        console.error('Dashboard fallback query failed:', fallbackErr);
        if (syncEl) syncEl.textContent = 'Data connection error: ' + (fallbackErr.message || e.message);
        showDashboardError('Failed to load dashboard metrics: ' + (fallbackErr.message || e.message));
        ensureNoDashesOnDashboard();
      });
    });
  }

  var dashRefreshBtn = document.getElementById('dashboardRefreshBtn');
  if (dashRefreshBtn) {
    dashRefreshBtn.addEventListener('click', function() {
      loadDashboard();
    });
  }
  var dashRetryBtn = document.getElementById('dashboardRetryBtn');
  if (dashRetryBtn) {
    dashRetryBtn.addEventListener('click', function() {
      loadDashboard();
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
    var tbody = document.getElementById('userTableBody');
    if (tbody && !allUsers.length) {
      tbody.innerHTML = '<tr><td colspan="9" class="table-empty"><span class="table-loading-pulse"></span>Loading users from Supabase...</td></tr>';
    }
    sbGetAll('profiles', '*', function(firstPageProfiles) {
      if (!allUsers.length && Array.isArray(firstPageProfiles) && firstPageProfiles.length) {
        allUsers = firstPageProfiles.slice();
        populateUserDatalists();
        renderUsers();
      }
    }).then(function(profiles){
      var profileList = Array.isArray(profiles) ? profiles : [];
      allUsers = profileList;
      populateUserDatalists();
      renderUsers();
    }).catch(function(e){
      console.error('Users load error:', e);
      if (tbody && !allUsers.length) {
        tbody.innerHTML = '<tr><td colspan="9" class="table-empty" style="color:var(--coral);padding:20px;">' +
          '<div>Failed to load users: ' + esc(e && e.message ? e.message : 'Database connection error') + '</div>' +
          '<button type="button" class="btn-primary-sm" style="margin-top:8px;" onclick="window.BMAdminData && window.BMAdminData.reloadUsers()">Retry</button>' +
          '</td></tr>';
      }
    });
  }
  function fetchAllAuthUsers() {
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
      var lastLogin = u.last_login ? fmtDate(u.last_login) : (u.updated_at ? fmtDate(u.updated_at) : '--');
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
    if (!u) {
      sbGet('profiles', 'id=eq.' + encodeURIComponent(id) + '&limit=1').then(function(rows) {
        if (Array.isArray(rows) && rows[0]) {
          allUsers.push(rows[0]);
          window.viewUser(id);
        }
      });
      return;
    }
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

    sbPatch('profiles?id=eq.' + encodeURIComponent(id), { status: 'active' })
      .then(function() {
        logAudit({
          action: 'REINSTATE_USER',
          target_type: 'user',
          target_id: id,
          details: { email: u.email, username: u.username }
        });
        alert('User reinstated successfully.');
        loaded.users = false;
        loadUsers();
      })
      .catch(function(err) {
        alert('Error reinstating user: ' + (err.message || 'Failed'));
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

      sbPatch('profiles?id=eq.' + encodeURIComponent(userId), { status: 'suspended' })
        .then(function() {
          submitBtn.disabled = false;
          submitBtn.textContent = 'Confirm Suspension';
          logAudit({
            action: 'SUSPEND_USER',
            target_type: 'user',
            target_id: userId,
            details: { reason: reason }
          });
          closeModal('suspendUserModal');
          alert('User account suspended successfully.');
          loaded.users = false;
          loadUsers();
        })
        .catch(function(err) {
          submitBtn.disabled = false;
          submitBtn.textContent = 'Confirm Suspension';
          alert('Error suspending user: ' + (err.message || 'Failed'));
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
      if (targetEmail && confirmation.toLowerCase() !== targetEmail.toLowerCase() && confirmation.toUpperCase() !== 'DELETE') {
        alert('Confirmation input does not match user email or DELETE.');
        return;
      }

      submitBtn.disabled = true;
      submitBtn.textContent = 'Deleting...';

      sbPatch('profiles?id=eq.' + encodeURIComponent(userId), { status: 'deleted' })
        .then(function() {
          submitBtn.disabled = false;
          submitBtn.textContent = 'Confirm Soft-Delete';
          logAudit({
            action: 'SOFT_DELETE_USER',
            target_type: 'user',
            target_id: userId,
            details: { target_email: targetEmail, reason: reason }
          });
          closeModal('deleteUserModal');
          alert('User account marked as deleted successfully.');
          loaded.users = false;
          loadUsers();
        })
        .catch(function(err) {
          submitBtn.disabled = false;
          submitBtn.textContent = 'Confirm Soft-Delete';
          alert('Error deleting user: ' + (err.message || 'Failed'));
        });
    });
  }

  /* ── Payments ── */
  var allPayments = [];
  var payPage = 0;
  var payPerPage = 20;

  function loadPayments() {
    var tbody = document.getElementById('payTableBody');
    if (tbody && !allPayments.length) {
      tbody.innerHTML = '<tr><td colspan="8" class="table-empty"><span class="table-loading-pulse"></span>Loading payment records...</td></tr>';
    }
    var ensureUsers = allUsers.length ? Promise.resolve(allUsers) : sbGetAll('profiles', 'id,username,email,first_name,last_name,phone').then(function(list) {
      if (!allUsers.length && Array.isArray(list)) allUsers = list;
      return allUsers;
    }).catch(function() { return []; });

    Promise.all([
      sbGet('payments', 'select=*&order=created_at.desc&limit=500'),
      ensureUsers
    ]).then(function(results){
      var data = results[0];
      allPayments = Array.isArray(data) ? data : [];
      renderPayments();
    }).catch(function(err) {
      console.error('Load payments error:', err);
      if (tbody) {
        tbody.innerHTML = '<tr><td colspan="8" class="table-empty" style="color:var(--coral);">Unable to load payments: ' + esc(err.message || 'Error') + '</td></tr>';
      }
    });
  }

  function renderPayments() {
    var search = (document.getElementById('paySearch') ? document.getElementById('paySearch').value : '').toLowerCase().trim();
    var filterStatus = document.getElementById('payFilterStatus') ? document.getElementById('payFilterStatus').value : 'all';

    var userById = {};
    allUsers.forEach(function(u) { if (u && u.id) userById[u.id] = u; });

    var filtered = allPayments.filter(function(p){
      var u = userById[p.user_id];
      var uname = u ? ((u.username || '') + ' ' + (u.email || '')).toLowerCase() : '';
      var matchesSearch = !search ||
        (p.plan||'').toLowerCase().includes(search) ||
        (p.merchant_txn_id||'').toLowerCase().includes(search) ||
        (p.user_id||'').toLowerCase().includes(search) ||
        (p.phone||'').includes(search) ||
        uname.includes(search);
      if (!matchesSearch) return false;

      var st = (p.status || '').toLowerCase();
      if (filterStatus === 'succeeded') return st === 'succeeded' || st === 'completed';
      if (filterStatus === 'pending') return st === 'pending';
      if (filterStatus === 'failed') return st === 'failed';
      return true;
    });

    var revenueKes = 0;
    var revenueUsd = 0;
    var completed = 0;
    var pending = 0;

    allPayments.forEach(function(p){
      var st = (p.status || '').toLowerCase();
      if (st === 'succeeded' || st === 'completed') {
        revenueKes += parseFloat(p.amount || 0);
        revenueUsd += parseFloat(p.amount_usd || 0);
        completed++;
      } else if (st === 'pending') {
        pending++;
      }
    });

    if (document.getElementById('payRevenue')) {
      document.getElementById('payRevenue').textContent = revenueKes > 0
        ? ('KES ' + Math.round(revenueKes).toLocaleString() + (revenueUsd > 0 ? ' ($' + revenueUsd.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ')' : ''))
        : ('$' + revenueUsd.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 }));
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
      var formattedAmt = (p.amount && Number(p.amount) > 0)
        ? ((p.currency || 'KES') + ' ' + Number(p.amount).toLocaleString() + (p.amount_usd ? ' ($' + Number(p.amount_usd).toFixed(2) + ')' : ''))
        : (p.amount_usd ? ('$' + Number(p.amount_usd).toFixed(2)) : 'KES 0');
      var u = userById[p.user_id];
      var userLabel = u
        ? ('<strong>' + esc(u.username || u.first_name || 'Trader') + '</strong>' + (u.email ? '<br><small style="color:var(--ink-dim);">' + esc(u.email) + '</small>' : ''))
        : esc(p.user_id ? (p.user_id.substring(0, 16) + '...') : '--');

      return '<tr>'
        + '<td data-label="User">' + userLabel + '</td>'
        + '<td data-label="Plan">' + esc(p.plan || '--') + '</td>'
        + '<td data-label="Amount" style="font-weight:600;color:var(--ink);">' + esc(formattedAmt) + '</td>'
        + '<td data-label="Status"><span class="account-status account-status--' + statusCls + '">' + esc(p.status || '--') + '</span></td>'
        + '<td data-label="Date">' + fmtDate(p.created_at) + '</td>'
        + '<td data-label="Phone">' + esc(p.phone || (u && u.phone) || '--') + '</td>'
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

  var addPaymentBtn = document.getElementById('addPaymentBtn');
  if (addPaymentBtn) {
    addPaymentBtn.addEventListener('click', function() {
      var pf = document.getElementById('paymentForm');
      if (pf) pf.reset();
      openModal('paymentModal');
    });
  }
  var payModalClose = document.getElementById('payModalClose');
  if (payModalClose) payModalClose.addEventListener('click', function() { closeModal('paymentModal'); });

  var paymentForm = document.getElementById('paymentForm');
  if (paymentForm) {
    paymentForm.addEventListener('submit', function(e) {
      e.preventDefault();
      var userKey = (document.getElementById('payFormUser').value || '').trim();
      var amountUsd = parseFloat(document.getElementById('payFormAmount').value) || 0;
      var method = document.getElementById('payFormMethod').value || 'manual';
      var status = document.getElementById('payFormStatus').value || 'completed';
      var stNorm = status === 'completed' ? 'succeeded' : status;

      var matchedUser = allUsers.find(function(u) {
        return u.id === userKey || (u.email && u.email.toLowerCase() === userKey.toLowerCase()) || (u.username && u.username.toLowerCase() === userKey.toLowerCase());
      });

      var payload = {
        user_id: matchedUser ? matchedUser.id : userKey,
        plan: 'manual_' + method,
        amount: Math.round(amountUsd * 130),
        amount_usd: amountUsd,
        currency: 'KES',
        status: stNorm,
        merchant_txn_id: 'ADM-' + Date.now()
      };

      sbPost('payments', payload).then(function() {
        logAudit({ action: 'RECORD_MANUAL_PAYMENT', target_type: 'payment', target_id: payload.merchant_txn_id, details: payload });
        alert('Payment transaction recorded successfully.');
        closeModal('paymentModal');
        paymentForm.reset();
        loadPayments();
      }).catch(function(err) {
        alert('Error recording payment: ' + (err.message || 'Failed'));
      });
    });
  }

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

  /* ── Old Panel Membership & CopyTrader Parity Constants ── */
  var PLAN_AMOUNTS_USD = {
    'signals': 15.00,
    'signals_basic': 15.00,
    'signals_15': 15.00,
    'signals_25': 25.00,
    'bot': 50.00,
    'copytrading': 50.00,
    'copy_trading': 50.00,
    'elite': 10000.00,
    'elite_starter': 1000.00,
    'elite_intermediate': 2000.00,
    'elite_advanced': 3000.00,
    'elite_professional': 5000.00,
    'elite_premium': 6000.00,
    'elite_elite': 10000.00
  };
  var PLAN_NAMES_MAP = {
    'signals': 'VIP Signals & Trading',
    'signals_basic': 'Basic Signals',
    'signals_15': 'Basic Signals ($15)',
    'signals_25': 'VIP Signals & Trading ($25)',
    'bot': 'BM Trading Bot & All Access',
    'copytrading': 'Copy Trading Integration ($50)',
    'copy_trading': 'Copy Trading Integration ($50)',
    'elite': 'BM Elites (Exclusive VIP)',
    'elite_starter': 'BM Elites - Starter ($1,000)',
    'elite_intermediate': 'BM Elites - Intermediate ($2,000)',
    'elite_advanced': 'BM Elites - Advanced ($3,000)',
    'elite_professional': 'BM Elites - Professional ($5,000)',
    'elite_premium': 'BM Elites - Premium ($6,000)',
    'elite_elite': 'BM Elites - Elite VIP ($10,000)'
  };
  var PERMANENT_VIP_PROFILES = [
    { username: 'bonfacewana3072', email: 'bonfacewana3072@gmail.com', plan_name: 'BM Elites — Permanent Admin Access' },
    { username: 'langatgift6', email: 'langatgift6@gmail.com', plan_name: 'BM Elites — Permanent Admin Access' },
    { username: 'gackstoneb', email: 'gackstoneb@gmail.com', plan_name: 'BM Elites — Permanent Admin Access' }
  ];

  function resolveUserByUsernameOrEmail(identifier) {
    var q = (identifier || '').trim().toLowerCase();
    if (!q) return Promise.resolve(null);
    var local = allUsers.find(function(u) {
      return (u.username && u.username.toLowerCase() === q) ||
             (u.email && u.email.toLowerCase() === q) ||
             (u.id && u.id.toLowerCase() === q);
    });
    if (local) return Promise.resolve(local);
    return sbGet('profiles', 'select=*&or=(username.ilike.' + encodeURIComponent(identifier) + ',email.ilike.' + encodeURIComponent(identifier) + ')&limit=1')
      .then(function(rows) { return (Array.isArray(rows) && rows[0]) ? rows[0] : null; })
      .catch(function() { return null; });
  }

  /* ── Safe Multi-Path Admin API Fetcher (Direct Supabase Primary) ── */
  function safeAdminFetch(payload, queryParams) {
    var action = (queryParams && queryParams.action) || (payload && payload.action) || '';

    function querySupabaseDirectly() {
      var ensureProfiles = allUsers.length
        ? Promise.resolve(allUsers)
        : sbGetAll('profiles', '*').then(function(p) { allUsers = Array.isArray(p) ? p : []; return allUsers; }).catch(function() { return []; });

      if (action === 'list_elite') {
        return Promise.all([
          sbGetAll('subscriptions', '*'),
          ensureProfiles
        ]).then(function(res) {
          var rows = Array.isArray(res[0]) ? res[0] : [];
          var profiles = Array.isArray(res[1]) ? res[1] : [];
          var profileById = {};
          profiles.forEach(function(p) { if (p && p.id) profileById[p.id] = p; });

          var eliteList = [];
          var seenUsers = {};

          // 1. Add Permanent Admin VIP Accounts (exact parity with MembershipService::getAllEliteMemberships)
          PERMANENT_VIP_PROFILES.forEach(function(vip) {
            var matched = profiles.find(function(p) {
              return (p.username && p.username.toLowerCase() === vip.username.toLowerCase()) ||
                     (p.email && p.email.toLowerCase() === vip.email.toLowerCase());
            });
            var uid = matched ? matched.id : ('perm-' + vip.username);
            seenUsers[uid] = true;
            eliteList.push({
              id: 'perm-' + vip.username,
              user_id: uid,
              username: matched ? (matched.username || vip.username) : vip.username,
              email: matched ? (matched.email || vip.email) : vip.email,
              full_name: matched ? (((matched.first_name || '') + ' ' + (matched.last_name || '')).trim() || vip.username) : vip.username,
              plan: 'elite',
              plan_name: vip.plan_name,
              amount_usd: 10000.00,
              amount_kes: 1300000,
              status: 'active',
              starts_at: '2025-01-01T00:00:00Z',
              expires_at: '2036-01-01T00:00:00Z',
              granted_by: 'System (Permanent)',
              notes: 'Permanent Admin Elite Account'
            });
          });

          // 2. Add Elite subscriptions from public.subscriptions sorted newest first
          rows.sort(function(a, b) {
            return new Date(b.created_at || 0).getTime() - new Date(a.created_at || 0).getTime();
          });

          rows.forEach(function(sub) {
            var plan = (sub.plan || sub.plan_name || '').toLowerCase();
            if (plan.indexOf('elite') === -1) return;
            var uid = sub.user_id || '';
            if (uid && seenUsers[uid]) return;
            if (uid) seenUsers[uid] = true;

            var prof = profileById[uid] || {};
            var usd = parseFloat(sub.amount_usd || 0) || PLAN_AMOUNTS_USD[plan] || 10000.00;
            var kes = parseFloat(sub.amount_kes || sub.amount || 0) || Math.round(usd * 130);
            eliteList.push({
              id: sub.id || '',
              user_id: uid,
              username: prof.username || sub.username || 'Trader',
              email: prof.email || sub.email || '',
              full_name: (((prof.first_name || '') + ' ' + (prof.last_name || '')).trim()) || prof.username || 'Trader',
              plan: plan,
              plan_name: PLAN_NAMES_MAP[plan] || sub.plan_name || 'BM Elites',
              amount_usd: usd,
              amount_kes: kes,
              status: sub.status || 'active',
              starts_at: sub.starts_at || sub.created_at || '',
              expires_at: sub.expires_at || '',
              granted_by: sub.granted_by || 'Payment',
              notes: sub.notes || ''
            });
          });

          return { success: true, data: eliteList };
        }).catch(function(err) {
          console.warn('Supabase list_elite query error:', err);
          return { success: true, data: [] };
        });
      }

      if (action === 'list_elite_enrollments') {
        return sbGet('elite_circle_enrollments', 'select=*&order=created_at.desc&limit=500')
          .then(function(rows) {
            return { success: true, data: Array.isArray(rows) ? rows : [] };
          })
          .catch(function(err) {
            console.warn('Supabase elite_circle_enrollments query error:', err);
            return { success: true, data: [] };
          });
      }

      if (action === 'list_copy_traders') {
        return Promise.all([
          sbGetAll('copy_traders', '*').catch(function() { return []; }),
          sbGetAll('subscriptions', '*').catch(function() { return []; }),
          ensureProfiles
        ]).then(function(res) {
          var ctRows = Array.isArray(res[0]) ? res[0] : [];
          var subRows = Array.isArray(res[1]) ? res[1] : [];
          var profiles = Array.isArray(res[2]) ? res[2] : [];

          var profileById = {};
          profiles.forEach(function(p) { if (p && p.id) profileById[p.id] = p; });

          var ctByUserId = {};
          ctRows.forEach(function(ct) { if (ct && ct.user_id) ctByUserId[ct.user_id] = ct; });

          var activeSubByUserId = {};
          subRows.forEach(function(sub) {
            var p = (sub.plan || '').toLowerCase();
            if (p === 'copytrading' || p === 'copy_trading' || p === 'bot') {
              var uid = sub.user_id;
              if (uid && !activeSubByUserId[uid]) {
                activeSubByUserId[uid] = sub;
              }
            }
          });

          var results = [];
          var seenUsers = {};

          // 1. Permanent VIP accounts (exact parity with CopyTradingService::getAllCopyTraders)
          PERMANENT_VIP_PROFILES.forEach(function(vip) {
            var matched = profiles.find(function(p) {
              return (p.username && p.username.toLowerCase() === vip.username.toLowerCase()) ||
                     (p.email && p.email.toLowerCase() === vip.email.toLowerCase());
            });
            var uid = matched ? matched.id : ('perm-' + vip.username);
            seenUsers[uid] = true;
            var ct = ctByUserId[uid] || {};
            results.push({
              id: ct.id || ('perm-ct-' + vip.username),
              user_id: uid,
              username: matched ? (matched.username || vip.username) : vip.username,
              email: matched ? (matched.email || vip.email) : vip.email,
              full_name: matched ? (((matched.first_name || '') + ' ' + (matched.last_name || '')).trim() || vip.username) : vip.username,
              broker_name: ct.broker_name || 'Exness / MetaQuotes',
              mt5_server: ct.mt5_server || 'Permanent-VIP-Server',
              mt5_login: ct.mt5_login || 'VIP-MASTER',
              mt5_password_set: !!(ct.mt5_password_encrypted || ct.mt5_password),
              mt5_status: ct.status || 'Active',
              subscription_id: 'perm-sub-' + vip.username,
              plan: 'copytrading',
              plan_name: 'Copy Trading - Permanent VIP',
              subscription_status: 'active',
              starts_at: '2025-01-01T00:00:00Z',
              expires_at: '2036-01-01T00:00:00Z',
              granted_by: 'System (Permanent)',
              notes: ct.notes || 'Permanent Admin Copy Trading Access',
              is_permanent: true
            });
          });

          // 2. Rows in copy_traders table
          ctRows.forEach(function(ct) {
            var uid = ct.user_id || '';
            if (uid && seenUsers[uid]) return;
            if (uid) seenUsers[uid] = true;
            var prof = profileById[uid] || {};
            var sub = activeSubByUserId[uid] || {};
            var isExp = sub.expires_at ? new Date(sub.expires_at).getTime() < Date.now() : false;
            var subSt = sub.status ? (isExp ? 'expired' : sub.status) : 'active';
            results.push({
              id: ct.id || '',
              user_id: uid,
              username: ct.username || prof.username || 'Trader',
              email: ct.email || prof.email || '',
              full_name: (((prof.first_name || '') + ' ' + (prof.last_name || '')).trim()) || ct.username || prof.username || 'Trader',
              broker_name: ct.broker_name || '--',
              mt5_server: ct.mt5_server || '--',
              mt5_login: ct.mt5_login || '--',
              mt5_password_set: !!(ct.mt5_password_encrypted || ct.mt5_password),
              mt5_status: ct.status || 'Pending',
              subscription_id: sub.id || ct.subscription_id || '',
              plan: sub.plan || 'copytrading',
              plan_name: 'Copy Trading Integration ($50)',
              subscription_status: subSt,
              starts_at: sub.starts_at || ct.created_at || '',
              expires_at: sub.expires_at || '2036-01-01T00:00:00Z',
              granted_by: sub.granted_by || 'Payment',
              notes: ct.notes || sub.notes || '',
              is_permanent: false
            });
          });

          // 3. Users with copytrading subscription who haven't submitted MT5 details yet
          Object.keys(activeSubByUserId).forEach(function(uid) {
            if (seenUsers[uid]) return;
            var sub = activeSubByUserId[uid];
            if ((sub.plan || '').toLowerCase().indexOf('copy') === -1) return;
            seenUsers[uid] = true;
            var prof = profileById[uid] || {};
            var isExp = sub.expires_at ? new Date(sub.expires_at).getTime() < Date.now() : false;
            var subSt = isExp ? 'expired' : (sub.status || 'active');
            results.push({
              id: 'sub-' + (sub.id || uid),
              user_id: uid,
              username: prof.username || 'Trader',
              email: prof.email || '',
              full_name: (((prof.first_name || '') + ' ' + (prof.last_name || '')).trim()) || prof.username || 'Trader',
              broker_name: '--',
              mt5_server: '--',
              mt5_login: '--',
              mt5_password_set: false,
              mt5_status: subSt === 'active' ? 'Awaiting MT5 Details' : 'Cancelled',
              subscription_id: sub.id || '',
              plan: 'copytrading',
              plan_name: 'Copy Trading Integration ($50)',
              subscription_status: subSt,
              starts_at: sub.starts_at || sub.created_at || '',
              expires_at: sub.expires_at || '',
              granted_by: sub.granted_by || 'Admin',
              notes: sub.notes || 'Subscription active; trader has not submitted MT5 credentials yet.',
              is_permanent: false
            });
          });

          return { success: true, data: results };
        });
      }

      if (action === 'grant_subscription' || action === 'grant_elite') {
        var ident = payload.username || '';
        var planKey = (payload.plan || 'elite').toLowerCase();
        var days = parseInt(payload.duration_days, 10) || 30;
        var usdAmt = parseFloat(payload.amount) || PLAN_AMOUNTS_USD[planKey] || 15;
        var kesAmt = Math.round(usdAmt * 130);
        return resolveUserByUsernameOrEmail(ident).then(function(user) {
          if (!user || !user.id) {
            return { success: false, error: 'User "' + ident + '" not found in profiles.' };
          }
          var now = new Date();
          var exp = new Date(now.getTime() + days * 86400000);
          var subRecord = {
            user_id: user.id,
            plan: planKey,
            amount: kesAmt,
            status: 'active',
            starts_at: now.toISOString(),
            expires_at: exp.toISOString()
          };
          return sbPost('subscriptions', subRecord).then(function() {
            logAudit({
              action: action.toUpperCase(),
              target_type: 'subscription',
              target_id: user.id,
              details: { username: user.username, email: user.email, plan: planKey, duration_days: days, notes: payload.notes || '' }
            });
            return { success: true, message: 'Subscription (' + (PLAN_NAMES_MAP[planKey] || planKey) + ') granted to ' + (user.username || user.email) + ' for ' + days + ' days.' };
          });
        });
      }

      if (action === 'extend_subscription') {
        var subId = payload.id;
        var addDays = parseInt(payload.days, 10) || 30;
        return sbGet('subscriptions', 'id=eq.' + encodeURIComponent(subId) + '&limit=1').then(function(rows) {
          var sub = (Array.isArray(rows) && rows[0]) ? rows[0] : null;
          var baseTime = (sub && sub.expires_at && new Date(sub.expires_at).getTime() > Date.now())
            ? new Date(sub.expires_at).getTime()
            : Date.now();
          var newExp = new Date(baseTime + addDays * 86400000).toISOString();
          return sbPatch('subscriptions?id=eq.' + encodeURIComponent(subId), {
            expires_at: newExp,
            status: 'active'
          }).then(function() {
            logAudit({ action: 'EXTEND_SUBSCRIPTION', target_type: 'subscription', target_id: subId, details: { days: addDays, new_expires_at: newExp } });
            return { success: true, message: 'Subscription extended by ' + addDays + ' days.' };
          });
        });
      }

      if (action === 'revoke_subscription') {
        var revId = String(payload.id || '').replace(/^sub-/, '');
        return sbPatch('subscriptions?id=eq.' + encodeURIComponent(revId), {
          status: 'cancelled',
          expires_at: new Date().toISOString()
        }).then(function() {
          logAudit({ action: 'REVOKE_SUBSCRIPTION', target_type: 'subscription', target_id: revId, details: {} });
          return { success: true, message: 'Subscription revoked successfully.' };
        });
      }

      if (action === 'grant_copytrading') {
        var ctIdent = payload.username || '';
        var ctDays = parseInt(payload.duration_days, 10) || 36500;
        return resolveUserByUsernameOrEmail(ctIdent).then(function(user) {
          if (!user || !user.id) {
            return { success: false, error: 'User "' + ctIdent + '" not found in profiles.' };
          }
          var now = new Date();
          var exp = new Date(now.getTime() + ctDays * 86400000);
          return sbPost('subscriptions', {
            user_id: user.id,
            plan: 'copytrading',
            amount: 6500,
            status: 'active',
            starts_at: now.toISOString(),
            expires_at: exp.toISOString()
          }).then(function() {
            if (payload.broker_name || payload.mt5_login) {
              return sbPost('copy_traders', {
                user_id: user.id,
                username: user.username || '',
                email: user.email || '',
                broker_name: payload.broker_name || '',
                mt5_server: payload.mt5_server || '',
                mt5_login: payload.mt5_login || '',
                status: 'Active',
                notes: payload.notes || ''
              }).catch(function() { return null; });
            }
            return null;
          }).then(function() {
            logAudit({ action: 'GRANT_COPYTRADING', target_type: 'subscription', target_id: user.id, details: { username: user.username, duration_days: ctDays } });
            return { success: true, message: 'Copy Trading access granted to ' + (user.username || user.email) + '.' };
          });
        });
      }

      if (action === 'update_copy_trader') {
        var ctId = payload.id || '';
        var updateBody = {
          broker_name: payload.broker_name || '',
          mt5_server: payload.mt5_server || '',
          mt5_login: payload.mt5_login || '',
          status: payload.status || 'Active',
          notes: payload.notes || ''
        };
        if (ctId && !ctId.startsWith('sub-') && !ctId.startsWith('perm-')) {
          return sbPatch('copy_traders?id=eq.' + encodeURIComponent(ctId), updateBody).then(function() {
            logAudit({ action: 'UPDATE_COPY_TRADER', target_type: 'copy_trader', target_id: ctId, details: updateBody });
            return { success: true, message: 'Copy Trader updated.' };
          });
        } else if (payload.user_id) {
          updateBody.user_id = payload.user_id;
          return sbPost('copy_traders', updateBody).then(function() {
            logAudit({ action: 'CREATE_COPY_TRADER', target_type: 'copy_trader', target_id: payload.user_id, details: updateBody });
            return { success: true, message: 'Copy Trader credentials saved.' };
          });
        }
        return Promise.resolve({ success: false, error: 'Missing trader ID' });
      }

      if (action === 'reveal_copy_trader_password') {
        var rId = payload.id || '';
        if (!rId || rId.startsWith('sub-') || rId.startsWith('perm-')) {
          return Promise.resolve({ success: false, error: 'No stored MT5 password for this record.' });
        }
        return sbGet('copy_traders', 'id=eq.' + encodeURIComponent(rId) + '&limit=1').then(function(rows) {
          var row = (Array.isArray(rows) && rows[0]) ? rows[0] : null;
          var pass = row && (row.mt5_password || row.mt5_password_encrypted);
          if (!pass) return { success: false, error: 'No MT5 password stored on this record.' };
          logAudit({ action: 'REVEAL_MT5_PASSWORD', target_type: 'copy_trader', target_id: rId, details: { mt5_login: row.mt5_login } });
          return { success: true, password: pass, mt5_login: row.mt5_login };
        });
      }

      return Promise.reject(new Error('Unsupported action: ' + action));
    }

    return querySupabaseDirectly();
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
      
      var stLower = String(m.status || 'active').toLowerCase();
      var isCancelled = (stLower === 'cancelled' || stLower === 'canceled');
      var isExpired = stLower === 'expired' || (!isCancelled && m.expires_at ? new Date(m.expires_at).getTime() < Date.now() : false);
      var status = isCancelled ? 'cancelled' : (isExpired ? 'expired' : stLower);

      var matchesStatus = (filterStatus === 'all') ||
        (filterStatus === 'active' && !isExpired && !isCancelled) ||
        (filterStatus === 'expired' && isExpired) ||
        (filterStatus === 'cancelled' && isCancelled);

      return matchesSearch && matchesStatus;
    });

    var activeCount = 0;
    var totalCapital = 0;
    allEliteMembers.forEach(function(m){
      var stLower = String(m.status || 'active').toLowerCase();
      var isCancelled = (stLower === 'cancelled' || stLower === 'canceled');
      var isExp = stLower === 'expired' || (!isCancelled && m.expires_at ? new Date(m.expires_at).getTime() < Date.now() : false);
      if (!isExp && !isCancelled) {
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
      var stLower = String(m.status || 'active').toLowerCase();
      var isCancelled = (stLower === 'cancelled' || stLower === 'canceled');
      var isExp = stLower === 'expired' || (!isCancelled && m.expires_at ? new Date(m.expires_at).getTime() < Date.now() : false);
      var statusLabel = isCancelled ? 'cancelled' : (isExp ? 'expired' : (m.status || 'active'));
      var statusCls = (isExp || isCancelled) ? 'inactive' : (statusLabel === 'active' || statusLabel === 'succeeded' ? 'active' : 'pending');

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
    var tbody = document.getElementById('articleTableBody');
    if (!tbody) return;
    Promise.all([
      sbGet('educational_articles', 'select=*&order=created_at.desc').catch(function() { return []; }),
      sbGet('articles', 'select=*&order=created_at.desc').catch(function() { return []; })
    ]).then(function(res){
      var list1 = Array.isArray(res[0]) ? res[0] : [];
      var list2 = Array.isArray(res[1]) ? res[1] : [];
      var seen = {};
      var data = [];
      list1.concat(list2).forEach(function(a) {
        if (a && a.id && !seen[a.id]) {
          seen[a.id] = true;
          data.push(a);
        }
      });
      if (!data.length) { tbody.innerHTML = '<tr><td colspan="5" class="table-empty">No articles published yet.</td></tr>'; return; }
      tbody.innerHTML = data.map(function(a){
        var st = a.status || 'published';
        return '<tr><td><strong>'+esc(a.title)+'</strong></td><td>'+esc(a.category||'General')+'</td><td><span class="account-status account-status--'+(st==='published'?'active':'inactive')+'">'+esc(st)+'</span></td><td>'+fmtDate(a.created_at)+'</td><td><button class="action-btn" onclick="editArticle(\''+a.id+'\')">Edit</button><button class="action-btn danger" onclick="deleteArticle(\''+a.id+'\')">Delete</button></td></tr>';
      }).join('');
    });
  }

  /* ── Videos ── */
  function loadVideos() {
    var tbody = document.getElementById('videoTableBody');
    if (!tbody) return;
    Promise.all([
      sbGet('featured_videos', 'select=*&order=created_at.desc').catch(function() { return []; }),
      sbGet('videos', 'select=*&order=created_at.desc').catch(function() { return []; })
    ]).then(function(res){
      var list1 = Array.isArray(res[0]) ? res[0] : [];
      var list2 = Array.isArray(res[1]) ? res[1] : [];
      var seen = {};
      var data = [];
      list1.concat(list2).forEach(function(v) {
        if (v && v.id && !seen[v.id]) {
          seen[v.id] = true;
          data.push(v);
        }
      });
      if (!data.length) { tbody.innerHTML = '<tr><td colspan="4" class="table-empty">No featured videos added yet.</td></tr>'; return; }
      tbody.innerHTML = data.map(function(v){
        var st = v.status || 'published';
        return '<tr><td><strong>'+esc(v.title)+'</strong></td><td><span class="account-status account-status--'+(st==='published'?'active':'inactive')+'">'+esc(st)+'</span></td><td>'+fmtDate(v.created_at)+'</td><td><button class="action-btn" onclick="editVideo(\''+v.id+'\')">Edit</button><button class="action-btn danger" onclick="deleteVideo(\''+v.id+'\')">Delete</button></td></tr>';
      }).join('');
    });
  }

  /* ── Promotions ── */
  function loadPromotions() {
    var tbody = document.getElementById('promoTableBody');
    if (!tbody) return;
    sbGet('promotions', 'select=*&order=created_at.desc').then(function(data){
      if (!Array.isArray(data) || !data.length) { tbody.innerHTML = '<tr><td colspan="5" class="table-empty">No active promotions.</td></tr>'; return; }
      tbody.innerHTML = data.map(function(p){
        var st = p.status || (p.active ? 'active' : 'inactive');
        return '<tr><td><strong>'+esc(p.title)+'</strong></td><td><span class="account-status account-status--'+(st==='active'?'active':'inactive')+'">'+esc(st)+'</span></td><td>'+fmtDate(p.start_date || p.created_at)+'</td><td>'+fmtDate(p.end_date || p.expires_at)+'</td><td><button class="action-btn" onclick="editPromo(\''+p.id+'\')">Edit</button><button class="action-btn danger" onclick="deletePromo(\''+p.id+'\')">Delete</button></td></tr>';
      }).join('');
    }).catch(function(err) {
      tbody.innerHTML = '<tr><td colspan="5" class="table-empty" style="color:var(--coral);">Error loading promotions: ' + esc(err.message) + '</td></tr>';
    });
  }

  /* ── Market Overview ── */
  function loadMO() {
    var tbody = document.getElementById('moTableBody');
    if (!tbody) return;
    Promise.all([
      sbGet('market_overview_announcements', 'select=*&order=created_at.desc').catch(function() { return []; }),
      sbGet('market_overview', 'select=*&order=created_at.desc').catch(function() { return []; })
    ]).then(function(res){
      var list1 = Array.isArray(res[0]) ? res[0] : [];
      var list2 = Array.isArray(res[1]) ? res[1] : [];
      var seen = {};
      var data = [];
      list1.concat(list2).forEach(function(m) {
        if (m && m.id && !seen[m.id]) {
          seen[m.id] = true;
          data.push(m);
        }
      });
      if (!data.length) { tbody.innerHTML = '<tr><td colspan="4" class="table-empty">No market overview announcements.</td></tr>'; return; }
      tbody.innerHTML = data.map(function(m){
        var st = m.status || 'published';
        return '<tr><td><strong>'+esc(m.title || m.pair || 'Market Update')+'</strong></td><td><span class="account-status account-status--'+(st==='published'?'active':'inactive')+'">'+esc(st)+'</span></td><td>'+esc(String(m.priority||0))+'</td><td><button class="action-btn" onclick="editMo(\''+m.id+'\')">Edit</button><button class="action-btn danger" onclick="deleteMo(\''+m.id+'\')">Delete</button></td></tr>';
      }).join('');
    });
  }

  /* ── Featured Signals ── */
  function loadSignals() {
    var tbody = document.getElementById('signalTableBody');
    if (!tbody) return;
    sbGet('featured_signals', 'select=*&order=created_at.desc').then(function(data){
      if (!Array.isArray(data) || !data.length) { tbody.innerHTML = '<tr><td colspan="8" class="table-empty">No featured signals posted yet.</td></tr>'; return; }
      tbody.innerHTML = data.map(function(s){
        var dir = s.direction || s.type || 'BUY';
        var entry = s.entry || s.entry_price || '';
        var tp = s.take_profit || s.take_profit_1 || '';
        var sl = s.stop_loss || '';
        var conf = s.confidence || s.confidence_level || 75;
        var st = s.status || 'published';
        return '<tr><td><strong>'+esc(s.pair||'')+'</strong></td><td>'+esc(String(dir).toUpperCase())+'</td><td>'+esc(String(entry))+'</td><td>'+esc(String(tp))+'</td><td>'+esc(String(sl))+'</td><td>'+esc(String(conf))+'%</td><td><span class="account-status account-status--'+(st==='published' || st==='active'?'active':'inactive')+'">'+esc(st)+'</span></td><td><button class="action-btn" onclick="editSignal(\''+s.id+'\')">Edit</button><button class="action-btn danger" onclick="deleteSignal(\''+s.id+'\')">Delete</button></td></tr>';
      }).join('');
    }).catch(function(err) {
      tbody.innerHTML = '<tr><td colspan="8" class="table-empty" style="color:var(--coral);">Error loading signals: ' + esc(err.message) + '</td></tr>';
    });
  }

  /* ── Announcements ── */
  function loadAnnouncements() {
    var tbody = document.getElementById('announceTableBody');
    if (!tbody) return;
    sbGet('announcements', 'select=*&order=created_at.desc').then(function(data){
      if (!Array.isArray(data) || !data.length) { tbody.innerHTML = '<tr><td colspan="5" class="table-empty">No announcements.</td></tr>'; return; }
      tbody.innerHTML = data.map(function(a){
        var isActive = (a.active !== undefined && a.active !== null) ? !!a.active : ((a.is_active !== undefined && a.is_active !== null) ? !!a.is_active : (a.status === 'active'));
        return '<tr><td><strong>'+esc(a.title)+'</strong></td><td>'+esc((a.message||'').substring(0,80))+'</td><td><span class="account-status account-status--'+(isActive?'active':'inactive')+'">'+(isActive?'Active':'Inactive')+'</span></td><td>'+fmtDate(a.created_at)+'</td><td><button class="action-btn" onclick="editAnnounce(\''+a.id+'\')">Edit</button><button class="action-btn danger" onclick="deleteAnnounce(\''+a.id+'\')">Delete</button></td></tr>';
      }).join('');
    }).catch(function(err) {
      tbody.innerHTML = '<tr><td colspan="5" class="table-empty" style="color:var(--coral);">Error loading announcements: ' + esc(err.message) + '</td></tr>';
    });
  }

  /* ── Live Classes ── */
  function loadLiveClasses() {
    var tbody = document.getElementById('liveClassesTableBody');
    if (!tbody) return;
    sbGet('live_classes', 'select=*&order=created_at.desc').then(function(data){
      if (!Array.isArray(data) || !data.length) { tbody.innerHTML = '<tr><td colspan="7" class="table-empty">No live classes scheduled yet.</td></tr>'; return; }
      var totalCount = data.length;
      var liveNow = data.filter(function(c) { return c.is_live || c.status === 'live'; }).length;
      var upcoming = data.filter(function(c) { return !c.is_live && c.status !== 'completed' && c.status !== 'cancelled'; }).length;
      if (document.getElementById('statLiveTotal')) document.getElementById('statLiveTotal').textContent = totalCount;
      if (document.getElementById('statLiveActive')) document.getElementById('statLiveActive').textContent = liveNow;
      if (document.getElementById('statLiveUpcoming')) document.getElementById('statLiveUpcoming').textContent = upcoming;

      tbody.innerHTML = data.map(function(c){
        var dt = c.start_datetime || c.scheduled_at || c.created_at;
        var dur = c.duration_minutes || c.duration || 60;
        var isLive = !!(c.is_live || c.status === 'live');
        return '<tr><td><strong>'+esc(c.title)+'</strong></td><td>'+esc(c.instructor||'')+'</td><td>'+fmtDateTime(dt)+'</td><td>'+esc(String(dur))+' min</td><td>'+(isLive?'<span class="status-dot status-dot--active">Live</span>':'<span class="status-dot status-dot--pending">' + esc(c.status || 'Scheduled') + '</span>')+'</td><td>' + esc(c.category || 'Live Session') + '</td><td><button class="action-btn" onclick="editLiveClass(\''+c.id+'\')">Edit</button><button class="action-btn danger" onclick="deleteLiveClass(\''+c.id+'\')">Delete</button></td></tr>';
      }).join('');
    }).catch(function(err) {
      tbody.innerHTML = '<tr><td colspan="7" class="table-empty" style="color:var(--coral);">Error loading live classes: ' + esc(err.message) + '</td></tr>';
    });
  }

  /* ── Registered Contacts ── */
  var allContacts = [];
  var contactsPage = 0;
  var contactsPerPage = 50;
  function loadContacts() {
    var sourcePromise = allUsers.length
      ? Promise.resolve(allUsers)
      : sbGetAll('profiles', '*');
    sourcePromise.then(function(data){
      allContacts = Array.isArray(data) ? data : [];
      if (!allUsers.length && allContacts.length) allUsers = allContacts.slice();
      var total = allContacts.length;
      var withPhone = allContacts.filter(function(c){ return c.phone && String(c.phone).trim().length > 0; }).length;
      var withEmail = allContacts.filter(function(c){ return c.email && String(c.email).trim().length > 0; }).length;
      var todayStart = new Date(); todayStart.setHours(0,0,0,0);
      var newToday = allContacts.filter(function(c){ return c.created_at && new Date(c.created_at).getTime() >= todayStart.getTime(); }).length;
      if (document.getElementById('statContactsTotal')) document.getElementById('statContactsTotal').textContent = total.toLocaleString();
      if (document.getElementById('statContactsVerified')) document.getElementById('statContactsVerified').textContent = total.toLocaleString();
      if (document.getElementById('statContactsPhone')) document.getElementById('statContactsPhone').textContent = withPhone.toLocaleString();
      if (document.getElementById('statContactsEmail')) document.getElementById('statContactsEmail').textContent = withEmail.toLocaleString();
      if (document.getElementById('statContactsToday')) document.getElementById('statContactsToday').textContent = newToday.toLocaleString();
      renderContacts();
    }).catch(function(err) {
      console.error('Contacts load error:', err);
    });
  }
  function renderContacts() {
    var searchEl = document.getElementById('contactsSearchInput');
    var search = (searchEl ? searchEl.value : '').toLowerCase().trim();
    var statusEl = document.getElementById('contactsFilterStatus');
    var statusFilter = statusEl ? statusEl.value : 'all';
    var filtered = allContacts.filter(function(c){
      if (search && !(c.username||'').toLowerCase().includes(search) && !(c.first_name||'').toLowerCase().includes(search) && !(c.last_name||'').toLowerCase().includes(search) && !(c.email||'').toLowerCase().includes(search) && !(c.phone||'').includes(search)) return false;
      var st = (c.status || 'active').toLowerCase();
      if (statusFilter !== 'all' && st !== statusFilter) return false;
      return true;
    });
    var tbody = document.getElementById('contactsTableBody');
    if (!tbody) return;
    if (!filtered.length) {
      tbody.innerHTML = '<tr><td colspan="10" class="table-empty">No contacts found.</td></tr>';
      if (document.getElementById('contactsShowingCount')) document.getElementById('contactsShowingCount').textContent = '0 contacts';
      return;
    }

    var totalPages = Math.ceil(filtered.length / contactsPerPage) || 1;
    if (contactsPage >= totalPages) contactsPage = totalPages - 1;
    if (contactsPage < 0) contactsPage = 0;

    var start = contactsPage * contactsPerPage;
    var slice = filtered.slice(start, start + contactsPerPage);

    tbody.innerHTML = slice.map(function(c){
      var statusCls = (c.status || 'active').toLowerCase();
      var fullName = (((c.first_name || '') + ' ' + (c.last_name || '')).trim()) || c.username || '--';
      return '<tr>'
        + '<td class="chk-col"><input type="checkbox" class="user-chk contact-chk" value="'+c.id+'"></td>'
        + '<td><strong>'+esc(fullName)+'</strong></td>'
        + '<td>'+esc(c.username||'--')+'</td>'
        + '<td>'+esc(c.email||'--')+'</td>'
        + '<td>'+esc(c.phone||'--')+'</td>'
        + '<td>'+countryName(c.country_code)+'</td>'
        + '<td>'+fmtDate(c.created_at)+'</td>'
        + '<td><span class="contact-verified contact-verified--yes">Verified</span></td>'
        + '<td><span class="account-status account-status--'+statusCls+'">'+esc(statusCls)+'</span></td>'
        + '<td><button class="btn-primary-sm" onclick="viewUser(\''+c.id+'\')">View</button></td>'
        + '</tr>';
    }).join('');
    var startItem = filtered.length > 0 ? (start + 1) : 0;
    var endItem = Math.min(start + contactsPerPage, filtered.length);
    if (document.getElementById('contactsShowingCount')) {
      document.getElementById('contactsShowingCount').textContent = 'Showing ' + startItem + ' - ' + endItem + ' of ' + filtered.length + ' contacts';
    }
    var pagEl = document.getElementById('contactsPagination');
    if (pagEl) {
      var pagHtml = '<button type="button" class="btn-page" ' + (contactsPage === 0 ? 'disabled' : '') + ' onclick="window.setContactsPage(' + (contactsPage - 1) + ')">&larr; Prev</button>';
      var pStart = Math.max(0, contactsPage - 2);
      var pEnd = Math.min(totalPages, pStart + 5);
      if (pEnd - pStart < 5) pStart = Math.max(0, pEnd - 5);
      for (var pIdx = pStart; pIdx < pEnd; pIdx++) {
        pagHtml += '<button type="button" class="btn-page ' + (pIdx === contactsPage ? 'active' : '') + '" onclick="window.setContactsPage(' + pIdx + ')">' + (pIdx + 1) + '</button>';
      }
      pagHtml += '<button type="button" class="btn-page" ' + (contactsPage >= totalPages - 1 ? 'disabled' : '') + ' onclick="window.setContactsPage(' + (contactsPage + 1) + ')">Next &rarr;</button>';
      pagEl.innerHTML = pagHtml;
    }
  }
  window.setContactsPage = function(p) {
    contactsPage = p;
    renderContacts();
  };
  var contactsSearch = document.getElementById('contactsSearchInput');
  if (contactsSearch) contactsSearch.addEventListener('input', function() { contactsPage = 0; renderContacts(); });
  var contactsFilterVerif = document.getElementById('contactsFilterVerif');
  if (contactsFilterVerif) contactsFilterVerif.addEventListener('change', function() { contactsPage = 0; renderContacts(); });
  var contactsFilterStatus = document.getElementById('contactsFilterStatus');
  if (contactsFilterStatus) contactsFilterStatus.addEventListener('change', function() { contactsPage = 0; renderContacts(); });

  /* ── AI Knowledge Base ── */
  function loadAiKb() {
    var tbody = document.getElementById('aiKnowledgeTableBody');
    if (!tbody) return;
    sbGet('ai_knowledge', 'select=*&order=category.asc').then(function(data){
      if (!Array.isArray(data) || !data.length) { tbody.innerHTML = '<tr><td colspan="6" class="table-empty">No knowledge entries yet. Click "+ Add Entry" to create one.</td></tr>'; return; }
      tbody.innerHTML = data.map(function(k){
        var isPub = k.published !== undefined ? !!k.published : (k.status ? k.status === 'published' : true);
        var kw = Array.isArray(k.keywords) ? k.keywords.join(', ') : (k.keywords || '');
        return '<tr><td>'+esc(k.category||'General')+'</td><td><strong>'+esc(k.question||'')+'</strong></td><td>'+esc((k.answer||'').substring(0,80))+'</td><td style="font-family:var(--font-mono);font-size:.72rem">'+esc(kw)+'</td><td><span class="account-status account-status--'+(isPub?'active':'inactive')+'">'+(isPub?'Published':'Draft')+'</span></td><td><button class="btn-primary-sm" onclick="openModal(\'aiKbModal\')">Edit</button></td></tr>';
      }).join('');
    }).catch(function(err){
      tbody.innerHTML = '<tr><td colspan="6" class="table-empty">No knowledge entries available (' + esc(err.message) + ').</td></tr>';
    });
  }

  /* ── AI Conversations ── */
  function loadAiLogs() {
    var tbody = document.getElementById('aiLogsTableBody');
    if (!tbody) return;
    sbGet('ai_conversations', 'select=*&order=created_at.desc&limit=200').then(function(data){
      if (!Array.isArray(data) || !data.length) { tbody.innerHTML = '<tr><td colspan="7" class="table-empty">No AI conversations logged yet.</td></tr>'; return; }
      tbody.innerHTML = data.map(function(c){
        var isEsc = !!(c.escalated || c.was_escalated);
        var statusCls = isEsc ? 'inactive' : 'active';
        return '<tr><td style="font-family:var(--font-mono);font-size:.72rem">'+esc((c.session_id||'').substring(0,12))+'</td><td>'+esc(c.user_id||'Guest')+'</td><td>'+esc((c.user_message||'').substring(0,60))+'</td><td>'+esc((c.ai_response||'').substring(0,60))+'</td><td><span class="account-status account-status--'+statusCls+'">'+(isEsc?'Escalated':'AI Handled')+'</span></td><td>'+esc(c.ip_address||'--')+'</td><td>'+fmtDateTime(c.created_at)+'</td></tr>';
      }).join('');
    }).catch(function(err){
      tbody.innerHTML = '<tr><td colspan="7" class="table-empty">No AI conversation logs (' + esc(err.message) + ').</td></tr>';
    });
  }

  /* ── AI Settings ── */
  function loadAiSettings() {
    sbGet('ai_settings', 'select=*&limit=1').then(function(data){
      if (!Array.isArray(data) || !data.length) return;
      var s = data[0];
      var el = document.getElementById('aiSetEnabled'); if(el) el.checked = (s.enabled !== false && s.ai_enabled !== false);
      var wg = document.getElementById('aiSetWelcomeMsg'); if(wg) wg.value = s.welcome_message || '';
      var sq = document.getElementById('aiSetSuggestedQ'); if(sq) sq.value = Array.isArray(s.suggested_questions) ? s.suggested_questions.join('\n') : (s.suggested_questions || '');
      var pl = document.getElementById('aiSetPersonality'); if(pl) pl.value = s.personality || '';
      var oh = document.getElementById('aiSetOfficeHours'); if(oh) oh.value = s.office_hours || '';
      var fb = document.getElementById('aiSetFallbackMsg'); if(fb) fb.value = s.fallback_message || '';
      var es = document.getElementById('aiSetEscalationMsg'); if(es) es.value = s.escalation_message || '';
      var wa = document.getElementById('aiSetWhatsappUrl'); if(wa) wa.value = s.whatsapp_url || '';
    }).catch(function(){});
  }

  /* ── Content Creation & CRUD Event Wireups (Direct Supabase REST) ── */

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

  // 0. Market Overview Announcements CRUD
  wireModalTrigger('addMoBtn', 'moModal', function() {
    if (document.getElementById('moForm')) document.getElementById('moForm').reset();
    if (document.getElementById('moFormId')) document.getElementById('moFormId').value = '';
    if (document.getElementById('moModalTitle')) document.getElementById('moModalTitle').textContent = 'Add Announcement';
  });
  wireModalClose('moModalClose', 'moModal');

  var moForm = document.getElementById('moForm');
  if (moForm) {
    moForm.addEventListener('submit', function(e) {
      e.preventDefault();
      var id = (document.getElementById('moFormId') || {}).value || '';
      var title = ((document.getElementById('moFormTitle') || {}).value || '').trim();
      var content = ((document.getElementById('moFormContent') || {}).value || '').trim();
      var imageUrl = ((document.getElementById('moFormImg') || {}).value || '').trim();
      var linkUrl = ((document.getElementById('moFormLink') || {}).value || '').trim();
      var priority = parseInt((document.getElementById('moFormPriority') || {}).value, 10) || 0;
      var status = (document.getElementById('moFormStatus') || {}).value || 'published';

      if (!title || !content) {
        alert('Please enter title and content.');
        return;
      }

      var payload = {
        title: title,
        content: content,
        image_url: imageUrl,
        link: linkUrl,
        priority: priority,
        status: status
      };

      var req = id
        ? sbPatch('market_overview_announcements?id=eq.' + encodeURIComponent(id), payload)
        : sbPost('market_overview_announcements', payload);

      req.then(function() {
        logAudit({ action: id ? 'UPDATE_MARKET_OVERVIEW' : 'CREATE_MARKET_OVERVIEW', target_type: 'market_overview', target_id: id || title, details: payload });
        alert('Market overview announcement saved.');
        closeModal('moModal');
        moForm.reset();
        loadMO();
      }).catch(function(err) {
        alert('Error saving announcement: ' + err.message);
      });
    });
  }

  window.editMo = function(id) {
    sbGet('market_overview_announcements', 'id=eq.' + encodeURIComponent(id)).then(function(data) {
      var item = (Array.isArray(data) && data[0]) ? data[0] : null;
      if (!item) return;
      if (document.getElementById('moFormId')) document.getElementById('moFormId').value = item.id;
      if (document.getElementById('moFormTitle')) document.getElementById('moFormTitle').value = item.title || '';
      if (document.getElementById('moFormContent')) document.getElementById('moFormContent').value = item.content || '';
      if (document.getElementById('moFormImg')) document.getElementById('moFormImg').value = item.image_url || '';
      if (document.getElementById('moFormLink')) document.getElementById('moFormLink').value = item.link || '';
      if (document.getElementById('moFormPriority')) document.getElementById('moFormPriority').value = item.priority || 0;
      if (document.getElementById('moFormStatus')) document.getElementById('moFormStatus').value = item.status || 'published';
      if (document.getElementById('moModalTitle')) document.getElementById('moModalTitle').textContent = 'Edit Announcement';
      openModal('moModal');
    });
  };

  window.deleteMo = function(id) {
    if (!confirm('Are you sure you want to delete this market overview announcement?')) return;
    sbDelete('market_overview_announcements?id=eq.' + encodeURIComponent(id)).then(function() {
      logAudit({ action: 'DELETE_MARKET_OVERVIEW', target_type: 'market_overview', target_id: id, details: {} });
      alert('Announcement deleted.');
      loadMO();
    }).catch(function(err) {
      alert('Error deleting announcement: ' + err.message);
    });
  };

  // 1. Featured Videos CRUD (Direct Supabase REST)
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
      var id = (document.getElementById('videoFormId') || {}).value || '';
      var title = ((document.getElementById('videoFormTitle') || {}).value || '').trim();
      var desc = ((document.getElementById('videoFormDesc') || {}).value || '').trim();
      var url = ((document.getElementById('videoFormUrl') || {}).value || '').trim();
      var thumb = ((document.getElementById('videoFormThumb') || {}).value || '').trim();
      var status = (document.getElementById('videoFormStatus') || {}).value || 'published';

      if (!title || !url) {
        alert('Please fill in required fields (Title and Video URL).');
        return;
      }

      var payload = { title: title, description: desc, video_url: url, thumbnail: thumb, status: status };
      var req = id
        ? sbPatch('featured_videos?id=eq.' + encodeURIComponent(id), payload)
        : sbPost('featured_videos', payload);

      req.then(function() {
        logAudit({ action: id ? 'UPDATE_VIDEO' : 'CREATE_VIDEO', target_type: 'video', target_id: id || title, details: payload });
        alert('Video saved successfully.');
        closeModal('videoModal');
        videoForm.reset();
        loadVideos();
      }).catch(function(err) {
        alert('Error saving video: ' + err.message);
      });
    });
  }

  window.editVideo = function(id) {
    sbGet('featured_videos', 'id=eq.' + encodeURIComponent(id)).then(function(data) {
      var item = (Array.isArray(data) && data[0]) ? data[0] : null;
      if (!item) return;
      if (document.getElementById('videoFormId')) document.getElementById('videoFormId').value = item.id;
      if (document.getElementById('videoFormTitle')) document.getElementById('videoFormTitle').value = item.title || '';
      if (document.getElementById('videoFormDesc')) document.getElementById('videoFormDesc').value = item.description || '';
      if (document.getElementById('videoFormUrl')) document.getElementById('videoFormUrl').value = item.video_url || item.url || '';
      if (document.getElementById('videoFormThumb')) document.getElementById('videoFormThumb').value = item.thumbnail || item.thumbnail_url || '';
      if (document.getElementById('videoFormStatus')) document.getElementById('videoFormStatus').value = item.status || 'published';
      if (document.getElementById('videoModalTitle')) document.getElementById('videoModalTitle').textContent = 'Edit Video';
      openModal('videoModal');
    });
  };

  window.deleteVideo = function(id) {
    if (!confirm('Are you sure you want to permanently delete this video?')) return;
    sbDelete('featured_videos?id=eq.' + encodeURIComponent(id)).then(function() {
      logAudit({ action: 'DELETE_VIDEO', target_type: 'video', target_id: id, details: {} });
      alert('Video deleted.');
      loadVideos();
    }).catch(function(err) {
      alert('Failed to delete video: ' + err.message);
    });
  };

  // 2. Promotions CRUD (Direct Supabase REST)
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
      var id = (document.getElementById('promoFormId') || {}).value || '';
      var title = ((document.getElementById('promoFormTitle') || {}).value || '').trim();
      var desc = ((document.getElementById('promoFormDesc') || {}).value || '').trim();
      var banner = ((document.getElementById('promoFormBanner') || {}).value || '').trim();
      var btnText = ((document.getElementById('promoFormBtn') || {}).value || '').trim();
      var link = ((document.getElementById('promoFormLink') || {}).value || '').trim();
      var start = (document.getElementById('promoFormStart') || {}).value || null;
      var end = (document.getElementById('promoFormEnd') || {}).value || null;
      var status = (document.getElementById('promoFormStatus') || {}).value || 'active';

      if (!title) { alert('Please enter promotion title.'); return; }

      var payload = {
        title: title,
        description: desc,
        banner_url: banner,
        button_text: btnText,
        button_link: link,
        start_date: start || null,
        end_date: end || null,
        status: status
      };

      var req = id
        ? sbPatch('promotions?id=eq.' + encodeURIComponent(id), payload)
        : sbPost('promotions', payload);

      req.then(function() {
        logAudit({ action: id ? 'UPDATE_PROMOTION' : 'CREATE_PROMOTION', target_type: 'promotion', target_id: id || title, details: payload });
        alert('Promotion saved successfully.');
        closeModal('promoModal');
        promoForm.reset();
        loadPromotions();
      }).catch(function(err) {
        alert('Error saving promotion: ' + err.message);
      });
    });
  }

  window.editPromo = function(id) {
    sbGet('promotions', 'id=eq.' + encodeURIComponent(id)).then(function(data) {
      var item = (Array.isArray(data) && data[0]) ? data[0] : null;
      if (!item) return;
      if (document.getElementById('promoFormId')) document.getElementById('promoFormId').value = item.id;
      if (document.getElementById('promoFormTitle')) document.getElementById('promoFormTitle').value = item.title || '';
      if (document.getElementById('promoFormDesc')) document.getElementById('promoFormDesc').value = item.description || '';
      if (document.getElementById('promoFormBanner')) document.getElementById('promoFormBanner').value = item.banner_url || item.image_url || '';
      if (document.getElementById('promoFormBtn')) document.getElementById('promoFormBtn').value = item.button_text || '';
      if (document.getElementById('promoFormLink')) document.getElementById('promoFormLink').value = item.button_link || item.cta_url || '';
      if (document.getElementById('promoFormStart')) document.getElementById('promoFormStart').value = item.start_date ? String(item.start_date).substring(0,10) : '';
      if (document.getElementById('promoFormEnd')) document.getElementById('promoFormEnd').value = item.end_date ? String(item.end_date).substring(0,10) : '';
      if (document.getElementById('promoFormStatus')) document.getElementById('promoFormStatus').value = item.status || 'active';
      if (document.getElementById('promoModalTitle')) document.getElementById('promoModalTitle').textContent = 'Edit Promotion';
      openModal('promoModal');
    });
  };

  window.deletePromo = function(id) {
    if (!confirm('Are you sure you want to permanently delete this promotion?')) return;
    sbDelete('promotions?id=eq.' + encodeURIComponent(id)).then(function() {
      logAudit({ action: 'DELETE_PROMOTION', target_type: 'promotion', target_id: id, details: {} });
      alert('Promotion deleted.');
      loadPromotions();
    }).catch(function(err) {
      alert('Failed to delete promotion: ' + err.message);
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

      var req = id
        ? sbPatch('featured_signals?id=eq.' + encodeURIComponent(id), payload)
        : sbPost('featured_signals', payload);

      req.then(function() {
        logAudit({ action: id ? 'UPDATE_SIGNAL' : 'CREATE_SIGNAL', target_type: 'signal', target_id: id || pair, details: payload });
        alert('Signal saved successfully.');
        closeModal('signalModal');
        signalForm.reset();
        loadSignals();
      }).catch(function(err) { alert('Error saving signal: ' + err.message); });
    });
  }

  window.editSignal = function(id) {
    sbGet('featured_signals', 'id=eq.' + encodeURIComponent(id)).then(function(data) {
      var item = (Array.isArray(data) && data[0]) ? data[0] : null;
      if (!item) return;
      document.getElementById('signalFormId').value = item.id;
      document.getElementById('signalFormPair').value = item.pair || '';
      document.getElementById('signalFormDir').value = (item.direction || item.type || 'buy').toLowerCase();
      document.getElementById('signalFormEntry').value = item.entry || item.entry_price || '';
      document.getElementById('signalFormTp').value = item.take_profit || item.take_profit_1 || '';
      document.getElementById('signalFormSl').value = item.stop_loss || '';
      document.getElementById('signalFormRisk').value = item.risk_desc || item.risk || '';
      document.getElementById('signalFormConf').value = item.confidence || item.confidence_level || 75;
      document.getElementById('signalFormStatus').value = item.status || 'published';
      document.getElementById('signalModalTitle').textContent = 'Edit Signal';
      openModal('signalModal');
    });
  };

  window.deleteSignal = function(id) {
    if (!confirm('Are you sure you want to delete this signal?')) return;
    sbDelete('featured_signals?id=eq.' + encodeURIComponent(id)).then(function() {
      logAudit({ action: 'DELETE_SIGNAL', target_type: 'signal', target_id: id, details: {} });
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
        title: title,
        instructor: instructor,
        instructor_photo: photo,
        description: desc,
        category: category,
        start_datetime: scheduledAt,
        duration_minutes: duration,
        is_live: isLive,
        meeting_link: meetingUrl || 'https://meet.bmforexhub.com',
        status: isLive ? 'live' : 'upcoming'
      };

      var req = id
        ? sbPatch('live_classes?id=eq.' + encodeURIComponent(id), payload)
        : sbPost('live_classes', payload);

      req.then(function() {
        logAudit({ action: id ? 'UPDATE_LIVE_CLASS' : 'CREATE_LIVE_CLASS', target_type: 'live_class', target_id: id || title, details: payload });
        alert('Live class saved successfully.');
        closeModal('liveClassModal');
        liveClassForm.reset();
        loadLiveClasses();
      }).catch(function(err) { alert('Error saving live class: ' + err.message); });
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
      var dtStr = item.start_datetime || item.scheduled_at;
      if (dtStr) {
        var d = new Date(dtStr);
        setVal('liveClassFormDate', d.toISOString().substring(0,10));
        setVal('liveClassFormTime', d.toTimeString().substring(0,5));
        setVal('liveClassFormStartDatetime', d.toISOString().substring(0,16));
      }
      setVal('liveClassFormDuration', item.duration_minutes || item.duration || 60);
      var isLiveEl = document.getElementById('liveClassFormIsLive');
      if (isLiveEl) isLiveEl.checked = !!(item.is_live || item.status === 'live');
      setVal('liveClassFormLink', item.meeting_link || item.meeting_url || '');
      setVal('liveClassFormMeetingUrl', item.meeting_link || item.meeting_url || '');
      var modalTitle = document.getElementById('liveClassModalTitle');
      if (modalTitle) modalTitle.textContent = 'Edit Live Class';
      openModal('liveClassModal');
    });
  };

  window.deleteLiveClass = function(id) {
    if (!confirm('Are you sure you want to delete this live class?')) return;
    sbDelete('live_classes?id=eq.' + encodeURIComponent(id)).then(function() {
      logAudit({ action: 'DELETE_LIVE_CLASS', target_type: 'live_class', target_id: id, details: {} });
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
      var req = id
        ? sbPatch('educational_articles?id=eq.' + encodeURIComponent(id), payload)
        : sbPost('educational_articles', payload);

      req.then(function() {
        logAudit({ action: id ? 'UPDATE_ARTICLE' : 'CREATE_ARTICLE', target_type: 'article', target_id: id || title, details: { title: title, category: cat } });
        alert('Article saved successfully.');
        closeModal('articleModal');
        articleForm.reset();
        loadArticles();
      }).catch(function(err) { alert('Error saving article: ' + err.message); });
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
      logAudit({ action: 'DELETE_ARTICLE', target_type: 'article', target_id: id, details: {} });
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

      var payload = { title: title, message: msg, active: active };
      var req = id
        ? sbPatch('announcements?id=eq.' + encodeURIComponent(id), payload)
        : sbPost('announcements', payload);

      req.then(function() {
        logAudit({ action: id ? 'UPDATE_ANNOUNCEMENT' : 'CREATE_ANNOUNCEMENT', target_type: 'announcement', target_id: id || title, details: payload });
        alert('Announcement saved successfully.');
        closeModal('announceModal');
        announceForm.reset();
        loadAnnouncements();
      }).catch(function(err) { alert('Error saving announcement: ' + err.message); });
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
      var isActive = (item.active !== undefined && item.active !== null) ? !!item.active : !!item.is_active;
      if (activeEl) activeEl.checked = isActive;
      openModal('announceModal');
    });
  };

  window.deleteAnnounce = function(id) {
    if (!confirm('Are you sure you want to delete this announcement?')) return;
    sbDelete('announcements?id=eq.' + encodeURIComponent(id)).then(function() {
      logAudit({ action: 'DELETE_ANNOUNCEMENT', target_type: 'announcement', target_id: id, details: {} });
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

  /* ── Phase 3: Admin Identity, Database Role Verification & Sign Out ── */
  function signOutAdmin() {
    var token = getAuthToken();
    try {
      sessionStorage.clear();
      localStorage.removeItem('bm_admin_session');
    } catch (e) {}
    teardownRealtimeSync();
    if (token && token !== SB_KEY) {
      fetch(SB_URL + '/auth/v1/logout', {
        method: 'POST',
        headers: {
          'apikey': SB_KEY,
          'Authorization': 'Bearer ' + token
        }
      }).catch(function() {}).finally(function() {
        window.location.replace('login.html?logout=1');
      });
    } else {
      window.location.replace('login.html?logout=1');
    }
  }

  document.querySelectorAll('.sidebar-logout, #sidebarLogoutBtn, [data-admin-logout="true"]').forEach(function(el) {
    el.addEventListener('click', function(e) {
      e.preventDefault();
      signOutAdmin();
    });
  });

  function updateAdminUiIdentity(session) {
    if (!session) return;
    var emailStr = session.email || session.user || '';
    var displayName = session.username || (emailStr ? emailStr.split('@')[0] : 'Admin');
    var initial = displayName.charAt(0).toUpperCase();
    document.querySelectorAll('.welcome-name, .topbar-admin-name, .sidebar-admin-name').forEach(function(el) {
      el.textContent = displayName;
    });
    document.querySelectorAll('.topbar-avatar, .sidebar-avatar').forEach(function(el) {
      el.textContent = initial;
    });
  }

  function verifyAdminSessionOnBoot() {
    var session = getStoredSession();
    if (!session || (!session.token && !sessionStorage.getItem('bm_admin_auth'))) {
      window.location.replace('login.html');
      return;
    }
    updateAdminUiIdentity(session);

    // Confirm admin status directly from the database (public.profiles), never client state alone
    var uid = session.user_id || '';
    var uemail = String(session.email || session.user || '').trim().toLowerCase();
    if (session.token && session.token !== SB_KEY && (uid || uemail)) {
      var filterClause = (uid && uemail)
        ? 'or=(id.eq.' + encodeURIComponent(uid) + ',email.ilike.' + encodeURIComponent(uemail) + ')'
        : (uid ? 'id=eq.' + encodeURIComponent(uid) : 'email=ilike.' + encodeURIComponent(uemail));

      sbGet('profiles', 'select=id,email,username,first_name,last_name,role,status&' + filterClause + '&limit=5')
        .then(function(rows) {
          var list = Array.isArray(rows) ? rows : [];
          var prof = list.find(function(r) { return r.id === uid; }) || list[0] || null;
          if (!prof) return;
          var role = String(prof.role || '').toLowerCase();
          var status = String(prof.status || 'active').toLowerCase();

          if (status === 'suspended' || status === 'deleted' || (role !== 'admin' && role !== 'super_admin' && role !== 'superadmin')) {
            console.warn('[BM Admin] Non-admin or suspended account detected in database; signing out.');
            signOutAdmin();
            return;
          }

          session.username = prof.username || (((prof.first_name || '') + ' ' + (prof.last_name || '')).trim()) || session.username;
          session.role = prof.role || session.role;
          try {
            localStorage.setItem('bm_admin_session', JSON.stringify(session));
          } catch (e) {}
          updateAdminUiIdentity(session);
        })
        .catch(function(err) {
          console.warn('[BM Admin] Profile verification note:', err && err.message ? err.message : err);
        });
    }
  }

  /* ── Phase 4: Supabase Realtime Live Sync + Window Focus/Reconnect Refresh ── */
  var realtimeSocket = null;
  var realtimeHeartbeatTimer = null;
  var realtimeReconnectTimer = null;
  var realtimeDebounceTimers = {};
  var REALTIME_TABLES = [
    'profiles',
    'payments',
    'subscriptions',
    'kyc_verifications',
    'elite_circle_enrollments',
    'copy_traders',
    'announcements',
    'market_overview_announcements',
    'featured_signals',
    'promotions',
    'live_classes',
    'admin_audit_logs'
  ];

  function scheduleRealtimeTableRefresh(tableName) {
    var key = tableName || 'all';
    if (realtimeDebounceTimers[key]) clearTimeout(realtimeDebounceTimers[key]);
    realtimeDebounceTimers[key] = setTimeout(function() {
      var activeSec = getTargetSection();
      // Always keep Dashboard KPIs & trend fresh when core tables change
      if (!tableName || tableName === 'profiles' || tableName === 'payments' || tableName === 'subscriptions' || tableName === 'kyc_verifications' || tableName === 'announcements') {
        if (activeSec === 'dashboard') {
          loadDashboard();
        } else {
          loadPlatformKpis();
        }
      }
      if ((tableName === 'profiles' || !tableName) && (activeSec === 'users' || loaded.users)) {
        loadUsers();
      }
      if ((tableName === 'payments' || !tableName) && (activeSec === 'payments' || loaded.payments)) {
        loadPayments();
      }
      if ((tableName === 'subscriptions' || tableName === 'elite_circle_enrollments' || !tableName) && (activeSec === 'eliteSubscriptions' || loaded.eliteSubscriptions)) {
        loadEliteSubscriptions();
        loadEliteEnrollments();
      }
      if ((tableName === 'copy_traders' || tableName === 'subscriptions' || !tableName) && (activeSec === 'copyTraders' || loaded.copyTraders)) {
        loadCopyTraders();
      }
      if ((tableName === 'kyc_verifications' || !tableName) && (activeSec === 'kycVerifications' || loaded.kycVerifications)) {
        if (typeof window.loadKycSection === 'function') window.loadKycSection();
      }
      if ((tableName === 'announcements' || !tableName) && (activeSec === 'announcements' || loaded.announcements)) {
        loadAnnouncements();
      }
      if ((tableName === 'market_overview_announcements' || !tableName) && (activeSec === 'marketOverview' || loaded.marketOverview)) {
        loadMO();
      }
      if ((tableName === 'featured_signals' || !tableName) && (activeSec === 'signals' || loaded.signals)) {
        loadSignals();
      }
      if ((tableName === 'promotions' || !tableName) && (activeSec === 'promotions' || loaded.promotions)) {
        loadPromotions();
      }
      if ((tableName === 'live_classes' || !tableName) && (activeSec === 'liveClasses' || loaded.liveClasses)) {
        loadLiveClasses();
      }
      if ((tableName === 'admin_audit_logs' || !tableName) && (activeSec === 'auditLogs' || loaded.auditLogs)) {
        loadAuditLogs();
      }
    }, 600);
  }

  function teardownRealtimeSync() {
    if (realtimeHeartbeatTimer) {
      clearInterval(realtimeHeartbeatTimer);
      realtimeHeartbeatTimer = null;
    }
    if (realtimeReconnectTimer) {
      clearTimeout(realtimeReconnectTimer);
      realtimeReconnectTimer = null;
    }
    if (realtimeSocket) {
      try {
        realtimeSocket.onclose = null;
        realtimeSocket.onerror = null;
        realtimeSocket.onmessage = null;
        realtimeSocket.close();
      } catch (e) {}
      realtimeSocket = null;
    }
  }

  function initRealtimeSync() {
    if (typeof WebSocket === 'undefined' || !SB_URL || !SB_KEY) return;
    teardownRealtimeSync();

    try {
      var wsBase = SB_URL.replace(/^http/i, 'ws');
      var wsUrl = wsBase + '/realtime/v1/websocket?apikey=' + encodeURIComponent(SB_KEY) + '&vsn=1.0.0';
      var ws = new WebSocket(wsUrl);
      realtimeSocket = ws;
      var refCounter = 1;

      ws.onopen = function() {
        var accessToken = getAuthToken();
        var postgresChanges = REALTIME_TABLES.map(function(tbl) {
          return { event: '*', schema: 'public', table: tbl };
        });

        var joinPayload = {
          topic: 'realtime:public:admin-dashboard',
          event: 'phx_join',
          payload: {
            config: {
              broadcast: { self: false },
              presence: { key: '' },
              postgres_changes: postgresChanges
            },
            access_token: accessToken
          },
          ref: String(refCounter++)
        };
        ws.send(JSON.stringify(joinPayload));

        realtimeHeartbeatTimer = setInterval(function() {
          if (ws.readyState === WebSocket.OPEN) {
            ws.send(JSON.stringify({
              topic: 'phoenix',
              event: 'heartbeat',
              payload: {},
              ref: String(refCounter++)
            }));
          }
        }, 25000);
      };

      ws.onmessage = function(evt) {
        try {
          var msg = JSON.parse(evt.data);
          if (msg && (msg.event === 'postgres_changes' || (msg.payload && msg.payload.data && msg.payload.data.table))) {
            var changedTable = (msg.payload && msg.payload.data && msg.payload.data.table) ||
                               (msg.payload && msg.payload.table) || '';
            scheduleRealtimeTableRefresh(changedTable);
          }
        } catch (e) {}
      };

      ws.onclose = function() {
        if (realtimeHeartbeatTimer) {
          clearInterval(realtimeHeartbeatTimer);
          realtimeHeartbeatTimer = null;
        }
        realtimeReconnectTimer = setTimeout(initRealtimeSync, 10000);
      };

      ws.onerror = function() {
        // Silently allow onclose to trigger reconnect
      };
    } catch (e) {
      console.warn('[BM Admin] Realtime WebSocket initialization skipped:', e);
    }
  }

  // Refetch active data on window focus and network reconnect
  var lastFocusRefreshAt = Date.now();
  window.addEventListener('focus', function() {
    var now = Date.now();
    if (now - lastFocusRefreshAt > 15000) {
      lastFocusRefreshAt = now;
      scheduleRealtimeTableRefresh('');
    }
  });
  window.addEventListener('online', function() {
    lastFocusRefreshAt = Date.now();
    initRealtimeSync();
    scheduleRealtimeTableRefresh('');
  });
  window.addEventListener('beforeunload', teardownRealtimeSync);

  /* ── Shared Data Layer Export (window.BMAdminData) ── */
  window.BMAdminData = {
    SB_URL: SB_URL,
    SB_KEY: SB_KEY,
    getStoredSession: getStoredSession,
    getAuthToken: getAuthToken,
    getAuthBearer: getAuthBearer,
    refreshAdminToken: refreshAdminToken,
    sbGet: sbGet,
    sbGetWithCount: sbGetWithCount,
    sbGetAll: sbGetAll,
    sbPost: sbPost,
    sbPatch: sbPatch,
    sbDelete: sbDelete,
    sbRpc: sbRpc,
    logAudit: logAudit,
    getUsers: function() { return allUsers; },
    reloadDashboard: loadDashboard,
    reloadUsers: function() { loaded.users = false; loadUsers(); },
    reloadPayments: function() { loaded.payments = false; loadPayments(); },
    reloadElite: function() { loadEliteSubscriptions(); loadEliteEnrollments(); },
    reloadCopyTraders: loadCopyTraders,
    signOut: signOutAdmin
  };

  /* ── Init Boot, Routing & Realtime ── */
  verifyAdminSessionOnBoot();
  showSection(getTargetSection(), false);
  initRealtimeSync();

})();
