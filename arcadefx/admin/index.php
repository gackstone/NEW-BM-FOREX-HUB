<?php
require_once __DIR__ . '/config.php';
sb_admin_required();
$adminUser = $_SESSION['admin_user'] ?? 'Admin';
?>
<!DOCTYPE html>
<html lang="en">
<head>
<script>
(function(){
  try {
    var m = localStorage.getItem('bm_theme') || localStorage.getItem('bmTheme') || localStorage.getItem('theme');
    if (!m && document.cookie) {
      var match = document.cookie.match(/(?:^|;\s*)(?:bm_theme|bmTheme|theme)=(light|dark|system)/);
      if (match) m = match[1];
    }
    if (!m) m = 'dark';
    var sys = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
    var res = (m === 'system') ? sys : m;
    var root = document.documentElement;
    if (res === 'light') {
      root.setAttribute('data-theme', 'light');
      root.classList.remove('dark');
      root.style.colorScheme = 'light';
    } else {
      root.setAttribute('data-theme', 'dark');
      root.classList.add('dark');
      root.style.colorScheme = 'dark';
    }
    root.setAttribute('data-theme-mode', m);
  } catch(e){}
})();
</script>
<link rel="stylesheet" href="css/theme-light.css?v=1">
<script src="js/theme.js" defer></script>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>Admin Dashboard | BM Forex Hub</title>
<meta name="robots" content="noindex, nofollow">
<link rel="manifest" href="manifest.webmanifest">
<meta name="theme-color" content="#101722">
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-status-bar-style" content="black-translucent">
<meta name="apple-mobile-web-app-title" content="BM Admin">
<link rel="apple-touch-icon" href="icons/icon-180x180.png">
<link rel="icon" type="image/png" href="BM-ForexHub-Logo-Circle.png">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700;800&family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap">
<link rel="stylesheet" href="css/motion.css?v=<?= file_exists('css/motion.css') ? filemtime('css/motion.css') : 1 ?>">
<link rel="stylesheet" href="css/admin.css?v=<?= filemtime('css/admin.css') ?>">
<link rel="stylesheet" href="css/admin-email.css?v=<?= filemtime('css/admin-email.css') ?>">
<link rel="stylesheet" href="css/admin-contacts.css?v=<?= filemtime('css/admin-contacts.css') ?>">
<link rel="stylesheet" href="css/admin-mobile.css?v=<?= file_exists('css/admin-mobile.css') ? filemtime('css/admin-mobile.css') : 1 ?>">
</head>
<body>

<!-- Ambient Blurred Background Layer -->
<div class="bm-ambient-glow" aria-hidden="true">
  <div class="bm-ambient-glow__blob bm-ambient-glow__blob--1"></div>
  <div class="bm-ambient-glow__blob bm-ambient-glow__blob--2"></div>
</div>

<!-- Sidebar -->
<aside class="sidebar" id="sidebar">
  <!-- Desktop Sidebar Brand Header (min-width: 1024px) -->
  <div class="sidebar-brand sidebar-brand-desktop">
    <div class="sidebar-logo-container">
      <img src="BM-ForexHub-Logo-Circle.png" alt="Logo" class="sidebar-logo">
    </div>
    <div class="sidebar-brand-info">
      <span class="sidebar-title">BM FOREX <span class="brand-hub-accent">HUB</span></span>
    </div>
  </div>

  <!-- Mobile/Tablet Drawer Header (max-width: 1023px, Image 2 reference) -->
  <div class="drawer-header-mobile">
    <div class="drawer-clock-wrap">
      <svg class="drawer-clock-icon" viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
        <circle cx="12" cy="12" r="10"></circle>
        <polyline points="12 6 12 12 16 14"></polyline>
      </svg>
      <div class="drawer-clock-text">
        <div class="drawer-clock-time" id="drawerClockTime">--:--:--</div>
        <div class="drawer-clock-date" id="drawerClockDate">----, --- --</div>
      </div>
    </div>
    <button type="button" class="drawer-close-btn" id="drawerCloseBtn" aria-label="Close menu" title="Close">
      <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
    </button>
  </div>
  <nav class="sidebar-nav">
    <a href="#dashboard" class="sidebar-link active" data-section="dashboard" data-tooltip="Dashboard">
      <div class="sidebar-icon-wrap">
        <svg viewBox="0 0 24 24"><rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="14" y="14" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/></svg>
      </div>
      <span class="sidebar-link-text">Dashboard</span>
    </a>
    <div class="sidebar-label">Management</div>
    <a href="#users" class="sidebar-link" data-section="users" data-tooltip="Users">
      <div class="sidebar-icon-wrap">
        <svg viewBox="0 0 24 24"><path d="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 00-3-3.87"/><path d="M16 3.13a4 4 0 010 7.75"/></svg>
      </div>
      <span class="sidebar-link-text">Users</span>
    </a>
    <a href="#payments" class="sidebar-link" data-section="payments" data-tooltip="Payments">
      <div class="sidebar-icon-wrap">
        <svg viewBox="0 0 24 24"><line x1="12" y1="1" x2="12" y2="23"/><path d="M17 5H9.5a3.5 3.5 0 000 7h5a3.5 3.5 0 010 7H6"/></svg>
      </div>
      <span class="sidebar-link-text">Payments</span>
    </a>
    <a href="#elite-subscriptions" class="sidebar-link" data-section="elite-subscriptions" data-tooltip="Elite Subscriptions">
      <div class="sidebar-icon-wrap">
        <svg viewBox="0 0 24 24"><path d="M12 2L2 7l10 5 10-5-10-5z"/></svg>
      </div>
      <span class="sidebar-link-text">Elite Subscriptions</span>
    </a>
    <a href="#copy-traders" class="sidebar-link" data-section="copy-traders" data-tooltip="Copy Traders">
      <div class="sidebar-icon-wrap">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="17 1 21 5 17 9"/><path d="M3 11V9a4 4 0 014-4h14"/><polyline points="7 23 3 19 7 15"/><path d="M21 13v2a4 4 0 01-4 4H3"/></svg>
      </div>
      <span class="sidebar-link-text">Copy Traders</span>
    </a>
    <a href="#kyc-verifications" class="sidebar-link" data-section="kyc-verifications" data-tooltip="KYC Verifications">
      <div class="sidebar-icon-wrap">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><polyline points="9 12 11 14 15 10"/></svg>
      </div>
      <span class="sidebar-link-text">KYC Verifications</span>
    </a>
    <div class="sidebar-label">Content</div>
    <a href="#market-overview" class="sidebar-link" data-section="market-overview" data-tooltip="Market Overview">
      <div class="sidebar-icon-wrap">
        <svg viewBox="0 0 24 24"><path d="M3 13h2v-2H3v2zm0 4h2v-2H3v2zm4-8h12V5H7v4zm0 6h12v-4H7v4zm0 6h12v-4H7v4z"/></svg>
      </div>
      <span class="sidebar-link-text">Market Overview</span>
    </a>
    <a href="#articles" class="sidebar-link" data-section="articles" data-tooltip="Educational Articles">
      <div class="sidebar-icon-wrap">
        <svg viewBox="0 0 24 24"><path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/><polyline points="10 9 9 9 8 9"/></svg>
      </div>
      <span class="sidebar-link-text">Educational Articles</span>
    </a>
    <a href="#videos" class="sidebar-link" data-section="videos" data-tooltip="Featured Videos">
      <div class="sidebar-icon-wrap">
        <svg viewBox="0 0 24 24"><polygon points="23 7 16 12 23 17 23 7"/><rect x="1" y="5" width="15" height="14" rx="2" ry="2"/></svg>
      </div>
      <span class="sidebar-link-text">Featured Videos</span>
    </a>
    <a href="#promotions" class="sidebar-link" data-section="promotions" data-tooltip="Promotions">
      <div class="sidebar-icon-wrap">
        <svg viewBox="0 0 24 24"><path d="M20.59 13.41l-7.17 7.17a2 2 0 01-2.83 0L2 12V2h10l8.59 8.59a2 2 0 010 2.82z"/><line x1="7" y1="7" x2="7.01" y2="7"/></svg>
      </div>
      <span class="sidebar-link-text">Promotions</span>
    </a>
    <a href="#featured-signals" class="sidebar-link" data-section="featured-signals" data-tooltip="Featured Signals">
      <div class="sidebar-icon-wrap">
        <svg viewBox="0 0 24 24"><path d="M9 11l3 3L22 4"/><path d="M21 12v7a2 2 0 01-2 2H5a2 2 0 01-2-2V5a2 2 0 012-2h11"/></svg>
      </div>
      <span class="sidebar-link-text">Featured Signals</span>
    </a>
    <div class="sidebar-label">Communications</div>
    <a href="#announcements" class="sidebar-link" data-section="announcements" data-tooltip="Announcements">
      <div class="sidebar-icon-wrap">
        <svg viewBox="0 0 24 24"><path d="M18 8A6 6 0 006 8c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 01-3.46 0"/></svg>
      </div>
      <span class="sidebar-link-text">Announcements</span>
    </a>
    <a href="#live-classes" class="sidebar-link" data-section="live-classes" data-tooltip="Live Classes">
      <div class="sidebar-icon-wrap">
        <svg viewBox="0 0 24 24"><path d="M23 7l-7 5 7 5V7z"/><rect x="1" y="5" width="15" height="14" rx="2" ry="2"/></svg>
      </div>
      <span class="sidebar-link-text">Live Classes</span>
    </a>
    <a href="#bulk-notifications" class="sidebar-link" data-section="bulk-notifications" data-tooltip="Bulk Notifications">
      <div class="sidebar-icon-wrap">
        <svg viewBox="0 0 24 24"><path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"/><polyline points="22,6 12,13 2,6"/></svg>
      </div>
      <span class="sidebar-link-text">Bulk Notifications</span>
    </a>
    <a href="#registered-contacts" class="sidebar-link" data-section="registered-contacts" data-tooltip="Registered Contacts">
      <div class="sidebar-icon-wrap">
        <svg viewBox="0 0 24 24"><path d="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 00-3-3.87"/><path d="M16 3.13a4 4 0 010 7.75"/></svg>
      </div>
      <span class="sidebar-link-text">Registered Contacts</span>
    </a>
    <div class="sidebar-label">AI</div>
    <a href="#ai-knowledge" class="sidebar-link" data-section="ai-knowledge" data-tooltip="AI Knowledge Base">
      <div class="sidebar-icon-wrap">
        <svg viewBox="0 0 24 24"><path d="M12 2C6.48 2 2 6.48 2 12c0 1.82.49 3.53 1.35 5L2 22l5.1-1.31C8.54 21.53 10.22 22 12 22c5.52 0 10-4.48 10-10S17.52 2 12 2zm1 14h-2v-2h2v2zm0-4h-2V7h2v5z"/></svg>
      </div>
      <span class="sidebar-link-text">AI Knowledge Base</span>
    </a>
    <a href="#ai-settings" class="sidebar-link" data-section="ai-settings" data-tooltip="AI Settings">
      <div class="sidebar-icon-wrap">
        <svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 00.33 1.82l.06.06a2 2 0 010 2.83 2 2 0 01-2.83 0l-.06-.06a1.65 1.65 0 00-1.82-.33 1.65 1.65 0 00-1 1.51V21a2 2 0 01-2 2 2 2 0 01-2-2v-.09A1.65 1.65 0 009 19.4a1.65 1.65 0 00-1.82.33l-.06.06a2 2 0 01-2.83 0 2 2 0 010-2.83l.06-.06a1.65 1.65 0 00.33-1.82 1.65 1.65 0 00-1.51-1H3a2 2 0 01-2-2 2 2 0 012-2h.09A1.65 1.65 0 004.6 9a1.65 1.65 0 00-.33-1.82l-.06-.06a2 2 0 010-2.83 2 2 0 012.83 0l.06.06a1.65 1.65 0 001.82.33H9a1.65 1.65 0 001-1.51V3a2 2 0 012-2 2 2 0 012 2v.09a1.65 1.65 0 001 1.51 1.65 1.65 0 001.82-.33l.06-.06a2 2 0 012.83 0 2 2 0 010 2.83l-.06.06a1.65 1.65 0 00-.33 1.82V9a1.65 1.65 0 001.51 1H21a2 2 0 012 2 2 2 0 01-2 2h-.09a1.65 1.65 0 00-1.51 1z"/></svg>
      </div>
      <span class="sidebar-link-text">AI Settings</span>
    </a>
    <a href="#ai-conversations" class="sidebar-link" data-section="ai-conversations" data-tooltip="AI Conversations">
      <div class="sidebar-icon-wrap">
        <svg viewBox="0 0 24 24"><path d="M21 15a2 2 0 01-2 2H7l-4 4V5a2 2 0 012-2h14a2 2 0 012 2z"/></svg>
      </div>
      <span class="sidebar-link-text">AI Conversations</span>
    </a>
    <div class="sidebar-label">Platform</div>
    <a href="#content" class="sidebar-link" data-section="content" data-tooltip="Site Content">
      <div class="sidebar-icon-wrap">
        <svg viewBox="0 0 24 24"><path d="M11 4H4a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 013 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
      </div>
      <span class="sidebar-link-text">Site Content</span>
    </a>
    <div class="sidebar-label" data-admin-label="true">Admin</div>
    <a href="#administrators" class="sidebar-link" data-section="administrators" data-tooltip="Administrator Management">
      <div class="sidebar-icon-wrap">
        <svg viewBox="0 0 24 24"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><circle cx="12" cy="11" r="3"/><path d="M7 18.5a5 5 0 0110 0"/></svg>
      </div>
      <span class="sidebar-link-text">Administrator Management</span>
    </a>
    <a href="#roles-permissions" class="sidebar-link" data-section="roles-permissions" data-tooltip="Roles & Permissions">
      <div class="sidebar-icon-wrap">
        <svg viewBox="0 0 24 24"><rect x="3" y="11" width="18" height="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0110 0v4"/><circle cx="12" cy="16" r="1"/></svg>
      </div>
      <span class="sidebar-link-text">Roles & Permissions</span>
    </a>
    <a href="#audit-logs" class="sidebar-link" data-section="audit-logs" data-tooltip="Audit Logs">
      <div class="sidebar-icon-wrap">
        <svg viewBox="0 0 24 24"><path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/><line x1="10" y1="9" x2="8" y2="9"/></svg>
      </div>
      <span class="sidebar-link-text">Audit Logs</span>
    </a>
    <a href="#admin-settings" class="sidebar-link" data-section="admin-settings" data-tooltip="Admin Settings">
      <div class="sidebar-icon-wrap">
        <svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 00.33 1.82l.06.06a2 2 0 010 2.83 2 2 0 01-2.83 0l-.06-.06a1.65 1.65 0 00-1.82-.33 1.65 1.65 0 00-1 1.51V21a2 2 0 01-2 2 2 2 0 01-2-2v-.09A1.65 1.65 0 009 19.4a1.65 1.65 0 00-1.82.33l-.06.06a2 2 0 01-2.83 0 2 2 0 010-2.83l.06-.06a1.65 1.65 0 00.33-1.82 1.65 1.65 0 00-1.51-1H3a2 2 0 01-2-2 2 2 0 012-2h.09A1.65 1.65 0 004.6 9a1.65 1.65 0 00-.33-1.82l-.06-.06a2 2 0 010-2.83 2 2 0 012.83 0l.06.06a1.65 1.65 0 001.82.33H9a1.65 1.65 0 001-1.51V3a2 2 0 012-2 2 2 0 012 2v.09a1.65 1.65 0 001 1.51 1.65 1.65 0 001.82-.33l.06-.06a2 2 0 012.83 0 2 2 0 010 2.83l-.06.06a1.65 1.65 0 00-.33 1.82V9a1.65 1.65 0 001.51 1H21a2 2 0 012 2 2 2 0 01-2 2h-.09a1.65 1.65 0 00-1.51 1z"/></svg>
      </div>
      <span class="sidebar-link-text">Admin Settings</span>
    </a>
  </nav>
  <div class="sidebar-footer">
    <!-- Desktop Admin Chip & Logout (min-width: 1024px) -->
    <div class="sidebar-admin desktop-only">
      <div class="sidebar-admin-icon">
        <svg viewBox="0 0 24 24"><path d="M20 21v-2a4 4 0 00-4-4H8a4 4 0 00-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>
      </div>
      <span class="sidebar-admin-name"><?php echo htmlspecialchars($adminUser); ?></span>
    </div>
    <a href="logout.php" class="sidebar-logout desktop-only" data-tooltip="Sign Out">
      <div class="sidebar-logout-icon">
        <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2"><path d="M9 21H5a2 2 0 01-2-2V5a2 2 0 012-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/></svg>
      </div>
      <span class="sidebar-logout-text">Sign Out</span>
    </a>

    <!-- Mobile/Tablet Fixed Bottom Sign Out Button (max-width: 1023px, Image 2 reference) -->
    <a href="logout.php" class="sidebar-logout-btn" id="sidebarLogoutBtn">
      <svg class="logout-icon" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
        <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"></path>
        <polyline points="16 17 21 12 16 7"></polyline>
        <line x1="21" y1="12" x2="9" y2="12"></line>
      </svg>
      <span>Sign Out</span>
    </a>
  </div>
