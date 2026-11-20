/* ==========================================================================
   BM Forex Hub — Master Centralized Theme Engine (js/theme.js)
   Supports Light, Dark, and System Default with real-time OS preference sync,
   full component propagation, persistent multi-key storage, and
   Appearance floating dropdown menu matching Image 1.
   ========================================================================== */
(function () {
  'use strict';

  var THEME_STORAGE_KEYS = [
    'bm_theme',
    'bmTheme',
    'theme',
    'arcadefx_theme',
    'alpha_coach_theme'
  ];
  var THEME_COOKIE_MAX_AGE = 60 * 60 * 24 * 365; // 365 days

  function getSystemTheme() {
    if (typeof window !== 'undefined' && window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches) {
      return 'dark';
    }
    return 'light';
  }

  function getSavedMode() {
    if (typeof window === 'undefined') return 'dark';
    try {
      for (var i = 0; i < THEME_STORAGE_KEYS.length; i++) {
        var saved = window.localStorage.getItem(THEME_STORAGE_KEYS[i]);
        if (saved === 'light' || saved === 'dark' || saved === 'system') {
          return saved;
        }
      }
    } catch (e) {}

    try {
      if (typeof document !== 'undefined' && document.cookie) {
        var match = document.cookie.match(/(?:^|;\s*)(?:bm_theme|bmTheme|theme|arcadefx_theme|alpha_coach_theme)=(light|dark|system)/);
        if (match && (match[1] === 'light' || match[1] === 'dark' || match[1] === 'system')) {
          return match[1];
        }
      }
    } catch (e) {}

    return 'dark';
  }

  function resolveEffectiveTheme(mode) {
    if (mode === 'system') {
      return getSystemTheme();
    }
    return mode === 'light' ? 'light' : 'dark';
  }

  function applyTheme(mode, persist) {
    if (typeof document === 'undefined') return;
    if (persist === undefined) persist = true;

    var resolved = resolveEffectiveTheme(mode);
    var root = document.documentElement;

    if (resolved === 'dark') {
      root.classList.add('dark');
      root.setAttribute('data-theme', 'dark');
      root.style.colorScheme = 'dark';
    } else {
      root.classList.remove('dark');
      root.setAttribute('data-theme', 'light');
      root.style.colorScheme = 'light';
    }
    root.setAttribute('data-theme-mode', mode);

    // Update Appearance Menu checkmarks and active highlight
    updateDropdownUI(mode, resolved);

    // Update Theme Toggle Button Icon
    updateToggleIcon(mode, resolved);

    if (persist) {
      try {
        THEME_STORAGE_KEYS.forEach(function (key) {
          window.localStorage.setItem(key, mode);
        });
      } catch (e) {}
      try {
        var secure = window.location && window.location.protocol === 'https:' ? '; Secure' : '';
        document.cookie = 'bm_theme=' + mode + '; Max-Age=' + THEME_COOKIE_MAX_AGE + '; Path=/; SameSite=Lax' + secure;
        document.cookie = 'arcadefx_theme=' + mode + '; Max-Age=' + THEME_COOKIE_MAX_AGE + '; Path=/; SameSite=Lax' + secure;
      } catch (e) {}
    }

    // Broadcast theme change event for canvas charts, models, and reactive components
    try {
      window.dispatchEvent(new CustomEvent('bmThemeChange', {
        detail: { theme: resolved, mode: mode }
      }));
    } catch (e) {}
  }

  function updateDropdownUI(mode, resolved) {
    var items = document.querySelectorAll('.appearance-menu-item');
    items.forEach(function (item) {
      var itemMode = item.getAttribute('data-theme-mode');
      if (itemMode === mode) {
        item.classList.add('is-selected');
        item.setAttribute('aria-selected', 'true');
      } else {
        item.classList.remove('is-selected');
        item.setAttribute('aria-selected', 'false');
      }
    });
  }

  function updateToggleIcon(mode, resolved) {
    var toggles = document.querySelectorAll('.theme-toggle, .top-theme-toggle, #themeToggleBtn');
    toggles.forEach(function (btn) {
      var sun = btn.querySelector('.theme-icon-sun, .theme-toggle__sun');
      var moon = btn.querySelector('.theme-icon-moon, .theme-toggle__moon');
      var sys = btn.querySelector('.theme-icon-system');

      if (mode === 'system') {
        if (sys) sys.style.display = 'block';
        if (sun) sun.style.display = resolved === 'light' ? 'block' : 'none';
        if (moon) moon.style.display = resolved === 'dark' ? 'block' : 'none';
        if (sys) {
          if (sun) sun.style.display = 'none';
          if (moon) moon.style.display = 'none';
        }
      } else if (resolved === 'light') {
        if (sun) sun.style.display = 'block';
        if (moon) moon.style.display = 'none';
        if (sys) sys.style.display = 'none';
      } else {
        if (sun) sun.style.display = 'none';
        if (moon) moon.style.display = 'block';
        if (sys) sys.style.display = 'none';
      }
    });
  }

  // Real-time OS color preference listener for 'system' mode
  if (typeof window !== 'undefined' && window.matchMedia) {
    var mq = window.matchMedia('(prefers-color-scheme: dark)');
    var onSystemChange = function () {
      if (getSavedMode() === 'system') {
        applyTheme('system', false);
      }
    };
    if (mq.addEventListener) {
      mq.addEventListener('change', onSystemChange);
    } else if (mq.addListener) {
      mq.addListener(onSystemChange);
    }
  }

  // Appearance dropdown controls & wiring
  function initAppearanceDropdown() {
    var wrap = document.getElementById('appearanceDropdownWrap');
    var btn = document.getElementById('themeToggleBtn');
    var menu = document.getElementById('appearanceDropdownMenu');

    if (!wrap || !btn || !menu) return;

    function openDropdown() {
      menu.classList.add('show');
      btn.setAttribute('aria-expanded', 'true');
    }

    function closeDropdown() {
      menu.classList.remove('show');
      btn.setAttribute('aria-expanded', 'false');
    }

    btn.addEventListener('click', function (e) {
      e.preventDefault();
      e.stopPropagation();
      if (menu.classList.contains('show')) {
        closeDropdown();
      } else {
        openDropdown();
      }
    });

    menu.querySelectorAll('.appearance-menu-item').forEach(function (item) {
      item.addEventListener('click', function (e) {
        e.preventDefault();
        e.stopPropagation();
        var mode = this.getAttribute('data-theme-mode');
        if (mode) {
          applyTheme(mode, true);
          closeDropdown();
        }
      });
    });

    document.addEventListener('click', function (e) {
      if (!wrap.contains(e.target)) {
        closeDropdown();
      }
    });

    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && menu.classList.contains('show')) {
        closeDropdown();
        btn.focus();
      }
    });
  }

  // Initialize immediately
  var currentMode = getSavedMode();
  applyTheme(currentMode, false);

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', function () {
      initAppearanceDropdown();
      applyTheme(getSavedMode(), false);
    });
  } else {
    initAppearanceDropdown();
    applyTheme(getSavedMode(), false);
  }

  // Expose global controller
  window.BMTheme = {
    getMode: getSavedMode,
    getTheme: function () { return resolveEffectiveTheme(getSavedMode()); },
    setMode: function (mode) { applyTheme(mode, true); },
    applyTheme: applyTheme
  };
})();
