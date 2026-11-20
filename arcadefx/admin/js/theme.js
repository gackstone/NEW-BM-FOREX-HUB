/* ==========================================================================
   BM Forex Hub — Theme toggle (js/theme.js)
   Reads/writes <html data-theme="light"> and persists the choice in
   localStorage under 'bmTheme' & 'bm_theme' and cookie matching bmforexhub.vercel.app.
   Loaded with defer on every page.
   The no-FOUC inline script in <head> applies the saved theme before CSS.
   ========================================================================== */
(function () {
  'use strict';
  var STORAGE_KEYS = ['bmTheme', 'bm_theme', 'theme', 'arcadefx_theme'];

  function currentTheme() {
    return document.documentElement.getAttribute('data-theme') === 'light' ? 'light' : 'dark';
  }

  function applyTheme(theme) {
    if (theme === 'light') {
      document.documentElement.setAttribute('data-theme', 'light');
    } else {
      document.documentElement.removeAttribute('data-theme');
    }
    try {
      STORAGE_KEYS.forEach(function (key) {
        localStorage.setItem(key, theme);
      });
      document.cookie = 'bm_theme=' + theme + '; Path=/; Max-Age=31536000; SameSite=Lax';
    } catch (e) { /* private mode — ignore */ }
  }

  document.addEventListener('DOMContentLoaded', function () {
    var toggles = document.querySelectorAll('.theme-toggle, .top-theme-toggle, #themeToggleBtn');
    Array.prototype.forEach.call(toggles, function (btn) {
      btn.addEventListener('click', function (e) {
        e.preventDefault();
        applyTheme(currentTheme() === 'light' ? 'dark' : 'light');
      });
    });
  });
})();
