/**
 * BM Forex Hub Admin — PWA Installation Manager & Lifecycle Controller
 * Compatible with Chrome, Edge, Android, and iOS Safari.
 */
(function() {
  'use strict';

  var deferredPrompt = null;
  var DISMISS_KEY = 'bm_admin_pwa_dismissed';
  var INSTALLED_KEY = 'bm_admin_pwa_installed';
  var DISMISS_EXPIRY_MS = 7 * 24 * 60 * 60 * 1000; // 7 days snooze

  // 1. Detect if application is already installed in Standalone Mode
  function isStandalone() {
    return (
      window.matchMedia('(display-mode: standalone)').matches ||
      window.navigator.standalone === true ||
      document.referrer.includes('android-app://')
    );
  }

  // 2. Detect iOS Safari
  function isIosSafari() {
    var ua = window.navigator.userAgent;
    var isIos = /iphone|ipad|ipod/i.test(ua);
    var isWebkit = /WebKit/i.test(ua);
    var isOtherBrowser = /crios|fxios|opios|edgios/i.test(ua);
    return isIos && isWebkit && !isOtherBrowser;
  }

  // 3. Register Service Worker with proper scope and purge legacy caches
  if ('caches' in window) {
    caches.keys().then(function(keys) {
      keys.forEach(function(key) {
        if (key !== 'bm-admin-shell-v5' && key.indexOf('bm-admin-shell') === 0) {
          caches.delete(key);
        }
      });
    }).catch(function() {});
  }

  if ('serviceWorker' in navigator) {
    window.addEventListener('load', function() {
      navigator.serviceWorker.register('./sw.js?v=5', { scope: './', updateViaCache: 'none' })
        .then(function(reg) {
          if (typeof reg.update === 'function') {
            reg.update().catch(function() {});
          }
          if (reg.waiting) {
            reg.waiting.postMessage({ type: 'SKIP_WAITING' });
          }
          reg.addEventListener('updatefound', function() {
            var newWorker = reg.installing;
            if (newWorker) {
              newWorker.addEventListener('statechange', function() {
                if (newWorker.state === 'installed' && navigator.serviceWorker.controller) {
                  newWorker.postMessage({ type: 'SKIP_WAITING' });
                }
              });
            }
          });
        })
        .catch(function(err) {
          console.warn('[BM Admin PWA] SW registration notice:', err.message);
        });
    });
  }

  // Check dismissal state
  function isDismissed() {
    var ts = localStorage.getItem(DISMISS_KEY);
    if (!ts) return false;
    var elapsed = Date.now() - parseInt(ts, 10);
    return elapsed < DISMISS_EXPIRY_MS;
  }

  function setDismissed() {
    localStorage.setItem(DISMISS_KEY, String(Date.now()));
  }

  // Create & Inject Banner DOM
  function createBanner() {
    if (document.getElementById('bmPwaInstallBanner')) return;

    var banner = document.createElement('aside');
    banner.id = 'bmPwaInstallBanner';
    banner.setAttribute('role', 'region');
    banner.setAttribute('aria-label', 'App Installation Banner');
    banner.style.cssText = [
      'position: fixed',
      'bottom: 24px',
      'right: 24px',
      'z-index: 9999',
      'max-width: 420px',
      'width: calc(100% - 48px)',
      'background: #101722',
      'border: 1px solid #1E2D42',
      'border-radius: 14px',
      'box-shadow: 0 16px 36px rgba(0, 0, 0, 0.45)',
      'padding: 16px 18px',
      'display: flex',
      'flex-direction: column',
      'gap: 12px',
      'font-family: "Inter", system-ui, -apple-system, sans-serif',
      'transition: transform 0.3s ease, opacity 0.3s ease',
      'transform: translateY(120%)',
      'opacity: 0'
    ].join(';');

    banner.innerHTML = [
      '<div style="display: flex; align-items: center; gap: 14px;">',
      '  <img src="BM-ForexHub-Logo-Circle.png" alt="BM Forex Hub" style="width: 44px; height: 44px; border-radius: 50%; shrink: 0; box-shadow: 0 2px 8px rgba(0,0,0,0.3);">',
      '  <div style="flex: 1; min-width: 0;">',
      '    <div style="font-weight: 700; color: #FFFFFF; font-size: 0.92rem; letter-spacing: -0.01em;">Install BM Forex Hub Admin</div>',
      '    <div style="color: #8FA3B8; font-size: 0.78rem; line-height: 1.4; margin-top: 2px;">Install the admin dashboard for quick and convenient access.</div>',
      '  </div>',
      '  <button id="bmPwaDismissBtn" aria-label="Dismiss banner" style="background: transparent; border: none; color: #8FA3B8; font-size: 1.25rem; line-height: 1; cursor: pointer; padding: 4px; border-radius: 4px;">&times;</button>',
      '</div>',
      '<div style="display: flex; gap: 8px; justify-content: flex-end; align-items: center;">',
      '  <button id="bmPwaCloseBtn" style="background: rgba(255,255,255,0.06); border: 1px solid #1E2D42; color: #8FA3B8; font-size: 0.78rem; font-weight: 600; padding: 7px 12px; border-radius: 6px; cursor: pointer;">Later</button>',
      '  <button id="bmPwaTriggerBtn" style="background: #F0B429; border: none; color: #0B0F14; font-size: 0.8rem; font-weight: 700; padding: 7px 16px; border-radius: 6px; cursor: pointer; display: inline-flex; align-items: center; gap: 6px;">',
      '    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path><polyline points="7 10 12 15 17 10"></polyline><line x1="12" y1="15" x2="12" y2="3"></line></svg>',
      '    Install App',
      '  </button>',
      '</div>'
    ].join('');

    document.body.appendChild(banner);

    // Wire Dismiss buttons
    var dismissAction = function() {
      setDismissed();
      banner.style.transform = 'translateY(120%)';
      banner.style.opacity = '0';
      setTimeout(function() {
        if (banner.parentNode) banner.parentNode.removeChild(banner);
      }, 350);
    };

    var closeBtn = document.getElementById('bmPwaCloseBtn');
    if (closeBtn) closeBtn.addEventListener('click', dismissAction);
    var dismissX = document.getElementById('bmPwaDismissBtn');
    if (dismissX) dismissX.addEventListener('click', dismissAction);

    // Wire Trigger button
    var triggerBtn = document.getElementById('bmPwaTriggerBtn');
    if (triggerBtn) {
      triggerBtn.addEventListener('click', function() {
        if (deferredPrompt) {
          deferredPrompt.prompt();
          deferredPrompt.userChoice.then(function(choiceResult) {
            if (choiceResult.outcome === 'accepted') {
              localStorage.setItem(INSTALLED_KEY, 'true');
              dismissAction();
            } else {
              setDismissed();
              dismissAction();
            }
            deferredPrompt = null;
          });
        } else if (isIosSafari()) {
          showIosInstructions();
          dismissAction();
        }
      });
    }

    // Animate In
    setTimeout(function() {
      banner.style.transform = 'translateY(0)';
      banner.style.opacity = '1';
    }, 150);
  }

  // iOS Safari Instruction Modal
  function showIosInstructions() {
    var existing = document.getElementById('bmIosInstructionsModal');
    if (existing) existing.remove();

    var modal = document.createElement('div');
    modal.id = 'bmIosInstructionsModal';
    modal.style.cssText = [
      'position: fixed',
      'top: 0',
      'left: 0',
      'width: 100vw',
      'height: 100vh',
      'background: rgba(0, 0, 0, 0.75)',
      'z-index: 10000',
      'display: flex',
      'align-items: center',
      'justify-content: center',
      'padding: 20px',
      'font-family: "Inter", system-ui, -apple-system, sans-serif'
    ].join(';');

    modal.innerHTML = [
      '<div style="background: #101722; border: 1px solid #1E2D42; border-radius: 16px; max-width: 400px; width: 100%; padding: 24px; text-align: center; box-shadow: 0 20px 40px rgba(0,0,0,0.5);">',
      '  <img src="BM-ForexHub-Logo-Circle.png" alt="BM Forex Hub" style="width: 56px; height: 56px; border-radius: 50%; margin: 0 auto 12px;">',
      '  <h3 style="color: #fff; font-size: 1.1rem; font-weight: 700; margin-bottom: 6px;">Install BM Forex Hub Admin</h3>',
      '  <p style="color: #8FA3B8; font-size: 0.82rem; margin-bottom: 18px; line-height: 1.5;">To install on iPhone or iPad, follow these 3 steps in Safari:</p>',
      '  <ol style="color: #FFFFFF; font-size: 0.82rem; text-align: left; padding-left: 20px; line-height: 1.8; margin-bottom: 20px;">',
      '    <li>Tap the <strong>Share</strong> button <svg style="display:inline;vertical-align:middle;" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#F0B429" stroke-width="2"><path d="M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8"></path><polyline points="16 6 12 2 8 6"></polyline><line x1="12" y1="2" x2="12" y2="15"></line></svg> at the bottom of Safari.</li>',
      '    <li>Scroll down and select <strong>Add to Home Screen</strong>.</li>',
      '    <li>Tap <strong>Add</strong> in the top-right corner.</li>',
      '  </ol>',
      '  <button id="bmCloseIosModal" style="background: #F0B429; color: #0B0F14; border: none; font-weight: 700; padding: 10px 24px; border-radius: 8px; font-size: 0.85rem; cursor: pointer; width: 100%;">Understood</button>',
      '</div>'
    ].join('');

    document.body.appendChild(modal);

    var closeIosBtn = document.getElementById('bmCloseIosModal');
    if (closeIosBtn) {
      closeIosBtn.addEventListener('click', function() {
        setDismissed();
        modal.remove();
      });
    }
  }

  // 4. Listen for Chrome, Edge, Android PWA Install Event
  window.addEventListener('beforeinstallprompt', function(e) {
    // Prevent the mini-infobar from appearing on mobile
    e.preventDefault();
    deferredPrompt = e;

    if (isStandalone() || isDismissed()) {
      return;
    }

    // Delay slightly so admin page layout stabilizes first
    setTimeout(createBanner, 1500);
  });

  // 5. Handle iOS Safari installation banner if applicable
  if (isIosSafari() && !isStandalone() && !isDismissed()) {
    setTimeout(createBanner, 2500);
  }

  // 6. Listen for successful install
  window.addEventListener('appinstalled', function() {
    localStorage.setItem(INSTALLED_KEY, 'true');
    var banner = document.getElementById('bmPwaInstallBanner');
    if (banner) banner.remove();
    console.log('[BM Admin PWA] Installed successfully as standalone desktop/mobile app.');
  });

  // Expose global launcher for manual triggers (e.g. from a header/settings button)
  window.triggerBmAdminPwaInstall = function() {
    if (deferredPrompt) {
      deferredPrompt.prompt();
    } else if (isIosSafari()) {
      showIosInstructions();
    } else if (isStandalone()) {
      alert('BM Forex Hub Admin is already installed and running as a standalone app.');
    } else {
      alert('To install BM Forex Hub Admin, click the install icon in your browser address bar (top right).');
    }
  };
})();