</aside>
<div class="sidebar-overlay" id="sidebarOverlay"></div>

<!-- Main content -->
<main class="main">
  <!-- Admin Header (Exact Replica of Image 1) -->
  <header class="topbar-admin">
    <div class="topbar-left">
      <span id="pageTitle" class="sr-only" aria-live="polite">Dashboard</span>
      <!-- 1. Hamburger menu button -->
      <button class="topbar-icon-btn hamburger-btn" id="sidebarToggle" aria-label="Toggle navigation drawer" title="Menu">
        <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <line x1="3" y1="12" x2="21" y2="12"></line>
          <line x1="3" y1="6" x2="21" y2="6"></line>
          <line x1="3" y1="18" x2="21" y2="18"></line>
        </svg>
      </button>

      <!-- 2. Search button -->
      <button class="topbar-icon-btn" id="topbarSearchBtn" aria-label="Search" title="Search (Ctrl+K)">
        <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round">
          <circle cx="11" cy="11" r="8"></circle>
          <line x1="21" y1="21" x2="16.65" y2="16.65"></line>
        </svg>
      </button>
    </div>

    <!-- Desktop Global Search Bar (hidden on mobile/tablet, visible on desktop >= 1024px) -->
    <div class="topbar-search-wrap desktop-only">
      <input type="text" class="topbar-search-input" id="adminSearchInput" placeholder="Search users, transactions, logs... (Ctrl+K)" aria-label="Search admin portal">
      <svg class="topbar-search-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
    </div>

    <div class="topbar-right">
      <!-- 1. Bot / AI Assistant button -->
      <button class="topbar-icon-btn" id="topbarBotBtn" aria-label="AI Assistant" title="AI Assistant">
        <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round">
          <rect x="3" y="11" width="18" height="10" rx="2"></rect>
          <circle cx="12" cy="5" r="2"></circle>
          <path d="M12 7v4"></path>
          <line x1="8" y1="16" x2="8" y2="16"></line>
          <line x1="16" y1="16" x2="16" y2="16"></line>
        </svg>
      </button>

      <!-- 2. Notification Bell button -->
      <button class="topbar-icon-btn" id="topbarNotificationsBtn" aria-label="Notifications" title="Notifications">
        <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round">
          <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"></path>
          <path d="M13.73 21a2 2 0 0 1-3.46 0"></path>
        </svg>
      </button>

      <!-- 3. Appearance / Theme Toggle Dropdown Trigger (Image 1) -->
      <div class="topbar-appearance-wrap" id="appearanceDropdownWrap">
        <button class="topbar-icon-btn theme-toggle" id="themeToggleBtn" aria-label="Appearance options" title="Appearance" aria-haspopup="true" aria-expanded="false">
          <svg class="theme-icon-sun theme-toggle__sun" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85"><circle cx="12" cy="12" r="5"/><line x1="12" y1="1" x2="12" y2="3"/><line x1="12" y1="21" x2="12" y2="23"/><line x1="4.22" y1="4.22" x2="5.64" y2="5.64"/><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"/><line x1="1" y1="12" x2="3" y2="12"/><line x1="21" y1="12" x2="23" y2="12"/><line x1="4.22" y1="19.78" x2="5.64" y2="18.36"/><line x1="18.36" y1="5.64" x2="19.78" y2="4.22"/></svg>
          <svg class="theme-icon-moon theme-toggle__moon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85"><path d="M21 12.79A9 9 0 1111.21 3 7 7 0 0021 12.79z"/></svg>
          <svg class="theme-icon-system" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" style="display:none;"><rect x="2" y="3" width="20" height="14" rx="2" ry="2"/><line x1="8" y1="21" x2="16" y2="21"/><line x1="12" y1="17" x2="12" y2="21"/></svg>
        </button>

        <!-- Floating Appearance Dropdown Menu matching Image 1 -->
        <div class="appearance-menu" id="appearanceDropdownMenu" role="menu" aria-label="Appearance selection">
          <div class="appearance-menu-header">APPEARANCE</div>
          <button type="button" class="appearance-menu-item" data-theme-mode="light" role="menuitem">
            <span class="appearance-menu-icon">
              <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.85"><circle cx="12" cy="12" r="5"/><line x1="12" y1="1" x2="12" y2="3"/><line x1="12" y1="21" x2="12" y2="23"/><line x1="4.22" y1="4.22" x2="5.64" y2="5.64"/><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"/><line x1="1" y1="12" x2="3" y2="12"/><line x1="21" y1="12" x2="23" y2="12"/><line x1="4.22" y1="19.78" x2="5.64" y2="18.36"/><line x1="18.36" y1="5.64" x2="19.78" y2="4.22"/></svg>
            </span>
            <span class="appearance-menu-label">Light</span>
            <span class="appearance-menu-check">
              <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="20 6 9 17 4 12"/></svg>
            </span>
          </button>
          <button type="button" class="appearance-menu-item" data-theme-mode="dark" role="menuitem">
            <span class="appearance-menu-icon">
              <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.85"><path d="M21 12.79A9 9 0 1111.21 3 7 7 0 0021 12.79z"/></svg>
            </span>
            <span class="appearance-menu-label">Dark</span>
            <span class="appearance-menu-check">
              <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="20 6 9 17 4 12"/></svg>
            </span>
          </button>
          <button type="button" class="appearance-menu-item" data-theme-mode="system" role="menuitem">
            <span class="appearance-menu-icon">
              <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.85"><rect x="2" y="3" width="20" height="14" rx="2" ry="2"/><line x1="8" y1="21" x2="16" y2="21"/><line x1="12" y1="17" x2="12" y2="21"/></svg>
            </span>
            <span class="appearance-menu-label">System Default</span>
            <span class="appearance-menu-check">
              <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="20 6 9 17 4 12"/></svg>
            </span>
          </button>
        </div>
      </div>

      <!-- Desktop Admin Avatar Chip (min-width: 1024px) -->
      <div class="topbar-admin-chip desktop-only">
        <span class="topbar-admin-avatar">A</span>
        <span class="topbar-admin-name"><?php echo htmlspecialchars($adminUser); ?></span>
      </div>
    </div>
  </header>

  <!-- Global Admin Search Modal (Quick Resource Search for Mobile & Desktop) -->
  <div class="modal-overlay" id="globalSearchModal" role="dialog" aria-modal="true" aria-label="Global search">
    <div class="modal modal-search" style="max-width:540px;padding:0;overflow:hidden;border-radius:14px;">
      <div class="modal-search-bar" style="display:flex;align-items:center;padding:14px 18px;border-bottom:1px solid var(--hairline);gap:12px;background:var(--panel-raised);">
        <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" style="color:var(--blue);flex-shrink:0;"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
        <input type="text" id="modalGlobalSearchInput" placeholder="Search users, payments, sections, articles... (Esc to close)" style="flex:1;background:none;border:none;outline:none;font-size:0.95rem;color:var(--ink);padding:0;" autocomplete="off">
        <button type="button" class="modal-close" style="position:static;width:28px;height:28px;line-height:1;margin:0;font-size:1.2rem;display:inline-flex;align-items:center;justify-content:center;" aria-label="Close search">&times;</button>
      </div>
      <div id="modalSearchResults" style="max-height:360px;overflow-y:auto;padding:10px 14px;font-size:0.85rem;">
        <div style="padding:16px 0;text-align:center;color:var(--ink-dim);font-size:0.8rem;">Type a keyword to quickly navigate or search across the platform.</div>
      </div>
    </div>
  </div>

  <!-- Dashboard Section -->
  <section class="section dash-workspace-shell" id="sectionDashboard">
    <div class="welcome-bar">
      <div class="welcome-text">
        <span class="welcome-greeting">Welcome back,</span>
        <span class="welcome-name"><?php echo htmlspecialchars($adminUser); ?></span>
      </div>
      <div class="welcome-role">Administrator</div>
    </div>
    <div class="stats-grid" id="statsGrid">
      <div class="stat-card">
        <div class="stat-card-header">
          <span class="stat-label">Total Users</span>
          <div class="stat-icon"><svg viewBox="0 0 24 24"><path d="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 00-3-3.87"/><path d="M16 3.13a4 4 0 010 7.75"/></svg></div>
        </div>
        <div class="stat-info">
          <div class="stat-value" id="statTotal">--</div>
          <div class="stat-subtext">Registered trader profiles</div>
        </div>
      </div>
      <div class="stat-card">
        <div class="stat-card-header">
          <span class="stat-label">Active This Week</span>
          <div class="stat-icon stat-icon--gold"><svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg></div>
        </div>
        <div class="stat-info">
          <div class="stat-value" id="statActive">--</div>
          <div class="stat-subtext">7-day platform activity</div>
        </div>
      </div>
      <div class="stat-card">
        <div class="stat-card-header">
          <span class="stat-label">New This Week</span>
          <div class="stat-icon stat-icon--teal"><svg viewBox="0 0 24 24"><path d="M16 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2"/><circle cx="8.5" cy="7" r="4"/><line x1="20" y1="8" x2="20" y2="14"/><line x1="23" y1="11" x2="17" y2="11"/></svg></div>
        </div>
        <div class="stat-info">
          <div class="stat-value" id="statNewWeek">--</div>
          <div class="stat-subtext">Recent account sign-ups</div>
        </div>
      </div>
      <div class="stat-card">
        <div class="stat-card-header">
          <span class="stat-label">New Today</span>
          <div class="stat-icon stat-icon--coral"><svg viewBox="0 0 24 24"><polyline points="23 6 13.5 15.5 8.5 10.5 1 18"/></svg></div>
        </div>
        <div class="stat-info">
          <div class="stat-value" id="statNewToday">--</div>
          <div class="stat-subtext">Joined in last 24 hours</div>
        </div>
      </div>
    </div>

    <!-- Secondary Live Platform Metrics Grid -->
    <div class="stats-grid stats-grid--secondary" id="statsGridSecondary" style="margin-top: -8px; margin-bottom: 24px;">
      <div class="stat-card">
        <div class="stat-card-header">
          <span class="stat-label">Active Subscriptions</span>
          <div class="stat-icon stat-icon--gold"><svg viewBox="0 0 24 24"><path d="M12 2L2 7l10 5 10-5-10-5z"/><path d="M2 17l10 5 10-5M2 12l10 5 10-5"/></svg></div>
        </div>
        <div class="stat-info">
          <div class="stat-value" id="statActiveSubs">--</div>
          <div class="stat-subtext" id="statActiveSubsSub">Live active memberships</div>
        </div>
      </div>
      <div class="stat-card">
        <div class="stat-card-header">
          <span class="stat-label">Confirmed Revenue</span>
          <div class="stat-icon stat-icon--teal"><svg viewBox="0 0 24 24"><line x1="12" y1="1" x2="12" y2="23"/><path d="M17 5H9.5a3.5 3.5 0 000 7h5a3.5 3.5 0 010 7H6"/></svg></div>
        </div>
        <div class="stat-info">
          <div class="stat-value" id="statConfirmedRevenue">--</div>
          <div class="stat-subtext">Settled & confirmed revenue</div>
        </div>
      </div>
      <div class="stat-card">
        <div class="stat-card-header">
          <span class="stat-label">Pending Payments</span>
          <div class="stat-icon"><svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg></div>
        </div>
        <div class="stat-info">
          <div class="stat-value" id="statPendingPayments">--</div>
          <div class="stat-subtext">Awaiting payment verification</div>
        </div>
      </div>
      <div class="stat-card">
        <div class="stat-card-header">
          <span class="stat-label">Pending KYC</span>
          <div class="stat-icon stat-icon--coral"><svg viewBox="0 0 24 24"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><polyline points="9 12 11 14 15 10"/></svg></div>
        </div>
        <div class="stat-info">
          <div class="stat-value" id="statPendingKyc">--</div>
          <div class="stat-subtext">Verifications in review</div>
        </div>
      </div>
    </div>

    <!-- Full-Width Analytics Card inspired by My PNL Trend reference -->
    <div class="chart-panel chart-panel--cockpit" id="adminAnalyticsCockpit">
      <!-- A. Header: Icon, Title, LIVE Status, Subtitle & KPI chips -->
      <div class="chart-cockpit-header">
        <div class="chart-header__left">
          <div class="chart-cockpit-icon">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
              <polyline points="22 12 18 12 15 21 9 3 6 12 2 12"/>
            </svg>
          </div>
          <div class="chart-cockpit-titles">
            <div class="chart-title-row">
              <h3 class="chart-cockpit-title" id="chartMainTitle">Platform Analytics Trend</h3>
              <span class="live-pill" title="Live Supabase Cloud Connection">
                <span class="live-dot animate-pulse"></span>
                <span>LIVE</span>
              </span>
            </div>
            <p class="chart-cockpit-subtitle" id="chartSubtitle">Real-time analytical spline trajectory based on registered trader activity</p>
          </div>
        </div>

        <!-- KPI Chips -->
        <div class="chart-kpi-chips">
          <div class="chart-kpi-chip">
            <span class="chart-kpi-chip__label">Period Total</span>
            <strong class="chart-kpi-chip__val" id="chartPeriodTotal">--</strong>
          </div>
          <div class="chart-kpi-chip">
            <span class="chart-kpi-chip__label">Daily Avg</span>
            <strong class="chart-kpi-chip__val" id="chartDailyAvg">--</strong>
          </div>
          <div class="chart-kpi-chip">
            <span class="chart-kpi-chip__label">Peak Day</span>
            <strong class="chart-kpi-chip__val" id="chartPeakDay">--</strong>
          </div>
        </div>
      </div>

      <!-- B. Main Financial / Platform Summary Block -->
      <div class="chart-summary-block">
        <span class="chart-summary-label" id="chartSummaryLabel">TOTAL REGISTERED TRADERS</span>
        <div class="chart-summary-value" id="chartSummaryVal">--</div>
        <p class="chart-summary-sync" id="chartSummarySync">
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21.5 2v6h-6M21.34 15.57a10 10 0 1 1-.57-8.38l5.67-5.67"/></svg>
          <span id="chartSyncText">Synchronized with database</span>
        </p>
      </div>

      <!-- Divider line across the card -->
      <div class="chart-cockpit-divider"></div>

      <!-- C & D. Controls Row: Metric Selector & Timeframe Pills -->
      <div class="chart-cockpit-controls">
        <!-- Metric Segmented Control -->
        <div class="chart-metric-selector" role="group" aria-label="Chart metric selector">
          <button type="button" class="chart-metric-btn active" data-metric="users" id="btnMetricUsers">
            Registrations
          </button>
          <button type="button" class="chart-metric-btn" data-metric="revenue" id="btnMetricRevenue">
            Revenue
          </button>
        </div>

        <!-- Time-range Navigation Pills (Scrollable horizontally on mobile) -->
        <div class="chart-timeframe-wrap" role="group" aria-label="Chart time range">
          <button type="button" class="chart-range-btn" data-days="1">1 Day</button>
          <button type="button" class="chart-range-btn" data-days="7">7D</button>
          <button type="button" class="chart-range-btn" data-days="14">14D</button>
          <button type="button" class="chart-range-btn active" data-days="30">30D</button>
          <button type="button" class="chart-range-btn" data-days="90">3 Months</button>
          <button type="button" class="chart-range-btn" data-days="180">6 Months</button>
          <button type="button" class="chart-range-btn" data-days="365">1 Year</button>
        </div>
      </div>

      <!-- Chart Canvas Visualization Area -->
      <div class="chart-canvas-wrap" id="chartCanvasWrap">
        <canvas id="trendChart" height="240"></canvas>
        <div class="chart-tooltip" id="trendChartTooltip" style="display:none;"></div>
        <div class="chart-empty-state" id="trendChartEmpty" style="display:none;">
          <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>
          <p>No activity records recorded for the selected time range.</p>
        </div>
      </div>
    </div>

    <!-- Real-time Live Detailed Database Metrics Breakdown -->
    <div class="users-panel" style="margin-top: 24px;">
      <div class="panel-header">
        <div>
          <h3 class="panel-title" style="display:flex;align-items:center;gap:8px;">
            <span>Platform Overview & Category Analytics</span>
            <span class="live-pill" style="font-size:0.7rem;"><span class="live-dot animate-pulse"></span>SUPABASE LIVE</span>
          </h3>
          <p style="font-size:0.8rem;color:var(--ink-dim);margin-top:4px;">Authoritative live metrics calculated across active database tables</p>
        </div>
      </div>
      <div class="stats-grid" style="margin-top: 16px;">
        <div class="stat-card">
          <div class="stat-card-header">
            <span class="stat-label">User Accounts</span>
            <div class="stat-icon stat-icon--teal"><svg viewBox="0 0 24 24"><path d="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2"/><circle cx="9" cy="7" r="4"/></svg></div>
          </div>
          <div class="stat-info">
            <div class="stat-value" id="dbUsersTotal">--</div>
            <div class="stat-subtext" id="dbUsersSub">Loading profiles...</div>
          </div>
        </div>
        <div class="stat-card">
          <div class="stat-card-header">
            <span class="stat-label">Payment Settlements</span>
            <div class="stat-icon stat-icon--gold"><svg viewBox="0 0 24 24"><line x1="12" y1="1" x2="12" y2="23"/><path d="M17 5H9.5a3.5 3.5 0 000 7h5a3.5 3.5 0 010 7H6"/></svg></div>
          </div>
          <div class="stat-info">
            <div class="stat-value" id="dbPayTotal">--</div>
            <div class="stat-subtext" id="dbPaySub">Loading transactions...</div>
          </div>
        </div>
        <div class="stat-card">
          <div class="stat-card-header">
            <span class="stat-label">Elite Subscriptions</span>
            <div class="stat-icon stat-icon--blue"><svg viewBox="0 0 24 24"><path d="M12 2L2 7l10 5 10-5-10-5z"/></svg></div>
          </div>
          <div class="stat-info">
            <div class="stat-value" id="dbSubsTotal">--</div>
            <div class="stat-subtext" id="dbSubsSub">Loading memberships...</div>
          </div>
        </div>
        <div class="stat-card">
          <div class="stat-card-header">
            <span class="stat-label">KYC Verifications</span>
            <div class="stat-icon stat-icon--coral"><svg viewBox="0 0 24 24"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg></div>
          </div>
          <div class="stat-info">
            <div class="stat-value" id="dbKycTotal">--</div>
            <div class="stat-subtext" id="dbKycSub">Loading verifications...</div>
          </div>
        </div>
        <div class="stat-card">
          <div class="stat-card-header">
            <span class="stat-label">Trading Accounts</span>
            <div class="stat-icon stat-icon--teal"><svg viewBox="0 0 24 24"><rect x="2" y="3" width="20" height="14" rx="2" ry="2"/><line x1="8" y1="21" x2="16" y2="21"/><line x1="12" y1="17" x2="12" y2="21"/></svg></div>
          </div>
          <div class="stat-info">
            <div class="stat-value" id="dbAccountsTotal">--</div>
            <div class="stat-subtext" id="dbAccountsSub">Loading MT5 terminals...</div>
          </div>
        </div>
        <div class="stat-card">
          <div class="stat-card-header">
            <span class="stat-label">Reconstructed Positions</span>
            <div class="stat-icon stat-icon--gold"><svg viewBox="0 0 24 24"><polyline points="22 12 18 12 15 21 9 3 6 12 2 12"/></svg></div>
          </div>
          <div class="stat-info">
            <div class="stat-value" id="dbPositionsTotal">--</div>
            <div class="stat-subtext" id="dbPositionsSub">Loading ledger records...</div>
          </div>
        </div>
      </div>
    </div>

    <!-- Live Recent Activity Feed -->
    <div class="users-panel" style="margin-top: 24px;">
      <div class="panel-header" style="flex-wrap: wrap; gap: 12px;">
        <div>
          <h3 class="panel-title" style="display:flex;align-items:center;gap:8px;">
            <span>Recent Platform & Security Events</span>
            <span class="live-pill" style="font-size:0.7rem;"><span class="live-dot animate-pulse"></span>LIVE AUDIT</span>
          </h3>
          <p style="font-size:0.8rem;color:var(--ink-dim);margin-top:4px;">Real-time feed of registrations, transactions, and administrator actions</p>
        </div>
        <button class="btn-primary-sm" id="btnRefreshActivity" style="background:var(--panel-raised);border:1px solid var(--hairline);color:var(--ink);display:flex;align-items:center;gap:6px;">
          <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2"><polyline points="23 4 23 10 17 10"/><polyline points="1 20 1 14 7 14"/><path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15"/></svg>
          <span>Refresh Feed</span>
        </button>
      </div>
      <div class="table-wrap table-responsive" style="margin-top: 14px;">
        <table class="users-table">
          <thead>
            <tr>
              <th>Timestamp</th>
              <th>Category</th>
              <th>Event Title</th>
              <th>Actor / Target</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody id="activityFeedList">
            <tr><td colspan="5" style="text-align:center;padding:24px;color:var(--ink-dim);">Loading live activity records...</td></tr>
          </tbody>
        </table>
      </div>
    </div>
  </section>

  <!-- Users Section -->
  <section class="section" id="sectionUsers" style="display:none">
    <div class="users-panel">
      <div class="panel-header">
        <h3 class="panel-title">All Users</h3>
        <div class="panel-tools">
          <div class="search-box">
            <svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
            <input type="text" id="userSearch" placeholder="Search by name, email..." autocomplete="off">
          </div>
          <select id="userFilterStatus" class="select-sm filter-select">
            <option value="all">All Statuses</option>
            <option value="active">Active Only</option>
            <option value="suspended">Suspended Only</option>
            <option value="admin">Administrators</option>
            <option value="user">Traders / Users</option>
          </select>
          <select id="userSortBy" class="select-sm filter-select">
            <option value="joined_desc">Newest First</option>
            <option value="joined_asc">Oldest First</option>
            <option value="name_asc">Name (A-Z)</option>
          </select>
          <button class="btn-refresh" id="refreshBtn" title="Refresh">
            <svg viewBox="0 0 24 24"><polyline points="23 4 23 10 17 10"/><path d="M20.49 15a9 9 0 11-2.12-9.36L23 10"/></svg>
          </button>
        </div>
      </div>
      <div class="table-wrap">
        <table class="user-table">
          <thead>
            <tr>
              <th>Name</th>
              <th>Email</th>
              <th>Phone</th>
              <th>Country</th>
              <th>Role</th>
              <th>Joined</th>
              <th>Last Login</th>
              <th>Status</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody id="userTableBody">
            <tr><td colspan="9" class="table-empty">Loading users...</td></tr>
          </tbody>
        </table>
      </div>
      <div class="table-footer" id="tableFooter">
        <span class="table-count" id="tableCount">0 users</span>
        <div class="pagination" id="pagination"></div>
      </div>
    </div>
  </section>

  <!-- Payments Section -->
  <section class="section" id="sectionPayments" style="display:none">
    <div class="stats-grid" style="grid-template-columns:repeat(3,1fr);margin-bottom:20px">
      <div class="stat-card">
        <div class="stat-icon"><svg viewBox="0 0 24 24"><line x1="12" y1="1" x2="12" y2="23"/><path d="M17 5H9.5a3.5 3.5 0 000 7h5a3.5 3.5 0 010 7H6"/></svg></div>
        <div class="stat-info"><div class="stat-value" id="payRevenue">$0</div><div class="stat-label">Total Revenue</div></div>
      </div>
      <div class="stat-card">
        <div class="stat-icon stat-icon--teal"><svg viewBox="0 0 24 24"><polyline points="20 6 9 17 4 12"/></svg></div>
        <div class="stat-info"><div class="stat-value" id="payCompleted">0</div><div class="stat-label">Completed</div></div>
      </div>
      <div class="stat-card">
        <div class="stat-icon stat-icon--gold"><svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg></div>
        <div class="stat-info"><div class="stat-value" id="payPending">0</div><div class="stat-label">Pending</div></div>
      </div>
    </div>
    <div class="users-panel">
      <div class="panel-header">
        <h3 class="panel-title">Payment Records</h3>
        <div class="panel-tools">
          <div class="search-box">
            <svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
            <input type="text" id="paySearch" placeholder="Search username, plan, ref..." autocomplete="off">
          </div>
          <select id="payFilterStatus" class="select-sm filter-select">
            <option value="all">All Payments</option>
            <option value="succeeded">Succeeded / Paid</option>
            <option value="pending">Pending</option>
            <option value="failed">Failed</option>
          </select>
          <button class="btn-primary-sm" id="grantSubBtn">+ Grant Subscription</button>
          <button class="btn-primary-sm" id="addPaymentBtn">+ Add Payment</button>
        </div>
      </div>
      <div class="table-wrap">
        <table class="user-table">
          <thead><tr><th>Username</th><th>Plan</th><th>Amount</th><th>Status</th><th>Date</th><th>Phone</th><th>Reference</th><th>Actions</th></tr></thead>
          <tbody id="payTableBody"><tr><td colspan="8" class="table-empty">Loading...</td></tr></tbody>
        </table>
      </div>
      <div class="table-footer" id="payTableFooter">
        <span class="table-count" id="payTableCount">0 transactions</span>
        <div class="pagination" id="payPagination"></div>
      </div>
    </div>
  </section>

  <!-- Elite Subscriptions Section -->
  <?php include __DIR__ . '/views/elite_subscriptions.php'; ?>

  <!-- Copy Traders Section -->
  <?php include __DIR__ . '/views/copy_traders.php'; ?>

  <!-- KYC Verifications Section -->
  <?php include __DIR__ . '/views/kyc_verifications.php'; ?>

  <!-- Market Overview Section -->
  <section class="section" id="sectionMarketOverview" style="display:none">
    <div class="users-panel">
      <div class="panel-header">
        <h3 class="panel-title">Market Overview — Announcements</h3>
        <button class="btn-primary-sm" id="addMoBtn">+ New Announcement</button>
      </div>
      <div class="table-wrap">
        <table class="user-table">
          <thead><tr><th>Title</th><th>Status</th><th>Priority</th><th>Actions</th></tr></thead>
          <tbody id="moTableBody"><tr><td colspan="4" class="table-empty">Loading...</td></tr></tbody>
        </table>
      </div>
    </div>
  </section>

  <!-- Educational Articles Section -->
  <section class="section" id="sectionArticles" style="display:none">
    <div class="users-panel">
      <div class="panel-header">
        <h3 class="panel-title">Educational Articles</h3>
        <button class="btn-primary-sm" id="addArticleBtn">+ Add Article</button>
      </div>
      <div class="table-wrap">
        <table class="user-table">
          <thead><tr><th>Title</th><th>Category</th><th>Status</th><th>Created</th><th>Actions</th></tr></thead>
          <tbody id="articleTableBody"><tr><td colspan="5" class="table-empty">Loading...</td></tr></tbody>
        </table>
      </div>
    </div>
  </section>

  <!-- Featured Videos Section -->
  <section class="section" id="sectionVideos" style="display:none">
    <div class="users-panel">
      <div class="panel-header">
        <h3 class="panel-title">Featured Videos</h3>
        <button class="btn-primary-sm" id="addVideoBtn">+ Add Video</button>
      </div>
      <div class="table-wrap">
        <table class="user-table">
          <thead><tr><th>Title</th><th>Status</th><th>Created</th><th>Actions</th></tr></thead>
          <tbody id="videoTableBody"><tr><td colspan="4" class="table-empty">Loading...</td></tr></tbody>
        </table>
      </div>
    </div>
  </section>

  <!-- Promotions Section -->
  <section class="section" id="sectionPromotions" style="display:none">
    <div class="users-panel">
      <div class="panel-header">
        <h3 class="panel-title">Promotions</h3>
        <button class="btn-primary-sm" id="addPromoBtn">+ Add Promotion</button>
      </div>
      <div class="table-wrap">
        <table class="user-table">
          <thead><tr><th>Title</th><th>Status</th><th>Start</th><th>End</th><th>Actions</th></tr></thead>
          <tbody id="promoTableBody"><tr><td colspan="5" class="table-empty">Loading...</td></tr></tbody>
        </table>
      </div>
    </div>
  </section>

  <!-- Featured Signals Section -->
  <section class="section" id="sectionFeaturedSignals" style="display:none">
    <div class="users-panel">
      <div class="panel-header">
        <h3 class="panel-title">Featured Signals</h3>
        <button class="btn-primary-sm" id="addSignalBtn">+ Add Signal</button>
      </div>
      <div class="table-wrap">
        <table class="user-table">
          <thead><tr><th>Pair</th><th>Direction</th><th>Entry</th><th>TP</th><th>SL</th><th>Confidence</th><th>Status</th><th>Actions</th></tr></thead>
          <tbody id="signalTableBody"><tr><td colspan="8" class="table-empty">Loading...</td></tr></tbody>
        </table>
      </div>
    </div>
  </section>

  <!-- Announcements Section -->
  <section class="section" id="sectionAnnouncements" style="display:none">
    <div class="users-panel">
      <div class="panel-header">
        <h3 class="panel-title">Announcements</h3>
        <button class="btn-primary-sm" id="addAnnounceBtn">+ New Announcement</button>
      </div>
      <div class="table-wrap">
        <table class="user-table">
          <thead><tr><th>Title</th><th>Message</th><th>Status</th><th>Created</th><th>Actions</th></tr></thead>
          <tbody id="announceTableBody"><tr><td colspan="5" class="table-empty">Loading...</td></tr></tbody>
        </table>
      </div>
    </div>
  </section>

  <!-- Live Classes Section -->
  <section class="section" id="sectionLiveClasses" style="display:none">
    <div class="users-panel">
      <div class="panel-header">
        <h3 class="panel-title">Live Classes &amp; Meetings</h3>
        <button class="btn-primary-sm" id="addLiveClassBtn">+ New Live Class</button>
      </div>
      <div class="table-wrap">
        <table class="user-table">
          <thead>
            <tr>
              <th>Title</th>
              <th>Instructor</th>
              <th>Date &amp; Time</th>
              <th>Duration</th>
              <th>Live Status</th>
              <th>Meeting Status</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody id="liveClassesTableBody">
            <tr><td colspan="7" class="table-empty">Loading live classes...</td></tr>
          </tbody>
        </table>
      </div>
    </div>
  </section>

  <!-- Bulk Notifications Section -->
  <section class="section" id="sectionBulkNotifications" style="display:none">
    <div class="email-tabs">
      <button class="email-tab active" data-tab="compose">Compose Broadcast</button>
      <button class="email-tab" data-tab="drafts">Drafts</button>
      <button class="email-tab" data-tab="history">Email History</button>
    </div>

    <!-- Live Progress Panel (hidden by default) -->
    <div class="campaign-progress-panel" id="liveCampaignProgress" style="display:none">
      <div class="progress-header">
        <div class="progress-title">Sending Campaign: <span id="progressSubject">--</span></div>
        <span class="status-dot status-dot--active" id="progressStatusBadge">Processing...</span>
      </div>
      <div class="progress-track">
        <div class="progress-fill" id="progressFill"></div>
      </div>
      <div class="progress-stats">
        <div>Sent: <span class="stat-num" id="progressStatSent">0</span></div>
        <div>Failed: <span class="stat-num" id="progressStatFailed">0</span></div>
        <div>Total: <span class="stat-num" id="progressStatTotal">0</span></div>
        <div>Remaining: <span class="stat-num" id="progressStatRemain">0</span></div>
      </div>
      <div class="progress-actions" style="margin-top:12px;display:flex;gap:10px;justify-content:flex-end;">
        <button type="button" class="btn-secondary-admin" id="campaignPauseBtn" style="padding:4px 10px;font-size:12px;">Pause</button>
        <button type="button" class="btn-secondary-admin" id="campaignResumeBtn" style="padding:4px 10px;font-size:12px;display:none;">Resume</button>
        <button type="button" class="btn-secondary-admin" id="campaignCancelBtn" style="padding:4px 10px;font-size:12px;color:var(--coral, #FF6B6B);">Cancel</button>
      </div>
    </div>

    <!-- View: Compose -->
    <div id="viewEmailCompose" class="bulk-form-panel">
      <div class="form-row">
        <div class="form-col">
          <div class="form-group-admin">
            <label>Recipient Group</label>
            <select id="bulkRecipientGroup">
              <option value="all">All Users</option>
              <option value="subscribers">Subscribers (Active Plan Holders)</option>
              <option value="premium">Premium Members</option>
              <option value="vip">VIP Members</option>
              <option value="trial">Free Trial / Non-Paying Users</option>
              <option value="expired">Expired Members</option>
              <option value="verified">Verified Users</option>
              <option value="unverified">Unverified Users</option>
              <option value="active">Active Users (Logged in within 7 days)</option>
              <option value="inactive">Inactive Users</option>
              <option value="selected">Selected Users (Custom Selection)</option>
            </select>
            <div id="selectedRecipientsInfo" style="display:none;margin-top:8px;padding:10px 12px;background:rgba(22,119,255,.08);border:1px solid rgba(22,119,255,.2);border-radius:8px;font-size:.82rem;color:var(--teal);align-items:center;justify-content:space-between;gap:8px;">
              <span id="selectedRecipientsText">0 recipients selected</span>
              <button type="button" id="selectedRecipientsEdit" style="background:none;border:none;color:var(--gold);cursor:pointer;font-size:.82rem;text-decoration:underline;padding:0;">Edit selection</button>
            </div>
          </div>
        </div>
        <div class="form-col">
          <div class="form-group-admin">
            <label>Schedule Dispatch (Optional)</label>
            <input type="datetime-local" id="bulkScheduleDate">
          </div>
        </div>
      </div>

      <div class="form-group-admin">
        <label>Subject line</label>
        <input type="text" id="bulkSubject" placeholder="e.g. Important Market Update & New Signal Release" required>
      </div>

      <div class="form-group-admin">
        <label>Message Content</label>
        <div class="editor-toolbar">
          <button type="button" class="editor-btn" data-cmd="bold"><b>B</b></button>
          <button type="button" class="editor-btn" data-cmd="italic"><i>I</i></button>
          <button type="button" class="editor-btn" data-cmd="underline"><u>U</u></button>
          <button type="button" class="editor-btn" data-cmd="insertUnorderedList">&bull; List</button>
          <button type="button" class="editor-btn" data-cmd="insertOrderedList">1. List</button>
          <button type="button" class="editor-btn" data-cmd="createLink">&link; Link</button>
          <button type="button" class="editor-btn" data-cmd="insertImage">&img; Image</button>
          <button type="button" class="editor-btn" data-cmd="justifyLeft">Left</button>
          <button type="button" class="editor-btn" data-cmd="justifyCenter">Center</button>
          <button type="button" class="editor-btn" id="editorInsertEmojiBtn" title="Insert Emoji">😊 Emoji</button>
          <button type="button" class="editor-btn" id="editorInsertTableBtn" title="Insert Table">📊 Table</button>
        </div>
        <div class="editor-content" id="bulkEditor" contenteditable="true" placeholder="Compose your email broadcast here..."></div>

        <div class="tags-legend">
          <span class="tags-label">Dynamic Tags:</span>
          <span class="tag-badge" data-tag="{{firstName}}">{{firstName}}</span>
          <span class="tag-badge" data-tag="{{lastName}}">{{lastName}}</span>
          <span class="tag-badge" data-tag="{{email}}">{{email}}</span>
          <span class="tag-badge" data-tag="{{username}}">{{username}}</span>
          <span class="tag-badge" data-tag="{{registrationDate}}">{{registrationDate}}</span>
        </div>
      </div>

      <div class="bulk-actions">
        <button type="button" class="btn-secondary-admin" id="bulkPreviewBtn">Preview Email</button>
        <button type="button" class="btn-secondary-admin" id="bulkSaveDraftBtn">Save Draft</button>
        <button type="button" class="btn-primary-admin" id="bulkSendBtn">Send Broadcast</button>
      </div>
    </div>

    <!-- View: Drafts -->
    <div id="viewEmailDrafts" class="users-panel" style="display:none">
      <div class="table-wrap">
        <table class="user-table">
          <thead><tr><th>Subject</th><th>Recipient Group</th><th>Last Updated</th><th>Actions</th></tr></thead>
          <tbody id="draftsTableBody"><tr><td colspan="4" class="table-empty">Loading drafts...</td></tr></tbody>
        </table>
      </div>
    </div>

    <!-- View: History -->
    <div id="viewEmailHistory" class="users-panel" style="display:none">
      <div class="table-wrap">
        <table class="user-table">
          <thead><tr><th>Subject</th><th>Group</th><th>Delivered / Total</th><th>Status</th><th>Date</th><th>Actions</th></tr></thead>
          <tbody id="historyTableBody"><tr><td colspan="6" class="table-empty">Loading email history...</td></tr></tbody>
        </table>
      </div>
    </div>
  </section>

  <!-- Registered Contacts Section -->
  <section class="section" id="sectionRegisteredContacts" style="display:none">
    <!-- Summary Stat Cards -->
    <div class="stats-grid" style="grid-template-columns:repeat(5,1fr);gap:14px;margin-bottom:20px;">
      <div class="stat-card" style="padding:16px 14px;">
        <div class="stat-icon"><svg viewBox="0 0 24 24"><path d="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 00-3-3.87"/><path d="M16 3.13a4 4 0 010 7.75"/></svg></div>
        <div class="stat-info"><div class="stat-value" id="statContactsTotal">--</div><div class="stat-label">Total Users</div></div>
      </div>
      <div class="stat-card" style="padding:16px 14px;">
        <div class="stat-icon stat-icon--teal"><svg viewBox="0 0 24 24"><polyline points="20 6 9 17 4 12"/></svg></div>
        <div class="stat-info"><div class="stat-value" id="statContactsVerified">--</div><div class="stat-label">Verified</div></div>
      </div>
      <div class="stat-card" style="padding:16px 14px;">
        <div class="stat-icon stat-icon--gold"><svg viewBox="0 0 24 24"><path d="M22 16.92v3a2 2 0 01-2.18 2 19.79 19.79 0 01-8.63-3.07 19.5 19.5 0 01-6-6 19.79 19.79 0 01-3.07-8.67A2 2 0 014.11 2h3a2 2 0 012 1.72 12.84 12.84 0 00.7 2.81 2 2 0 01-.45 2.11L8.09 9.91a16 16 0 006 6l1.27-1.27a2 2 0 012.11-.45 12.84 12.84 0 002.81.7A2 2 0 0122 16.92z"/></svg></div>
        <div class="stat-info"><div class="stat-value" id="statContactsPhone">--</div><div class="stat-label">With Phone</div></div>
      </div>
      <div class="stat-card" style="padding:16px 14px;">
        <div class="stat-icon"><svg viewBox="0 0 24 24"><path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"/><polyline points="22,6 12,13 2,6"/></svg></div>
        <div class="stat-info"><div class="stat-value" id="statContactsEmail">--</div><div class="stat-label">With Email</div></div>
      </div>
      <div class="stat-card" style="padding:16px 14px;">
        <div class="stat-icon stat-icon--coral"><svg viewBox="0 0 24 24"><polyline points="23 6 13.5 15.5 8.5 10.5 1 18"/></svg></div>
        <div class="stat-info"><div class="stat-value" id="statContactsToday">--</div><div class="stat-label">New Today</div></div>
      </div>
    </div>

    <!-- Filter Bar -->
    <div class="contacts-filter-bar">
      <div class="contacts-filter-group">
        <div class="search-box">
          <svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
          <input type="text" id="contactsSearchInput" placeholder="Search name, email, phone..." autocomplete="off">
        </div>
        <select class="filter-select" id="contactsFilterVerif">
          <option value="all">Verification: All</option>
          <option value="verified">Verified Only</option>
          <option value="unverified">Unverified Only</option>
        </select>
        <select class="filter-select" id="contactsFilterStatus">
          <option value="all">Status: All</option>
          <option value="active">Active Only</option>
          <option value="inactive">Inactive Only</option>
          <option value="banned">Banned Only</option>
        </select>
        <input type="date" class="filter-input" id="contactsFilterDateFrom" title="From Date">
        <input type="date" class="filter-input" id="contactsFilterDateTo" title="To Date">
      </div>

      <div style="display:flex;gap:10px;">
        <button class="btn-secondary-admin" id="contactsAuditBtn">Audit Logs</button>
        <button class="btn-primary-admin" id="contactsTriggerExportBtn">Export Directory</button>
      </div>
    </div>

    <!-- Floating Bulk Selection Bar -->
    <div class="bulk-selection-bar" id="contactsBulkBar" style="display:none">
      <span class="bulk-count" id="contactsBulkCount">0 Users Selected</span>
      <button class="btn-primary-admin" id="contactsBulkExportBtn">Export Selected Contacts</button>
    </div>

    <!-- Main Contacts Data Table -->
    <div class="users-panel">
      <div class="table-wrap">
        <table class="user-table">
          <thead>
            <tr>
              <th class="chk-col"><input type="checkbox" id="contactsMasterChk" class="user-chk"></th>
              <th>Full Name</th>
              <th>Username</th>
              <th>Email Address</th>
              <th>Phone Number</th>
              <th>Country</th>
              <th>Registration Date</th>
              <th>Verification</th>
              <th>Status</th>
              <th>Quick Actions</th>
            </tr>
          </thead>
          <tbody id="contactsTableBody">
            <tr><td colspan="10" class="table-empty">Loading registered contacts...</td></tr>
          </tbody>
        </table>
      </div>
      <div class="table-footer">
        <span class="table-count" id="contactsShowingCount">Showing 0 users</span>
        <div class="pagination" id="contactsPagination"></div>
      </div>
    </div>
  </section>

  <!-- AI Knowledge Base Section -->
  <section class="section" id="sectionAiKnowledge" style="display:none">
    <div class="contacts-filter-bar">
      <div class="contacts-filter-group">
        <select class="filter-select" id="aiKbCategoryFilter">
          <option value="all">Category: All</option>
          <option value="general">General & Platform</option>
          <option value="company">Company Info</option>
          <option value="account">Account & Registration</option>
          <option value="payments">Deposits & Withdrawals</option>
          <option value="plans">Membership Tiers</option>
          <option value="trading_concepts">Trading Concepts (SMC / ICT)</option>
          <option value="contact">Contact & Escalation</option>
        </select>
      </div>
      <button class="btn-primary-admin" id="aiAddKbBtn">+ Add Knowledge Entry</button>
    </div>

    <div class="users-panel">
      <div class="table-wrap">
        <table class="user-table">
          <thead>
            <tr>
              <th>Category</th>
              <th>Question / Topic</th>
              <th>Answer Preview</th>
              <th>Keywords</th>
              <th>Status</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody id="aiKnowledgeTableBody">
            <tr><td colspan="6" class="table-empty">Loading Knowledge Base entries...</td></tr>
          </tbody>
        </table>
      </div>
    </div>
  </section>

  <!-- AI Settings Section -->
  <section class="section" id="sectionAiSettings" style="display:none">
    <div class="users-panel" style="max-width:820px;padding:24px;">
      <h3 style="color:var(--gold);margin-bottom:20px;font-size:1.2rem;">AI Assistant Configuration & Personality</h3>
      <form id="aiSettingsForm">
        <div class="form-group-admin" style="display:flex;align-items:center;gap:10px;margin-bottom:20px;">
          <input type="checkbox" id="aiSetEnabled" class="user-chk" style="width:20px;height:20px;" checked>
          <label for="aiSetEnabled" style="margin:0;font-size:1rem;font-weight:600;color:var(--ink);">Enable Floating AI Support Assistant</label>
        </div>

        <div class="form-group-admin">
          <label>Welcome Greeting Message</label>
          <textarea id="aiSetWelcomeMsg" rows="2" required></textarea>
        </div>

        <div class="form-group-admin">
          <label>Suggested Quick Questions (One per line)</label>
          <textarea id="aiSetSuggestedQ" rows="4"></textarea>
        </div>

        <div class="form-row">
          <div class="form-col">
            <div class="form-group-admin">
              <label>AI Personality Guidelines</label>
              <input type="text" id="aiSetPersonality" placeholder="educational, professional, friendly">
            </div>
          </div>
          <div class="form-col">
            <div class="form-group-admin">
              <label>Support Hours</label>
              <input type="text" id="aiSetOfficeHours" placeholder="24/7 Mon-Sun (EAT)">
            </div>
          </div>
        </div>

        <div class="form-group-admin">
          <label>Off-Topic Fallback Message (Domain Guard)</label>
          <textarea id="aiSetFallbackMsg" rows="2" required></textarea>
        </div>

        <div class="form-group-admin">
          <label>WhatsApp Escalation Prompt Message</label>
          <textarea id="aiSetEscalationMsg" rows="2" required></textarea>
        </div>

        <div class="form-group-admin">
          <label>Official WhatsApp Support Link</label>
          <input type="text" id="aiSetWhatsappUrl" required>
        </div>

        <div style="margin-top:24px;">
          <button type="submit" class="btn-primary-admin">Save AI Configuration</button>
        </div>
      </form>
    </div>
  </section>

  <!-- AI Conversations Section -->
  <section class="section" id="sectionAiConversations" style="display:none">
    <div class="contacts-filter-bar">
      <div class="contacts-filter-group">
        <div class="search-box">
          <svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
          <input type="text" id="aiLogsSearchInput" placeholder="Search user ID, message, session..." autocomplete="off">
        </div>
        <select class="filter-select" id="aiLogsEscalatedFilter">
          <option value="all">Escalated: All</option>
          <option value="yes">WhatsApp Escalated Only</option>
          <option value="no">AI Handled Only</option>
        </select>
      </div>

      <button class="btn-primary-admin" id="aiLogsExportBtn">Export Conversation Logs (.csv)</button>
    </div>

    <div class="users-panel">
      <div class="table-wrap">
        <table class="user-table">
          <thead>
            <tr>
              <th>Session ID</th>
              <th>User ID</th>
              <th>User Message</th>
              <th>AI Response</th>
              <th>Status</th>
              <th>IP Address</th>
              <th>Timestamp</th>
            </tr>
          </thead>
          <tbody id="aiLogsTableBody">
            <tr><td colspan="7" class="table-empty">Loading conversation logs...</td></tr>
          </tbody>
        </table>
      </div>
    </div>
  </section>

  <!-- Site Content Section -->
  <section class="section" id="sectionContent" style="display:none">
    <div class="users-panel">
      <div class="panel-header">
        <h3 class="panel-title">Edit Site Content</h3>
        <button class="btn-primary-sm" id="saveContentBtn">Save Changes</button>
      </div>
      <div class="content-editor" id="contentEditor">
        <div class="content-loading">Loading content...</div>
      </div>
    </div>
  </section>

  <!-- Administrator Management Section -->
  <section class="section" id="sectionAdministrators" style="display:none">
    <div class="users-panel">
      <div class="panel-header" style="flex-wrap: wrap; gap: 12px;">
        <div>
          <h3 class="panel-title" style="display:flex;align-items:center;gap:8px;">
            <span>Administrator Management</span>
            <span class="live-pill" style="font-size:0.7rem;"><span class="live-dot animate-pulse"></span>SUPER ADMIN</span>
          </h3>
          <p style="font-size:0.8rem;color:var(--ink-dim);margin-top:4px;">Manage platform administrators, credentials, access levels, and security governance</p>
        </div>
        <div class="panel-tools" style="flex-wrap: wrap; gap: 8px;">
          <div class="search-box">
            <svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
            <input type="text" id="adminSearchInput" placeholder="Search administrators...">
          </div>
          <button class="btn-primary-sm" id="btnOpenGrantAdminModal" style="display:flex;align-items:center;gap:6px;">
            <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2"><path d="M16 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2"/><circle cx="8.5" cy="7" r="4"/><line x1="20" y1="8" x2="20" y2="14"/><line x1="23" y1="11" x2="17" y2="11"/></svg>
            <span>Grant Admin Role</span>
          </button>
        </div>
      </div>
      <div class="table-wrap table-responsive" style="margin-top: 14px;">
        <table class="users-table">
          <thead>
            <tr>
              <th>Administrator</th>
              <th>Email</th>
              <th>Role Level</th>
              <th>Access Status</th>
              <th>Security Level</th>
              <th>Appointed</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody id="adminsTableBody">
            <tr><td colspan="7" class="table-empty">Loading administrator profiles...</td></tr>
          </tbody>
        </table>
      </div>
    </div>
  </section>

  <!-- Roles & Permissions Section -->
  <section class="section" id="sectionRolesPermissions" style="display:none">
    <div class="users-panel">
      <div class="panel-header">
        <div>
          <h3 class="panel-title" style="display:flex;align-items:center;gap:8px;">
            <span>Roles & Permissions (RBAC Matrix)</span>
            <span class="live-pill" style="font-size:0.7rem;"><span class="live-dot animate-pulse"></span>ACTIVE RBAC</span>
          </h3>
          <p style="font-size:0.8rem;color:var(--ink-dim);margin-top:4px;">Authoritative Role-Based Access Control and capability entitlement framework</p>
        </div>
      </div>
      
      <!-- Role Cards Hierarchy -->
      <div class="stats-grid" style="margin-top: 16px;">
        <div class="stat-card" style="border-left: 3px solid var(--gold);">
          <div class="stat-card-header">
            <span class="stat-label">Super Administrator</span>
            <div class="stat-icon stat-icon--gold"><svg viewBox="0 0 24 24"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg></div>
          </div>
          <div class="stat-info">
            <div class="stat-value" style="font-size:1.15rem;">Full Governance</div>
            <div class="stat-subtext">Unrestricted system, DB, financial & security control</div>
          </div>
        </div>
        <div class="stat-card" style="border-left: 3px solid var(--blue);">
          <div class="stat-card-header">
            <span class="stat-label">Administrator</span>
            <div class="stat-icon stat-icon--blue"><svg viewBox="0 0 24 24"><path d="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2"/><circle cx="9" cy="7" r="4"/></svg></div>
          </div>
          <div class="stat-info">
            <div class="stat-value" style="font-size:1.15rem;">Operational Mgmt</div>
            <div class="stat-subtext">Users, subscriptions, KYC review, signals & content</div>
          </div>
        </div>
        <div class="stat-card" style="border-left: 3px solid var(--coral);">
          <div class="stat-card-header">
            <span class="stat-label">Compliance / AML Officer</span>
            <div class="stat-icon stat-icon--coral"><svg viewBox="0 0 24 24"><path d="M9 11l3 3L22 4"/><path d="M21 12v7a2 2 0 01-2 2H5a2 2 0 01-2-2V5a2 2 0 012-2h11"/></svg></div>
          </div>
          <div class="stat-info">
            <div class="stat-value" style="font-size:1.15rem;">Verification & Risk</div>
            <div class="stat-subtext">KYC document verification, sanctions & audit trail</div>
          </div>
        </div>
        <div class="stat-card" style="border-left: 3px solid var(--teal);">
          <div class="stat-card-header">
            <span class="stat-label">Trader / Client</span>
            <div class="stat-icon stat-icon--teal"><svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/></svg></div>
          </div>
          <div class="stat-info">
            <div class="stat-value" style="font-size:1.15rem;">Platform Access</div>
            <div class="stat-subtext">Dashboard, MT5 terminal bridge, signals & analytics</div>
          </div>
        </div>
      </div>

      <!-- Permission Matrix Table -->
      <div style="margin-top: 24px;">
        <h4 style="font-size: 0.95rem; font-weight: 600; color: var(--ink); margin-bottom: 12px;">System Capabilities & Entitlements Matrix</h4>
        <div class="table-wrap table-responsive">
          <table class="users-table">
            <thead>
              <tr>
                <th>Module / Functional Domain</th>
                <th>Super Administrator</th>
                <th>Administrator</th>
                <th>Compliance Officer</th>
                <th>Support Specialist</th>
                <th>Trader Client</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td data-label="Module"><strong>User Lifecycle (Create, Suspend, Ban, Delete)</strong></td>
                <td data-label="Super Admin"><span class="badge badge-success">Full Access</span></td>
                <td data-label="Admin"><span class="badge badge-success">Suspend / Reinstate</span></td>
                <td data-label="Compliance"><span class="badge badge-warning">Flag Only</span></td>
                <td data-label="Support"><span class="badge badge-secondary">Read-Only</span></td>
                <td data-label="Trader"><span class="badge badge-danger">Restricted</span></td>
              </tr>
              <tr>
                <td data-label="Module"><strong>Financial & Payment Reconciliations</strong></td>
                <td data-label="Super Admin"><span class="badge badge-success">Full Access</span></td>
                <td data-label="Admin"><span class="badge badge-success">View & Reconcile</span></td>
                <td data-label="Compliance"><span class="badge badge-secondary">Audit View</span></td>
                <td data-label="Support"><span class="badge badge-secondary">Receipt Lookup</span></td>
                <td data-label="Trader"><span class="badge badge-secondary">Personal Invoices</span></td>
              </tr>
              <tr>
                <td data-label="Module"><strong>Subscriptions & Elite Grants</strong></td>
                <td data-label="Super Admin"><span class="badge badge-success">Full Access</span></td>
                <td data-label="Admin"><span class="badge badge-success">Grant & Revoke</span></td>
                <td data-label="Compliance"><span class="badge badge-secondary">Read-Only</span></td>
                <td data-label="Support"><span class="badge badge-secondary">Read-Only</span></td>
                <td data-label="Trader"><span class="badge badge-secondary">Subscribe / Renew</span></td>
              </tr>
              <tr>
                <td data-label="Module"><strong>KYC Document Approvals & Rejections</strong></td>
                <td data-label="Super Admin"><span class="badge badge-success">Full Override</span></td>
                <td data-label="Admin"><span class="badge badge-success">Review & Decide</span></td>
                <td data-label="Compliance"><span class="badge badge-success">Primary Authority</span></td>
                <td data-label="Support"><span class="badge badge-danger">Restricted</span></td>
                <td data-label="Trader"><span class="badge badge-secondary">Upload Own Docs</span></td>
              </tr>
              <tr>
                <td data-label="Module"><strong>Content, Articles & Market Signals</strong></td>
                <td data-label="Super Admin"><span class="badge badge-success">Full Access</span></td>
                <td data-label="Admin"><span class="badge badge-success">Publish & Edit</span></td>
                <td data-label="Compliance"><span class="badge badge-secondary">Read-Only</span></td>
                <td data-label="Support"><span class="badge badge-secondary">Read-Only</span></td>
                <td data-label="Trader"><span class="badge badge-secondary">Read-Only Feed</span></td>
              </tr>
              <tr>
                <td data-label="Module"><strong>AI Bot Engine & Knowledge Base</strong></td>
                <td data-label="Super Admin"><span class="badge badge-success">Full Tuning</span></td>
                <td data-label="Admin"><span class="badge badge-success">Update KB</span></td>
                <td data-label="Compliance"><span class="badge badge-secondary">Audit Logs</span></td>
                <td data-label="Support"><span class="badge badge-secondary">View Sessions</span></td>
                <td data-label="Trader"><span class="badge badge-secondary">Interact with AI</span></td>
              </tr>
              <tr>
                <td data-label="Module"><strong>Administrator Governance & Role Assignment</strong></td>
                <td data-label="Super Admin"><span class="badge badge-success">Sole Authority</span></td>
                <td data-label="Admin"><span class="badge badge-danger">Restricted</span></td>
                <td data-label="Compliance"><span class="badge badge-danger">Restricted</span></td>
                <td data-label="Support"><span class="badge badge-danger">Restricted</span></td>
                <td data-label="Trader"><span class="badge badge-danger">Restricted</span></td>
              </tr>
              <tr>
                <td data-label="Module"><strong>Security Policies & System Audit Logs</strong></td>
                <td data-label="Super Admin"><span class="badge badge-success">Full Access</span></td>
                <td data-label="Admin"><span class="badge badge-secondary">Read-Only</span></td>
                <td data-label="Compliance"><span class="badge badge-success">Audit Inspection</span></td>
                <td data-label="Support"><span class="badge badge-danger">Restricted</span></td>
                <td data-label="Trader"><span class="badge badge-danger">Restricted</span></td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  </section>

  <!-- Audit Logs Section -->
  <section class="section" id="sectionAuditLogs" style="display:none">
    <div class="users-panel">
      <div class="panel-header" style="flex-wrap: wrap; gap: 12px;">
        <div>
          <h3 class="panel-title" style="display:flex;align-items:center;gap:8px;">
            <span>System & Administrative Audit Logs</span>
            <span class="live-pill" style="font-size:0.7rem;"><span class="live-dot animate-pulse"></span>IMMUTABLE</span>
          </h3>
          <p style="font-size:0.8rem;color:var(--ink-dim);margin-top:4px;">Immutable event records capturing administrator interventions, device pairings, and security transitions</p>
        </div>
        <div class="panel-tools" style="flex-wrap: wrap; gap: 8px;">
          <div class="search-box">
            <svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
            <input type="text" id="auditSearchInput" placeholder="Filter by action, user, IP...">
          </div>
          <select id="auditCategoryFilter" class="filter-select" style="height:36px;padding:0 10px;border-radius:8px;border:1px solid var(--hairline);background:var(--panel-raised);color:var(--ink);font-size:0.85rem;">
            <option value="all">All Categories</option>
            <option value="admin">Administrator Actions</option>
            <option value="bridge">MT5 Bridge & Devices</option>
            <option value="auth">Authentication & Access</option>
            <option value="financial">Payments & Subscriptions</option>
          </select>
          <button class="btn-primary-sm" id="btnRefreshAuditLogs" style="display:flex;align-items:center;gap:6px;">
            <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2"><polyline points="23 4 23 10 17 10"/><polyline points="1 20 1 14 7 14"/><path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15"/></svg>
            <span>Refresh</span>
          </button>
        </div>
      </div>
      <div class="table-wrap table-responsive" style="margin-top: 14px;">
        <table class="users-table">
          <thead>
            <tr>
              <th>Timestamp</th>
              <th>Category</th>
              <th>Action Event</th>
              <th>Actor</th>
              <th>Target Entity</th>
              <th>IP Address</th>
              <th>Details</th>
            </tr>
          </thead>
          <tbody id="auditLogsMasterBody">
            <tr><td colspan="7" class="table-empty">Loading audit trail entries...</td></tr>
          </tbody>
        </table>
      </div>
      <div class="pagination" id="auditMasterPagination" style="margin-top: 16px;"></div>
    </div>
  </section>

  <!-- Admin Settings Section -->
  <section class="section" id="sectionAdminSettings" style="display:none">
    <div class="users-panel">
      <div class="panel-header">
        <div>
          <h3 class="panel-title" style="display:flex;align-items:center;gap:8px;">
            <span>Admin Security & Platform Settings</span>
            <span class="live-pill" style="font-size:0.7rem;"><span class="live-dot animate-pulse"></span>SECURITY</span>
          </h3>
          <p style="font-size:0.8rem;color:var(--ink-dim);margin-top:4px;">Global operational parameters, session timeouts, compliance flags, and security controls</p>
        </div>
        <button class="btn-primary-sm" id="btnSaveAdminSettings" style="display:flex;align-items:center;gap:6px;">
          <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2"><path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z"></path><polyline points="17 21 17 13 7 13 7 21"></polyline><polyline points="7 3 7 8 15 8"></polyline></svg>
          <span>Save Configuration</span>
        </button>
      </div>

      <div style="display:grid;grid-template-columns:repeat(auto-fit, minmax(320px, 1fr));gap:20px;margin-top:20px;">
        <!-- Card 1: Security & Session Controls -->
        <div class="stat-card" style="display:block;padding:20px;">
          <h4 style="font-size:0.95rem;font-weight:600;color:var(--gold);margin-bottom:14px;display:flex;align-items:center;gap:8px;">
            <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="11" width="18" height="11" rx="2" ry="2"></rect><path d="M7 11V7a5 5 0 0 1 10 0v4"></path></svg>
            <span>Authentication & Session Policy</span>
          </h4>
          <div style="margin-bottom:14px;">
            <label style="display:block;font-size:0.8rem;color:var(--ink-dim);margin-bottom:6px;">Admin Inactivity Session Timeout</label>
            <select id="cfgSessionTimeout" style="width:100%;height:38px;padding:0 12px;border-radius:8px;border:1px solid var(--hairline);background:var(--panel-raised);color:var(--ink);font-size:0.85rem;">
              <option value="15">15 Minutes (High Security)</option>
              <option value="30">30 Minutes</option>
              <option value="60" selected>60 Minutes (Standard)</option>
              <option value="120">2 Hours</option>
              <option value="480">8 Hours</option>
            </select>
          </div>
          <div style="margin-bottom:14px;">
            <label style="display:flex;align-items:center;gap:10px;cursor:pointer;font-size:0.85rem;color:var(--ink);">
              <input type="checkbox" id="cfgEnforce2fa" checked style="accent-color:var(--blue);width:16px;height:16px;">
              <span>Enforce Two-Factor Authentication for Super Admins</span>
            </label>
            <p style="font-size:0.75rem;color:var(--ink-dim);margin-left:26px;margin-top:2px;">Requires verified email OTP verification on unrecognized devices</p>
          </div>
          <div>
            <label style="display:block;font-size:0.8rem;color:var(--ink-dim);margin-bottom:6px;">Max Failed Login Attempts Before Lockout</label>
            <select id="cfgMaxLoginAttempts" style="width:100%;height:38px;padding:0 12px;border-radius:8px;border:1px solid var(--hairline);background:var(--panel-raised);color:var(--ink);font-size:0.85rem;">
              <option value="3">3 Attempts (Aggressive)</option>
              <option value="5" selected>5 Attempts (Recommended)</option>
              <option value="10">10 Attempts</option>
            </select>
          </div>
        </div>

        <!-- Card 2: Compliance & Risk Controls -->
        <div class="stat-card" style="display:block;padding:20px;">
          <h4 style="font-size:0.95rem;font-weight:600;color:var(--teal);margin-bottom:14px;display:flex;align-items:center;gap:8px;">
            <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"></path></svg>
            <span>KYC & Risk Guardian Rules</span>
          </h4>
          <div style="margin-bottom:14px;">
            <label style="display:flex;align-items:center;gap:10px;cursor:pointer;font-size:0.85rem;color:var(--ink);">
              <input type="checkbox" id="cfgRequireKycForBridge" checked style="accent-color:var(--teal);width:16px;height:16px;">
              <span>Require Approved KYC for MT5 Bridge Pairing</span>
            </label>
            <p style="font-size:0.75rem;color:var(--ink-dim);margin-left:26px;margin-top:2px;">Traders must complete identity verification before automated execution</p>
          </div>
          <div style="margin-bottom:14px;">
            <label style="display:flex;align-items:center;gap:10px;cursor:pointer;font-size:0.85rem;color:var(--ink);">
              <input type="checkbox" id="cfgAutoExpireKyc" checked style="accent-color:var(--teal);width:16px;height:16px;">
              <span>Auto-Expire Stale Incomplete KYC after 30 Days</span>
            </label>
            <p style="font-size:0.75rem;color:var(--ink-dim);margin-left:26px;margin-top:2px;">Flags abandoned identity sessions to prevent pending queue backlog</p>
          </div>
          <div>
            <label style="display:flex;align-items:center;gap:10px;cursor:pointer;font-size:0.85rem;color:var(--ink);">
              <input type="checkbox" id="cfgStrictAmlGeo" checked style="accent-color:var(--teal);width:16px;height:16px;">
              <span>Strict AML Country Sanction Cross-Check</span>
            </label>
            <p style="font-size:0.75rem;color:var(--ink-dim);margin-left:26px;margin-top:2px;">Blocks signups originating from FATF restricted jurisdictions</p>
          </div>
        </div>

        <!-- Card 3: Platform Operations & Maintenance Mode -->
        <div class="stat-card" style="display:block;padding:20px;">
          <h4 style="font-size:0.95rem;font-weight:600;color:var(--coral);margin-bottom:14px;display:flex;align-items:center;gap:8px;">
            <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"></circle><line x1="4.93" y1="4.93" x2="19.07" y2="19.07"></line></svg>
            <span>Platform Maintenance Mode</span>
          </h4>
          <div style="margin-bottom:14px;">
            <label style="display:flex;align-items:center;gap:10px;cursor:pointer;font-size:0.85rem;color:var(--ink);font-weight:600;">
              <input type="checkbox" id="cfgMaintenanceMode" style="accent-color:var(--coral);width:16px;height:16px;">
              <span>Activate Platform Maintenance Mode</span>
            </label>
            <p style="font-size:0.75rem;color:var(--coral);margin-left:26px;margin-top:2px;">When active, public portal shows maintenance notice while admin portal remains accessible</p>
          </div>
          <div>
            <label style="display:block;font-size:0.8rem;color:var(--ink-dim);margin-bottom:6px;">Broadcast Emergency Banner Message</label>
            <textarea id="cfgBroadcastNotice" rows="2" placeholder="Optional system notification displayed across user dashboard header..." style="width:100%;padding:10px;border-radius:8px;border:1px solid var(--hairline);background:var(--panel-raised);color:var(--ink);font-size:0.85rem;resize:vertical;"></textarea>
          </div>
        </div>

        <!-- Card 4: Database & Infrastructure Diagnostics -->
        <div class="stat-card" style="display:block;padding:20px;">
          <h4 style="font-size:0.95rem;font-weight:600;color:var(--blue);margin-bottom:14px;display:flex;align-items:center;gap:8px;">
            <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2"><rect x="2" y="2" width="20" height="8" rx="2" ry="2"></rect><rect x="2" y="14" width="20" height="8" rx="2" ry="2"></rect><line x1="6" y1="6" x2="6.01" y2="6"></line><line x1="6" y1="18" x2="6.01" y2="18"></line></svg>
            <span>Environment & Supabase Diagnostics</span>
          </h4>
          <div style="font-size:0.82rem;display:flex;flex-direction:column;gap:8px;">
            <div style="display:flex;justify-content:space-between;border-bottom:1px solid var(--hairline);padding-bottom:6px;">
              <span style="color:var(--ink-dim);">Supabase Project URL:</span>
              <span style="color:var(--ink);font-family:var(--font-mono);font-size:0.75rem;">rmnudqejyrrklltodiaf.supabase.co</span>
            </div>
            <div style="display:flex;justify-content:space-between;border-bottom:1px solid var(--hairline);padding-bottom:6px;">
              <span style="color:var(--ink-dim);">Database Connection:</span>
              <span style="color:var(--teal);font-weight:600;display:flex;align-items:center;gap:4px;"><span class="live-dot animate-pulse"></span> ONLINE (REST v1)</span>
            </div>
            <div style="display:flex;justify-content:space-between;border-bottom:1px solid var(--hairline);padding-bottom:6px;">
              <span style="color:var(--ink-dim);">Active Super Admins:</span>
              <span style="color:var(--gold);font-weight:600;">bonfacewana3072@gmail.com, gackstoneb@gmail.com</span>
            </div>
            <div style="display:flex;justify-content:space-between;">
              <span style="color:var(--ink-dim);">App Version:</span>
              <span style="color:var(--ink);font-family:var(--font-mono);">BM Forex Hub Admin v2.0.0</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  </section>

  <!-- Grant / Assign Admin Role Modal -->
  <div class="modal-overlay" id="modalGrantAdmin">
    <div class="modal" style="max-width:500px;">
      <button class="modal-close" id="modalGrantAdminClose">&times;</button>
      <h3 class="modal-title" style="color:var(--gold);display:flex;align-items:center;gap:8px;">
        <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"></path></svg>
        <span>Grant Administrator Access</span>
      </h3>
      <p style="font-size:0.8rem;color:var(--ink-dim);margin-top:6px;">Assign administrator or super administrator governance privileges to an existing registered user account.</p>
      <form id="formGrantAdmin" style="margin-top:16px;">
        <div class="form-group-admin">
          <label>Target User Email or UUID</label>
          <input type="text" id="grantAdminEmail" placeholder="e.g. trader@bmforexhub.exchange" required style="width:100%;height:38px;padding:0 12px;border-radius:8px;border:1px solid var(--hairline);background:var(--panel-raised);color:var(--ink);">
        </div>
        <div class="form-group-admin" style="margin-top:14px;">
          <label>Administrator Role Tier</label>
          <select id="grantAdminRole" style="width:100%;height:38px;padding:0 12px;border-radius:8px;border:1px solid var(--hairline);background:var(--panel-raised);color:var(--ink);">
            <option value="admin">Administrator (User, Subscription & Content Management)</option>
            <option value="super_admin">Super Administrator (Full System & Security Governance)</option>
          </select>
        </div>
        <div class="form-group-admin" style="margin-top:14px;">
          <label>Mandatory Audit Trail Reason</label>
          <input type="text" id="grantAdminReason" placeholder="e.g. Appointed as Operations Lead" required style="width:100%;height:38px;padding:0 12px;border-radius:8px;border:1px solid var(--hairline);background:var(--panel-raised);color:var(--ink);">
        </div>
        <div style="display:flex;justify-content:flex-end;gap:10px;margin-top:20px;">
          <button type="button" class="btn-primary-sm" id="btnCancelGrantAdmin" style="background:var(--panel-raised);border:1px solid var(--hairline);color:var(--ink);">Cancel</button>
          <button type="submit" class="btn-primary-sm" id="btnSubmitGrantAdmin">Confirm & Grant Access</button>
        </div>
      </form>
    </div>
  </div>

  <!-- Add/Edit Knowledge Base Modal -->
  <div class="modal-overlay" id="aiKbModal">
    <div class="modal" style="max-width:550px;">
      <button class="modal-close" id="aiKbModalClose">&times;</button>
      <h3 class="modal-title" id="aiKbModalTitle" style="color:var(--gold);">Add Knowledge Base Entry</h3>
      <form id="aiKbForm" style="margin-top:16px;">
        <input type="hidden" id="aiKbId">

        <div class="form-group-admin">
          <label>Category</label>
          <select id="aiKbCategory">
            <option value="general">General & Platform</option>
            <option value="company">Company Info</option>
            <option value="account">Account & Registration</option>
            <option value="payments">Deposits & Withdrawals</option>
            <option value="plans">Membership Tiers</option>
            <option value="trading_concepts">Trading Concepts (SMC / ICT)</option>
            <option value="contact">Contact & Escalation</option>
          </select>
        </div>

        <div class="form-group-admin">
          <label>Question / Topic Header</label>
          <input type="text" id="aiKbQuestion" placeholder="e.g. What is an Order Block?" required>
        </div>

        <div class="form-group-admin">
          <label>Detailed Answer / AI Response</label>
          <textarea id="aiKbAnswer" rows="4" placeholder="Enter full accurate explanation..." required></textarea>
        </div>

        <div class="form-group-admin">
          <label>Keywords (Comma separated for search matching)</label>
          <input type="text" id="aiKbKeywords" placeholder="e.g. order block, ob, smc, institutional">
        </div>

        <div class="form-group-admin" style="display:flex;align-items:center;gap:8px;">
          <input type="checkbox" id="aiKbPublished" class="user-chk" checked>
          <label for="aiKbPublished" style="margin:0;">Publish immediately to live AI Assistant</label>
        </div>

        <div style="display:flex;gap:12px;justify-content:flex-end;margin-top:20px;">
          <button type="submit" class="btn-primary-admin">Save Entry</button>
        </div>
      </form>
    </div>
  </div>

  <!-- Export Preview Confirmation Modal -->
  <div class="modal-overlay" id="contactsExportModal">
    <div class="modal" style="max-width:520px;">
      <button class="modal-close" id="exportModalClose">&times;</button>
      <h3 class="modal-title" style="color:var(--gold);">Export Registered Contacts</h3>
      <p style="font-size:.88rem;color:var(--ink-muted);margin:10px 0;">
        You are preparing to export <strong id="exportRecordCount" style="color:var(--ink);">0</strong> user records.
      </p>

      <div class="form-group-admin" style="margin-top:16px;">
        <label>Export Format</label>
        <select id="exportFormatSelect">
          <option value="csv">CSV (.csv) — Standard Spreadsheet (UTF-8 BOM)</option>
          <option value="xlsx">Excel (.xlsx) — Native XML Spreadsheet</option>
        </select>
      </div>

      <label style="font-family:var(--font-mono);font-size:0.75rem;color:var(--ink-dim);text-transform:uppercase;">Included Fields</label>
      <div class="export-fields-grid">
        <label class="export-field-item"><input type="checkbox" class="export-field-chk user-chk" value="full_name" checked> Full Name</label>
        <label class="export-field-item"><input type="checkbox" class="export-field-chk user-chk" value="phone" checked> Phone Number</label>
        <label class="export-field-item"><input type="checkbox" class="export-field-chk user-chk" value="email" checked> Email Address</label>
        <label class="export-field-item"><input type="checkbox" class="export-field-chk user-chk" value="created_at" checked> Registration Date</label>
        <label class="export-field-item"><input type="checkbox" class="export-field-chk user-chk" value="verification_status" checked> Verification Status</label>
        <label class="export-field-item"><input type="checkbox" class="export-field-chk user-chk" value="account_status" checked> Account Status</label>
        <label class="export-field-item"><input type="checkbox" class="export-field-chk user-chk" value="username"> Username</label>
        <label class="export-field-item"><input type="checkbox" class="export-field-chk user-chk" value="country"> Country</label>
      </div>

      <div class="compliance-warning">
        <strong>Privacy & Compliance Notice:</strong> Exported user contact details contain sensitive personal information. Data must strictly be used for legitimate business communications (e.g. WhatsApp Community creation, official announcements) in full compliance with privacy laws and platform Terms.
      </div>

      <div style="display:flex;gap:12px;justify-content:flex-end;margin-top:20px;">
        <button type="button" class="btn-primary-admin" id="executeExportBtn">Download Export File</button>
      </div>
    </div>
  </div>

  <!-- Export Audit Logs Modal -->
  <div class="modal-overlay" id="contactsAuditModal">
    <div class="modal" style="max-width:650px;">
      <button class="modal-close" id="auditModalClose">&times;</button>
      <h3 class="modal-title">Export Audit Trail History</h3>
      <p style="font-size:.82rem;color:var(--ink-muted);margin-bottom:16px;">Log of all contact data exports performed by administrators.</p>
      <div class="table-wrap" style="max-height:380px;overflow:auto;">
        <table class="user-table">
          <thead>
            <tr>
              <th>Admin ID</th>
              <th>Format</th>
              <th>Records</th>
              <th>IP Address</th>
              <th>Date</th>
            </tr>
          </thead>
          <tbody id="auditLogsTableBody">
            <tr><td colspan="5" class="table-empty">Loading audit logs...</td></tr>
          </tbody>
        </table>
      </div>
    </div>
  </div>

  <!-- User Multi-Select Modal -->
  <div class="modal-overlay" id="selectedUsersModal">
    <div class="modal" style="max-width:550px;">
      <button class="modal-close" id="selectedModalClose">&times;</button>
      <h3 class="modal-title">Select Specific Recipients</h3>
      <input type="text" id="userMultiSearch" placeholder="Search by name, username or email&hellip;"
        style="width:100%;padding:10px 14px;margin-top:14px;background:var(--bg,#0A0E14);border:1px solid var(--hairline);border-radius:8px;color:var(--ink,#E8EDF2);font-size:.9rem;outline:none;" />
      <div style="max-height:350px;overflow-y:auto;margin-top:12px;" id="selectedUsersList">
        <div style="text-align:center;padding:20px;color:var(--ink-dim);">Loading user list...</div>
      </div>
      <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;margin-top:14px;">
        <span id="selectedCountLive" style="font-size:.85rem;color:var(--gold);">0 selected</span>
        <button type="button" class="btn-primary-admin" id="selectedDoneBtn">Done</button>
      </div>
    </div>
  </div>

  <!-- Send Confirmation Modal -->
  <div class="modal-overlay" id="bulkConfirmModal">
    <div class="modal" style="max-width:480px;text-align:center;">
      <h3 class="modal-title" style="color:var(--gold);">Confirm Broadcast Dispatch</h3>
      <p style="margin:16px 0;color:var(--ink-muted);font-size:.9rem;line-height:1.5;">
        You are about to send <strong id="confirmSubject" style="color:var(--ink);">--</strong> to 
        <strong id="confirmRecipientsCount" style="color:var(--gold);">--</strong> recipients in group 
        <strong id="confirmGroup" style="color:var(--teal);">--</strong>.
      </p>
      <div style="display:flex;gap:12px;justify-content:center;margin-top:20px;">
        <button type="button" class="btn-secondary-admin" id="confirmCancelBtn">Cancel</button>
        <button type="button" class="btn-primary-admin" id="confirmSendBtn">Proceed & Send</button>
      </div>
    </div>
  </div>

  <!-- User Detail Modal -->
  <div class="modal-overlay" id="userModal">
    <div class="modal">
      <button class="modal-close" id="modalClose">&times;</button>
      <h3 class="modal-title" id="modalUsername">User Details</h3>
      <div class="modal-body" id="modalBody"></div>
    </div>
  </div>

  <!-- Suspend User Modal -->
  <div class="modal-overlay" id="suspendUserModal">
    <div class="modal" style="max-width:480px;">
      <button class="modal-close" id="suspendModalClose">&times;</button>
      <h3 class="modal-title" style="color:#f59e0b;">Suspend User Account</h3>
      <div id="suspendModalUserInfo" style="margin-bottom:12px;font-size:0.85rem;color:var(--ink-dim, #94a3b8);"></div>
      <div style="background:rgba(245,158,11,0.1);border:1px solid rgba(245,158,11,0.3);padding:10px 12px;border-radius:6px;font-size:0.8rem;color:#f59e0b;margin-bottom:14px;">
        <strong>Security Notice:</strong> Suspending this user will immediately ban their account in Supabase Authentication and invalidate all active user sessions.
      </div>
      <form id="suspendUserForm">
        <input type="hidden" id="suspendUserId">
        <div class="form-group">
          <label>Mandatory Suspension Reason *</label>
          <textarea id="suspendReason" rows="3" placeholder="Provide audit trail reason (e.g. Suspicious login activity, AML review pending...)" required style="width:100%;box-sizing:border-box;"></textarea>
        </div>
        <div style="display:flex;gap:10px;justify-content:flex-end;margin-top:14px;">
          <button type="button" class="btn-secondary-admin" onclick="closeModal('suspendUserModal')">Cancel</button>
          <button type="submit" class="btn-primary-sm" id="suspendSubmitBtn" style="background:#f59e0b;border-color:#f59e0b;">Confirm Suspension</button>
        </div>
      </form>
    </div>
  </div>

  <!-- Delete User Modal -->
  <div class="modal-overlay" id="deleteUserModal">
    <div class="modal" style="max-width:500px;">
      <button class="modal-close" id="deleteModalClose">&times;</button>
      <h3 class="modal-title" style="color:#ef4444;">Delete User Account (GDPR Soft-Delete)</h3>
      <div id="deleteModalUserInfo" style="margin-bottom:12px;font-size:0.85rem;color:var(--ink-dim, #94a3b8);"></div>
      <div style="background:rgba(239,68,68,0.1);border:1px solid rgba(239,68,68,0.3);padding:10px 12px;border-radius:6px;font-size:0.8rem;color:#ef4444;margin-bottom:14px;">
        <strong>Financial Compliance Notice:</strong> Deleting this user purges their profile from Supabase Authentication backend while soft-deleting and anonymizing PII in the database to preserve financial transaction ledgers.
      </div>
      <form id="deleteUserForm">
        <input type="hidden" id="deleteUserId">
        <input type="hidden" id="deleteTargetEmail">
        <div class="form-group">
          <label>Type target email or "<strong style="color:#ef4444;">DELETE</strong>" to confirm *</label>
          <input type="text" id="deleteConfirmationInput" placeholder="Type email or DELETE" required style="width:100%;box-sizing:border-box;">
        </div>
        <div class="form-group">
          <label>Mandatory Deletion Reason *</label>
          <textarea id="deleteReason" rows="3" placeholder="Provide compliance audit trail reason (e.g. Account closure request, GDPR right to be forgotten...)" required style="width:100%;box-sizing:border-box;"></textarea>
        </div>
        <div style="display:flex;gap:10px;justify-content:flex-end;margin-top:14px;">
          <button type="button" class="btn-secondary-admin" onclick="closeModal('deleteUserModal')">Cancel</button>
          <button type="submit" class="btn-primary-sm" id="deleteSubmitBtn" style="background:#ef4444;border-color:#ef4444;">Confirm Soft-Delete</button>
        </div>
      </form>
    </div>
  </div>

  <!-- Add Payment Modal -->
  <div class="modal-overlay" id="paymentModal">
    <div class="modal">
      <button class="modal-close" id="payModalClose">&times;</button>
      <h3 class="modal-title">Record Payment</h3>
      <form id="paymentForm">
        <div class="form-group">
          <label>Username</label>
          <input type="text" id="payFormUsername" required>
        </div>
        <div class="form-group">
          <label>Plan</label>
          <select id="payFormPlan" required>
            <option value="Copy Trading Integration">Copy Trading Integration ($249)</option>
            <option value="Grid Signal — Monthly">Grid Signal — Monthly ($25)</option>
            <option value="Grid Signal — Lifetime">Grid Signal — Lifetime ($499)</option>
            <option value="Forex Classes — Online">Forex Classes — Online ($399)</option>
            <option value="Forex Classes — Physical">Forex Classes — Physical ($599)</option>
          </select>
        </div>
        <div class="form-group">
          <label>Amount (USD)</label>
          <input type="number" id="payFormAmount" min="1" step="0.01" required>
        </div>
        <div class="form-group">
          <label>Status</label>
          <select id="payFormStatus">
            <option value="completed">Completed</option>
            <option value="pending">Pending</option>
          </select>
        </div>
        <div class="form-group">
          <label>Notes</label>
          <textarea id="payFormNotes" rows="2"></textarea>
        </div>
        <button type="submit" class="btn-primary-sm" style="width:100%">Save Payment</button>
      </form>
    </div>
  </div>

  <!-- Add Announcement Modal -->
  <div class="modal-overlay" id="announceModal">
    <div class="modal">
      <button class="modal-close" id="annModalClose">&times;</button>
      <h3 class="modal-title">New Announcement</h3>
      <form id="announceForm">
        <div class="form-group">
          <label>Title</label>
          <input type="text" id="annFormTitle" required>
        </div>
        <div class="form-group">
          <label>Message</label>
          <textarea id="annFormMessage" rows="4" required></textarea>
        </div>
        <div class="form-group">
          <label><input type="checkbox" id="annFormActive" checked> Active</label>
        </div>
        <button type="submit" class="btn-primary-sm" style="width:100%">Publish</button>
      </form>
    </div>
  </div>

  <!-- Add Market Overview Announcement Modal -->
  <div class="modal-overlay" id="moModal">
    <div class="modal">
      <button class="modal-close" id="moModalClose">&times;</button>
      <h3 class="modal-title" id="moModalTitle">New Announcement</h3>
      <form id="moForm">
        <input type="hidden" id="moFormId">
        <div class="form-group"><label>Title</label><input type="text" id="moFormTitle" required></div>
        <div class="form-group"><label>Description</label><textarea id="moFormDesc" rows="3"></textarea></div>
        <div class="form-group"><label>Button Text</label><input type="text" id="moFormBtn"></div>
        <div class="form-group"><label>Button Link</label><input type="text" id="moFormLink"></div>
        <div class="form-group"><label>Priority</label><input type="number" id="moFormPriority" value="0"></div>
        <div class="form-group"><label>Status</label><select id="moFormStatus"><option value="published">Published</option><option value="draft">Draft</option></select></div>
        <button type="submit" class="btn-primary-sm" style="width:100%">Save</button>
      </form>
    </div>
  </div>

  <!-- Add Article Modal -->
  <div class="modal-overlay" id="articleModal">
    <div class="modal">
      <button class="modal-close" id="articleModalClose">&times;</button>
      <h3 class="modal-title" id="articleModalTitle">Add Article</h3>
      <form id="articleForm">
        <input type="hidden" id="articleFormId">
        <div class="form-group"><label>Title</label><input type="text" id="articleFormTitle" required></div>
        <div class="form-group"><label>Short Description</label><textarea id="articleFormDesc" rows="3"></textarea></div>
        <div class="form-group"><label>Thumbnail URL</label><input type="text" id="articleFormThumb" placeholder="https://..."></div>
        <div class="form-group"><label>Category</label><input type="text" id="articleFormCat" placeholder="e.g. SMC, Risk Management"></div>
        <div class="form-group"><label>Article Content (HTML)</label><textarea id="articleFormContent" rows="5"></textarea></div>
        <div class="form-group"><label>Status</label><select id="articleFormStatus"><option value="published">Published</option><option value="draft">Draft</option></select></div>
        <button type="submit" class="btn-primary-sm" style="width:100%">Save</button>
      </form>
    </div>
  </div>

  <!-- Add Video Modal -->
  <div class="modal-overlay" id="videoModal">
    <div class="modal">
      <button class="modal-close" id="videoModalClose">&times;</button>
      <h3 class="modal-title" id="videoModalTitle">Add Video</h3>
      <form id="videoForm">
        <input type="hidden" id="videoFormId">
        <div class="form-group"><label>Title</label><input type="text" id="videoFormTitle" required></div>
        <div class="form-group"><label>Description</label><textarea id="videoFormDesc" rows="2"></textarea></div>
        <div class="form-group"><label>Video URL (YouTube embed)</label><input type="text" id="videoFormUrl" required placeholder="https://www.youtube.com/embed/..."></div>
        <div class="form-group"><label>Thumbnail URL</label><input type="text" id="videoFormThumb" placeholder="https://..."></div>
        <div class="form-group"><label>Status</label><select id="videoFormStatus"><option value="published">Published</option><option value="draft">Draft</option></select></div>
        <button type="submit" class="btn-primary-sm" style="width:100%">Save</button>
      </form>
    </div>
  </div>

  <!-- Add Promotion Modal -->
  <div class="modal-overlay" id="promoModal">
    <div class="modal">
      <button class="modal-close" id="promoModalClose">&times;</button>
      <h3 class="modal-title" id="promoModalTitle">Add Promotion</h3>
      <form id="promoForm">
        <input type="hidden" id="promoFormId">
        <div class="form-group"><label>Title</label><input type="text" id="promoFormTitle" required></div>
        <div class="form-group"><label>Description</label><textarea id="promoFormDesc" rows="2"></textarea></div>
        <div class="form-group"><label>Banner URL</label><input type="text" id="promoFormBanner" placeholder="https://..."></div>
        <div class="form-group"><label>Button Text</label><input type="text" id="promoFormBtn" placeholder="e.g. Learn More"></div>
        <div class="form-group"><label>Link URL</label><input type="text" id="promoFormLink" placeholder="https://..."></div>
        <div style="display:flex;gap:10px">
          <div class="form-group" style="flex:1"><label>Start Date</label><input type="date" id="promoFormStart"></div>
          <div class="form-group" style="flex:1"><label>End Date</label><input type="date" id="promoFormEnd"></div>
        </div>
        <div class="form-group"><label>Status</label><select id="promoFormStatus"><option value="active">Active</option><option value="inactive">Inactive</option></select></div>
        <button type="submit" class="btn-primary-sm" style="width:100%">Save</button>
      </form>
    </div>
  </div>

  <!-- Add/Edit Featured Signal Modal -->
  <div class="modal-overlay" id="signalModal">
    <div class="modal">
      <button class="modal-close" id="signalModalClose">&times;</button>
      <h3 class="modal-title" id="signalModalTitle">Add Signal</h3>
      <form id="signalForm">
        <input type="hidden" id="signalFormId">
        <div class="form-group"><label>Pair (e.g. EURUSD)</label><input type="text" id="signalFormPair" required></div>
        <div class="form-group"><label>Direction</label><select id="signalFormDir"><option value="buy">Buy</option><option value="sell">Sell</option></select></div>
        <div class="form-group"><label>Entry Price</label><input type="text" id="signalFormEntry" required></div>
        <div class="form-group"><label>Take Profit</label><input type="text" id="signalFormTp" required></div>
        <div class="form-group"><label>Stop Loss</label><input type="text" id="signalFormSl" required></div>
        <div class="form-group"><label>Risk Description</label><input type="text" id="signalFormRisk" placeholder="e.g. 1% of account"></div>
        <div class="form-group"><label>Confidence (0-100)</label><input type="number" id="signalFormConf" min="0" max="100" value="75"></div>
        <div class="form-group"><label>Status</label><select id="signalFormStatus"><option value="published">Published</option><option value="draft">Draft</option></select></div>
        <button type="submit" class="btn-primary-sm" style="width:100%">Save</button>
      </form>
    </div>
  </div>

  <!-- Add/Edit Live Class Modal -->
  <div class="modal-overlay" id="liveClassModal">
    <div class="modal" style="max-width: 680px; max-height: 90vh; overflow-y: auto;">
      <button class="modal-close" id="liveClassModalClose">&times;</button>
      <h3 class="modal-title" id="liveClassModalTitle">New Live Class</h3>
      <form id="liveClassForm">
        <input type="hidden" id="liveClassFormId">
        
        <div class="form-group">
          <label>Class Title *</label>
          <input type="text" id="liveClassFormTitle" placeholder="e.g. Advanced SMC & Order Block Masterclass" required>
        </div>

        <div style="display: flex; gap: 12px; flex-wrap: wrap;">
          <div class="form-group" style="flex: 1; min-width: 220px;">
            <label>Instructor Name *</label>
            <input type="text" id="liveClassFormInstructor" placeholder="e.g. BM Forex Hub Master Trader" required>
          </div>
          <div class="form-group" style="flex: 1; min-width: 220px;">
            <label>Instructor Photo (Image URL or Upload)</label>
            <div style="display:flex; gap:6px;">
              <input type="text" id="liveClassFormInstructorPhoto" placeholder="uploads/thumbnails/photo.jpg" style="flex:1;">
              <input type="file" id="liveClassFormInstructorFile" accept="image/*" style="display:none;">
              <button type="button" class="btn-secondary-admin" onclick="document.getElementById('liveClassFormInstructorFile').click()">Upload</button>
            </div>
          </div>
        </div>

        <div class="form-group">
          <label>Description</label>
          <textarea id="liveClassFormDescription" placeholder="e.g. Learn how to identify liquidity sweeps and execute high R:R setups..." rows="3"></textarea>
        </div>

        <div style="display: flex; gap: 12px; flex-wrap: wrap;">
          <div class="form-group" style="flex: 1; min-width: 180px;">
            <label>Meeting Platform *</label>
            <select id="liveClassFormPlatform" required>
              <option value="Google Meet" selected>Google Meet</option>
              <option value="Zoom">Zoom</option>
              <option value="Microsoft Teams">Microsoft Teams</option>
              <option value="Custom">Custom</option>
            </select>
          </div>
          <div class="form-group" style="flex: 2; min-width: 260px;">
            <label>Meeting Link / URL *</label>
            <input type="url" id="liveClassFormLink" placeholder="e.g. https://meet.google.com/abc-defg-hij" required>
          </div>
        </div>

        <div style="display: flex; gap: 12px; flex-wrap: wrap;">
          <div class="form-group" style="flex: 1; min-width: 180px;">
            <label>Meeting ID (Optional)</label>
            <input type="text" id="liveClassFormMeetingId" placeholder="e.g. 849 2011 4829">
          </div>
          <div class="form-group" style="flex: 1; min-width: 180px;">
            <label>Passcode / Password (Optional)</label>
            <input type="text" id="liveClassFormMeetingPassword" placeholder="e.g. 123456">
          </div>
        </div>

        <div style="display: flex; gap: 12px; flex-wrap: wrap;">
          <div class="form-group" style="flex: 1.5; min-width: 220px;">
            <label>Start Date &amp; Time *</label>
            <input type="datetime-local" id="liveClassFormStartDatetime" required>
          </div>
          <div class="form-group" style="flex: 1; min-width: 150px;">
            <label>Duration (Minutes) *</label>
            <input type="number" id="liveClassFormDuration" placeholder="60" value="60" min="5" required>
          </div>
          <div class="form-group" style="flex: 1.2; min-width: 180px;">
            <label>Timezone</label>
            <input type="text" id="liveClassFormTimezone" value="Africa/Nairobi (EAT)">
          </div>
        </div>

        <div style="display: flex; gap: 12px; flex-wrap: wrap;">
          <div class="form-group" style="flex: 1; min-width: 220px;">
            <label>Class Banner Image</label>
            <div style="display:flex; gap:6px;">
              <input type="text" id="liveClassFormBanner" placeholder="uploads/images/banner.jpg" style="flex:1;">
              <input type="file" id="liveClassFormBannerFile" accept="image/*" style="display:none;">
              <button type="button" class="btn-secondary-admin" onclick="document.getElementById('liveClassFormBannerFile').click()">Upload</button>
            </div>
          </div>
          <div class="form-group" style="flex: 1; min-width: 220px;">
            <label>PDF Presentation / Class Notes</label>
            <div style="display:flex; gap:6px;">
              <input type="text" id="liveClassFormNotesPdf" placeholder="uploads/documents/notes.pdf" style="flex:1;">
              <input type="file" id="liveClassFormNotesFile" accept=".pdf" style="display:none;">
              <button type="button" class="btn-secondary-admin" onclick="document.getElementById('liveClassFormNotesFile').click()">Upload PDF</button>
            </div>
          </div>
        </div>

        <div style="display: flex; gap: 12px; flex-wrap: wrap;">
          <div class="form-group" style="flex: 2; min-width: 260px;">
            <label>Recording Video Link (Post-Class)</label>
            <input type="url" id="liveClassFormRecordingLink" placeholder="e.g. https://youtube.com/watch?v=xyz or drive link">
          </div>
          <div class="form-group" style="flex: 1; min-width: 140px;">
            <label>Max Attendees</label>
            <input type="number" id="liveClassFormMaxAttendees" value="500" min="1">
          </div>
          <div class="form-group" style="flex: 1; min-width: 140px;">
            <label>Visibility</label>
            <select id="liveClassFormVisibility">
              <option value="published" selected>Published</option>
              <option value="draft">Draft</option>
              <option value="archived">Archived</option>
            </select>
          </div>
        </div>

        <div style="display: flex; gap: 20px; margin: 12px 0 16px; background: rgba(22,119,255,0.06); padding: 10px 14px; border-radius: 8px; border: 1px solid rgba(22,119,255,0.15);">
          <label style="display: flex; align-items: center; gap: 6px; cursor: pointer;">
            <input type="checkbox" id="liveClassFormIsLive">
            <strong>🔴 Go Live Now (Override)</strong>
          </label>
          <label style="display: flex; align-items: center; gap: 6px; cursor: pointer;">
            <input type="checkbox" id="liveClassFormMeetingReady" checked>
            <strong>✅ Meeting Ready</strong>
          </label>
        </div>

        <div style="display:flex; gap:10px; margin-top:16px;">
          <button type="submit" class="btn-primary-sm" style="flex:2" id="liveClassFormSubmitBtn">Save Live Class</button>
          <button type="button" class="btn-secondary-admin" id="liveClassFormDuplicateBtn" style="display:none;">Duplicate</button>
        </div>
      </form>
    </div>
  </div>

  <!-- Grant Subscription Modal -->
  <div class="modal-overlay" id="grantModal">
    <div class="modal modal-grant">
      <div class="modal-grant-header">
        <button class="modal-close" id="grantModalClose" aria-label="Close modal">&times;</button>
        <div class="modal-grant-title-wrap">
          <div class="modal-grant-icon">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M16 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="8.5" cy="7" r="4"/><line x1="20" y1="8" x2="20" y2="14"/><line x1="23" y1="11" x2="17" y2="11"/></svg>
          </div>
          <div>
            <h3 class="modal-grant-title">Grant Subscription</h3>
            <p class="modal-grant-subtitle">Manually allocate a subscription or membership plan to a user account</p>
          </div>
        </div>
      </div>

      <form id="grantForm">
        <div class="modal-grant-body">
          <!-- Inline Feedback Alert -->
          <div class="grant-alert" id="grantFormAlert"></div>

          <!-- Target User Field -->
          <div class="grant-form-group">
            <label class="grant-label" for="grantFormUsername">
              <span>Target User (Username or Email)</span>
              <span class="grant-label-optional" style="color:var(--blue);font-weight:600;">* Required</span>
            </label>
            <div class="grant-input-wrap">
              <span class="grant-input-icon">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>
              </span>
              <input type="text" id="grantFormUsername" class="grant-input has-icon" list="grantUserList" required placeholder="Enter username or email address..." autocomplete="off">
            </div>
            <datalist id="grantUserList"></datalist>
            <span class="grant-hint">Type username or email registered on BM Forex Hub</span>
          </div>

          <!-- Subscription Plan Field -->
          <div class="grant-form-group">
            <label class="grant-label" for="grantFormPlan">
              <span>Subscription Plan</span>
              <span class="grant-label-optional" style="color:var(--blue);font-weight:600;">* Required</span>
            </label>
            <select id="grantFormPlan" class="grant-select" required>
              <optgroup label="Standard Services">
                <option value="copytrading">Copy Trading — KES 32,121 ($249 USD)</option>
                <option value="grid_monthly">Grid Signal Monthly — KES 3,225 ($25 USD)</option>
                <option value="grid_lifetime">Grid Signal Lifetime — KES 64,371 ($499 USD)</option>
                <option value="classes_online">Forex Classes Online — KES 51,471 ($399 USD)</option>
                <option value="classes_physical">Forex Classes Physical — KES 77,271 ($599 USD)</option>
              </optgroup>
              <optgroup label="BM Quantum Edge Indicator">
                <option value="indicator_quantum_edge">BM Quantum Edge — $299 USD (One-Time Payment)</option>
              </optgroup>
              <optgroup label="BM Elites Trading Circle">
                <option value="elite_starter">BM Elites — $1,000 USD Starter Tier</option>
                <option value="elite_intermediate">BM Elites — $2,000 USD Intermediate Tier</option>
                <option value="elite_advanced">BM Elites — $3,000 USD Advanced Tier</option>
                <option value="elite_professional">BM Elites — $5,000 USD Professional Tier</option>
                <option value="elite_premium">BM Elites — $6,000 USD Premium Tier</option>
                <option value="elite_elite">BM Elites — $10,000 USD VIP Elite Tier</option>
              </optgroup>
            </select>
          </div>

          <!-- Duration Field with Preset Quick Pills -->
          <div class="grant-form-group">
            <label class="grant-label" for="grantFormDuration">
              <span>Duration (Days)</span>
              <span class="grant-label-optional" style="color:var(--blue);font-weight:600;">* Required</span>
            </label>
            <input type="number" id="grantFormDuration" class="grant-input" min="1" max="3650" value="30" required>
            <div class="grant-preset-pills">
              <button type="button" class="grant-preset-btn active" data-days="30">30 Days (1 Mo)</button>
              <button type="button" class="grant-preset-btn" data-days="90">90 Days (3 Mo)</button>
              <button type="button" class="grant-preset-btn" data-days="365">1 Year (365 D)</button>
              <button type="button" class="grant-preset-btn" data-days="3650">Lifetime (10 Yrs)</button>
            </div>
          </div>

          <!-- Admin Notes Field -->
          <div class="grant-form-group">
            <label class="grant-label" for="grantFormNotes">
              <span>Admin Audit Notes</span>
              <span class="grant-label-optional">Optional</span>
            </label>
            <textarea id="grantFormNotes" class="grant-textarea" rows="2" placeholder="e.g. WhatsApp M-Pesa transaction reference, promo grant, or offline agreement..."></textarea>
          </div>
        </div>

        <div class="modal-grant-footer">
          <button type="button" class="btn-grant-cancel" id="grantFormCancelBtn">Cancel</button>
          <button type="submit" class="btn-grant-submit" id="grantFormSubmitBtn">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 5v14M5 12h14"/></svg>
            <span>Grant Subscription</span>
          </button>
        </div>
      </form>
    </div>
  </div>

  <!-- Email Live Preview Modal -->
  <div class="modal-overlay" id="emailPreviewModal">
    <div class="modal" style="max-width:700px;width:95%;max-height:90vh;display:flex;flex-direction:column;">
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:14px;">
        <h3 class="modal-title" style="margin:0;">Broadcast Live Preview</h3>
        <button class="modal-close" id="emailPreviewModalClose" style="background:none;border:none;color:var(--muted);font-size:20px;cursor:pointer;">&times;</button>
      </div>
      <div id="emailPreviewFrameContainer" style="flex:1;min-height:450px;background:#0A0E14;border:1px solid var(--hairline);border-radius:8px;overflow:hidden;">
        <iframe id="emailPreviewFrame" style="width:100%;height:100%;min-height:450px;border:none;"></iframe>
      </div>
      <div style="margin-top:14px;text-align:right;">
        <button type="button" class="btn-secondary-admin" id="emailPreviewCloseBtn">Close Preview</button>
      </div>
    </div>
  </div>

  <!-- Grant Elite Modal -->
  <div class="modal-overlay" id="grantEliteModal">
    <div class="modal">
      <button class="modal-close" id="grantEliteModalClose">&times;</button>
      <h3 class="modal-title">Grant Elite Membership</h3>
      <form id="grantEliteForm">
        <div class="form-group">
          <label>Username or Email</label>
          <input type="text" id="grantEliteUsername" required placeholder="Target user's username or email...">
        </div>
        <div class="form-group">
          <label>Elite Tier Plan</label>
          <select id="grantElitePlan" required>
            <option value="elite_starter">BM Elites — $1,000 USD</option>
            <option value="elite_intermediate">BM Elites — $2,000 USD</option>
            <option value="elite_advanced">BM Elites — $3,000 USD</option>
            <option value="elite_professional">BM Elites — $5,000 USD</option>
            <option value="elite_premium">BM Elites — $6,000 USD</option>
            <option value="elite_elite" selected>BM Elites — $10,000 USD</option>
          </select>
        </div>
        <div class="form-group">
          <label>Amount (USD)</label>
          <input type="number" id="grantEliteAmount" value="10000" required>
        </div>
        <div class="form-group">
          <label>Access Duration (Days)</label>
          <input type="number" id="grantEliteDuration" value="30" min="1" max="3650" required>
        </div>
        <button type="submit" class="btn-primary-sm" style="width:100%" id="grantEliteSubmitBtn">Grant Elite Plan</button>
      </form>
    </div>
  </div>

  <!-- Market Overview Modal -->
  <div class="modal-overlay" id="moModal">
    <div class="modal">
      <button class="modal-close" id="moModalClose">&times;</button>
      <h3 class="modal-title" id="moModalTitle">Market Overview Announcement</h3>
      <form id="moForm">
        <input type="hidden" id="moFormId">
        <div class="form-group">
          <label>Title *</label>
          <input type="text" id="moFormTitle" placeholder="e.g. Weekly Market Analysis & Forecast" required>
        </div>
        <div class="form-group">
          <label>Banner Image (URL or Upload)</label>
          <div style="display:flex;gap:6px;">
            <input type="text" id="moFormBanner" placeholder="uploads/images/banner.jpg" style="flex:1;">
            <input type="file" id="moFormBannerFile" accept="image/*" style="display:none;">
            <button type="button" class="btn-secondary-admin" onclick="document.getElementById('moFormBannerFile').click()">Upload Image</button>
          </div>
        </div>
        <div class="form-group">
          <label>Description</label>
          <textarea id="moFormDesc" rows="3" placeholder="Brief announcement or summary..."></textarea>
        </div>
        <div style="display:flex;gap:12px;">
          <div class="form-group" style="flex:1;">
            <label>Button Label (Optional)</label>
            <input type="text" id="moFormBtn" placeholder="e.g. View Analysis">
          </div>
          <div class="form-group" style="flex:1;">
            <label>Button Link / URL (Optional)</label>
            <input type="text" id="moFormLink" placeholder="e.g. https://bmforexhub.exchange/overview.php">
          </div>
        </div>
        <div style="display:flex;gap:12px;">
          <div class="form-group" style="flex:1;">
            <label>Priority</label>
            <input type="number" id="moFormPriority" value="0">
          </div>
          <div class="form-group" style="flex:1;">
            <label>Status</label>
            <select id="moFormStatus">
              <option value="published">Published</option>
              <option value="draft">Draft</option>
              <option value="archived">Archived</option>
            </select>
          </div>
        </div>
        <div style="display:flex;gap:10px;margin-top:10px;">
          <button type="submit" class="btn-primary-sm" style="flex:2">Save Announcement</button>
          <button type="button" class="btn-secondary-admin" id="moFormDuplicateBtn" style="display:none;">Duplicate</button>
        </div>
      </form>
    </div>
  </div>

  <!-- Educational Article Modal -->
  <div class="modal-overlay" id="articleModal">
    <div class="modal" style="max-width:700px; max-height: 90vh; overflow-y: auto;">
      <button class="modal-close" id="articleModalClose">&times;</button>
      <h3 class="modal-title" id="articleModalTitle">Educational Article</h3>
      <form id="articleForm">
        <input type="hidden" id="articleFormId">
        <div class="form-group">
          <label>Title *</label>
          <input type="text" id="articleFormTitle" placeholder="e.g. Mastering Smart Money Concepts (SMC)" required>
        </div>
        <div style="display:flex;gap:12px;flex-wrap:wrap;">
          <div class="form-group" style="flex:1;min-width:180px;">
            <label>Category</label>
            <input type="text" id="articleFormCat" placeholder="e.g. SMC / ICT, Analysis, Risk" value="General">
          </div>
          <div class="form-group" style="flex:1;min-width:140px;">
            <label>Read Time (Minutes)</label>
            <input type="number" id="articleFormReadTime" value="5" min="1">
          </div>
          <div class="form-group" style="flex:1;min-width:140px;">
            <label>Status</label>
            <select id="articleFormStatus">
              <option value="published">Published</option>
              <option value="draft">Draft</option>
            </select>
          </div>
        </div>
        <div style="display:flex;gap:12px;flex-wrap:wrap;">
          <div class="form-group" style="flex:1;min-width:220px;">
            <label>Author Name</label>
            <input type="text" id="articleFormAuthor" value="BM Forex Hub Team">
          </div>
          <div class="form-group" style="flex:1;min-width:220px;">
            <label>Cover Image (URL or Upload)</label>
            <div style="display:flex;gap:6px;">
              <input type="text" id="articleFormThumb" placeholder="uploads/images/cover.jpg" style="flex:1;">
              <input type="file" id="articleFormThumbFile" accept="image/*" style="display:none;">
              <button type="button" class="btn-secondary-admin" onclick="document.getElementById('articleFormThumbFile').click()">Upload Image</button>
            </div>
          </div>
        </div>
        <div class="form-group">
          <label>Short Description / Summary</label>
          <textarea id="articleFormDesc" rows="2" placeholder="Summary for article card preview..."></textarea>
        </div>
        <div class="form-group">
          <label>Article Content (HTML / Markdown supported)</label>
          <textarea id="articleFormContent" rows="8" placeholder="Full article body content..." required></textarea>
        </div>
        <div style="display:flex;gap:10px;margin-top:10px;">
          <button type="submit" class="btn-primary-sm" style="flex:2">Save Article</button>
          <button type="button" class="btn-secondary-admin" id="articleFormDuplicateBtn" style="display:none;">Duplicate</button>
        </div>
      </form>
    </div>
  </div>

  <!-- Featured Video Modal -->
  <div class="modal-overlay" id="videoModal">
    <div class="modal">
      <button class="modal-close" id="videoModalClose">&times;</button>
      <h3 class="modal-title" id="videoModalTitle">Featured Video</h3>
      <form id="videoForm">
        <input type="hidden" id="videoFormId">
        <div class="form-group">
          <label>Video Title *</label>
          <input type="text" id="videoFormTitle" placeholder="e.g. Live Forex Session Breakdown" required>
        </div>
        <div class="form-group">
          <label>Video URL (YouTube or Vimeo) *</label>
          <input type="url" id="videoFormUrl" placeholder="https://www.youtube.com/watch?v=..." required>
        </div>
        <div class="form-group">
          <label>Thumbnail Image (URL or Upload)</label>
          <div style="display:flex;gap:6px;">
            <input type="text" id="videoFormThumb" placeholder="uploads/thumbnails/video_thumb.jpg" style="flex:1;">
            <input type="file" id="videoFormThumbFile" accept="image/*" style="display:none;">
            <button type="button" class="btn-secondary-admin" onclick="document.getElementById('videoFormThumbFile').click()">Upload Thumb</button>
          </div>
        </div>
        <div style="display:flex;gap:12px;">
          <div class="form-group" style="flex:1;">
            <label>Category</label>
            <input type="text" id="videoFormCat" placeholder="General" value="Strategy">
          </div>
          <div class="form-group" style="flex:1;">
            <label>Duration (e.g. 15:30)</label>
            <input type="text" id="videoFormDuration" value="10:00">
          </div>
          <div class="form-group" style="flex:1;">
            <label>Status</label>
            <select id="videoFormStatus">
              <option value="published">Published</option>
              <option value="draft">Draft</option>
            </select>
          </div>
        </div>
        <div class="form-group">
          <label>Description</label>
          <textarea id="videoFormDesc" rows="3" placeholder="Video summary..."></textarea>
        </div>
        <div style="display:flex;gap:10px;margin-top:10px;">
          <button type="submit" class="btn-primary-sm" style="flex:2">Save Video</button>
          <button type="button" class="btn-secondary-admin" id="videoFormDuplicateBtn" style="display:none;">Duplicate</button>
        </div>
      </form>
    </div>
  </div>

  <!-- Promotion Modal -->
  <div class="modal-overlay" id="promoModal">
    <div class="modal">
      <button class="modal-close" id="promoModalClose">&times;</button>
      <h3 class="modal-title" id="promoModalTitle">Promotion</h3>
      <form id="promoForm">
        <input type="hidden" id="promoFormId">
        <div class="form-group">
          <label>Title *</label>
          <input type="text" id="promoFormTitle" placeholder="e.g. Special Discount on Signal Package" required>
        </div>
        <div class="form-group">
          <label>Description</label>
          <textarea id="promoFormDesc" rows="3" placeholder="Promotion details..."></textarea>
        </div>
        <div class="form-group">
          <label>Banner Image (URL or Upload)</label>
          <div style="display:flex;gap:6px;">
            <input type="text" id="promoFormBanner" placeholder="uploads/images/promo_banner.jpg" style="flex:1;">
            <input type="file" id="promoFormBannerFile" accept="image/*" style="display:none;">
            <button type="button" class="btn-secondary-admin" onclick="document.getElementById('promoFormBannerFile').click()">Upload Banner</button>
          </div>
        </div>
        <div style="display:flex;gap:12px;">
          <div class="form-group" style="flex:1;">
            <label>Button Text</label>
            <input type="text" id="promoFormBtn" placeholder="e.g. Claim Now">
          </div>
          <div class="form-group" style="flex:1;">
            <label>Button Link</label>
            <input type="text" id="promoFormLink" placeholder="e.g. https://bmforexhub.exchange/subscribe.php">
          </div>
        </div>
        <div style="display:flex;gap:12px;">
          <div class="form-group" style="flex:1;">
            <label>Start Date</label>
            <input type="date" id="promoFormStart">
          </div>
          <div class="form-group" style="flex:1;">
            <label>End Date</label>
            <input type="date" id="promoFormEnd">
          </div>
        </div>
        <div class="form-group">
          <label>Status</label>
          <select id="promoFormStatus">
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
          </select>
        </div>
        <div style="display:flex;gap:10px;margin-top:10px;">
          <button type="submit" class="btn-primary-sm" style="flex:2">Save Promotion</button>
          <button type="button" class="btn-secondary-admin" id="promoFormDuplicateBtn" style="display:none;">Duplicate</button>
        </div>
      </form>
    </div>
  </div>
</main>

<script src="js/admin.js?v=<?= filemtime('js/admin.js') ?>"></script>
<script src="js/admin-email.js?v=<?= filemtime('js/admin-email.js') ?>"></script>
<script src="js/admin-contacts.js?v=<?= filemtime('js/admin-contacts.js') ?>"></script>
<script src="js/admin-ai.js?v=<?= filemtime('js/admin-ai.js') ?>"></script>
<script src="js/admin-kyc.js?v=<?= filemtime('js/admin-kyc.js') ?>"></script>
<script src="js/pwa-install.js" defer></script>
<script src="js/motion.js" defer></script>
</body>
</html>
