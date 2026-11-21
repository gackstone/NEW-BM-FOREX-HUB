const http = require('http');
const fs = require('fs');
const path = require('path');
const { spawn, execSync } = require('child_process');

const rootDir = path.resolve(__dirname, '..');
const frontendDist = path.join(rootDir, 'arcadefx', 'frontend', 'dist');
const adminDir = path.join(rootDir, 'arcadefx', 'admin');
const screenshotDir = path.join(rootDir, 'docs', 'screenshots');

if (!fs.existsSync(screenshotDir)) {
  fs.mkdirSync(screenshotDir, { recursive: true });
}

function getMime(filePath) {
  const ext = path.extname(filePath).toLowerCase();
  const mimes = {
    '.html': 'text/html',
    '.js': 'application/javascript',
    '.css': 'text/css',
    '.json': 'application/json',
    '.webmanifest': 'application/manifest+json',
    '.png': 'image/png',
    '.jpg': 'image/jpeg',
    '.svg': 'image/svg+xml',
    '.ico': 'image/x-icon',
    '.woff2': 'font/woff2'
  };
  return mimes[ext] || 'application/octet-stream';
}

function createSpaServer(baseDir, port) {
  return http.createServer((req, res) => {
    let reqPath = req.url.split('?')[0].split('#')[0];
    if (reqPath === '/') reqPath = '/index.html';
    let filePath = path.join(baseDir, reqPath);

    if (fs.existsSync(filePath) && fs.statSync(filePath).isFile()) {
      res.writeHead(200, { 'Content-Type': getMime(filePath) });
      fs.createReadStream(filePath).pipe(res);
    } else {
      const fallback = path.join(baseDir, 'index.html');
      if (fs.existsSync(fallback)) {
        res.writeHead(200, { 'Content-Type': 'text/html' });
        fs.createReadStream(fallback).pipe(res);
      } else {
        res.writeHead(404);
        res.end('Not found');
      }
    }
  }).listen(port, '127.0.0.1');
}

async function run() {
  console.log('Starting local test servers...');
  const frontendServer = createSpaServer(frontendDist, 4173);
  const adminServer = createSpaServer(adminDir, 4174);
  console.log('  Frontend serving on http://127.0.0.1:4173');
  console.log('  Admin serving on http://127.0.0.1:4174');

  const chromePath = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
  const userDataDir = path.join(rootDir, 'scratch', 'chrome-user-data');
  if (!fs.existsSync(userDataDir)) {
    fs.mkdirSync(userDataDir, { recursive: true });
  }

  const cdpPort = 9222;
  const chromeProc = spawn(chromePath, [
    `--remote-debugging-port=${cdpPort}`,
    `--user-data-dir=${userDataDir}`,
    '--headless=new',
    '--disable-gpu',
    '--disable-features=ServiceWorker',
    '--no-first-run',
    '--no-default-browser-check',
    'about:blank'
  ]);

  // Wait for Chrome remote debugging
  await new Promise(r => setTimeout(r, 2000));

  // Connect to Chrome DevTools Protocol
  const listRes = await fetch(`http://127.0.0.1:${cdpPort}/json`);
  const targets = await listRes.json();
  const pageTarget = targets.find(t => t.type === 'page') || targets[0];
  console.log('Connected to Chrome page target:', pageTarget.id);

  const WebSocket = require(path.join(rootDir, 'arcadefx', 'node_modules', 'ws'));
  const ws = new WebSocket(pageTarget.webSocketDebuggerUrl);

  let idCounter = 1;
  const pending = new Map();

  ws.on('message', (data) => {
    const msg = JSON.parse(data);
    if (msg.id && pending.has(msg.id)) {
      const { resolve, reject } = pending.get(msg.id);
      pending.delete(msg.id);
      if (msg.error) reject(msg.error);
      else resolve(msg.result);
    }
  });

  await new Promise((resolve, reject) => {
    ws.on('open', resolve);
    ws.on('error', reject);
  });

  function sendCommand(method, params = {}) {
    return new Promise((resolve, reject) => {
      const id = idCounter++;
      pending.set(id, { resolve, reject });
      ws.send(JSON.stringify({ id, method, params }));
    });
  }

  await sendCommand('Page.enable');
  await sendCommand('DOM.enable');
  await sendCommand('Runtime.enable');

  async function capture(url, width, height, filename, evalBeforeCapture, isDark = true) {
    console.log(`Capturing ${filename} (${width}x${height})...`);
    await sendCommand('Emulation.setDeviceMetricsOverride', {
      width,
      height,
      deviceScaleFactor: 1,
      mobile: width < 1024
    });

    await sendCommand('Page.navigate', { url });
    await new Promise(r => setTimeout(r, 2500));

    if (evalBeforeCapture) {
      await sendCommand('Runtime.evaluate', {
        expression: evalBeforeCapture,
        awaitPromise: true
      });
      await new Promise(r => setTimeout(r, 1000));
    }

    const screenshot = await sendCommand('Page.captureScreenshot', { format: 'png' });
    const buffer = Buffer.from(screenshot.data, 'base64');
    const outPath = path.join(screenshotDir, filename);
    fs.writeFileSync(outPath, buffer);
    console.log(`  ✓ Saved: ${outPath} (${buffer.length} bytes)`);
  }

  const authSetupMain = `
    try {
      localStorage.setItem('alpha_coach_supabase_auth_token', JSON.stringify({
        access_token: 'dummy-token',
        token_type: 'bearer',
        expires_in: 3600,
        expires_at: 9999999999,
        refresh_token: 'dummy-refresh',
        user: {
          id: 'mock-user-id',
          aud: 'authenticated',
          role: 'authenticated',
          email: 'bonface@bmforexhub.com',
          user_metadata: {
            first_name: 'Bonface',
            last_name: 'Baraka',
            role: 'admin'
          }
        }
      }));
      localStorage.setItem('bm_theme', 'dark');
      document.documentElement.classList.add('dark');
    } catch(e) {}
  `;

  const authSetupAdmin = `
    try {
      localStorage.setItem('bm_admin_session', JSON.stringify({ username: 'Admin', role: 'admin' }));
      sessionStorage.setItem('bm_admin_auth', '1');
      localStorage.setItem('bm_theme', 'dark');
      document.documentElement.setAttribute('data-theme', 'dark');
      document.documentElement.classList.add('dark');
    } catch(e) {}
  `;

  try {
    // 1. MAIN SITE - CHARTS PAGE (Mobile 375px Dark)
    await capture('http://127.0.0.1:4173/charts', 375, 667, 'main_charts_375px_dark.png', authSetupMain);

    // 2. MAIN SITE - CHARTS PAGE (Mobile 375px Light)
    const authSetupMainLight = authSetupMain.replace("'dark'", "'light'").replace("classList.add('dark')", "classList.remove('dark')");
    await capture('http://127.0.0.1:4173/charts', 375, 667, 'main_charts_375px_light.png', authSetupMainLight);

    // 3. MAIN SITE - CHARTS PAGE (Tablet 768px Dark)
    await capture('http://127.0.0.1:4173/charts', 768, 1024, 'main_charts_768px_dark.png', authSetupMain);

    // 4. MAIN SITE - CHARTS PAGE (Desktop 1280px Dark)
    await capture('http://127.0.0.1:4173/charts', 1280, 800, 'main_charts_1280px_dark.png', authSetupMain);

    // 5. MAIN SITE - DASHBOARD (Desktop 1280px - Collapsed)
    await capture('http://127.0.0.1:4173/dashboard', 1280, 800, 'main_dashboard_1280px_collapsed.png', authSetupMain);

    // 6. MAIN SITE - DASHBOARD (Desktop 1280px - Hovered Expanded)
    const hoverSidebarMain = authSetupMain + `
      var sidebar = document.querySelector('.admin-sidebar');
      if (sidebar) {
        sidebar.dispatchEvent(new PointerEvent('pointerenter', { bubbles: true, pointerType: 'mouse' }));
      }
    `;
    await capture('http://127.0.0.1:4173/dashboard', 1280, 800, 'main_dashboard_1280px_hover_expanded.png', hoverSidebarMain);

    // 7. ADMIN SITE - DASHBOARD (Desktop 1280px Dark - Collapsed)
    await capture('http://127.0.0.1:4174/#dashboard', 1280, 800, 'admin_dashboard_1280px_dark.png', authSetupAdmin);

    // 8. ADMIN SITE - DASHBOARD (Desktop 1280px Light)
    const authSetupAdminLight = authSetupAdmin.replace("'dark'", "'light'").replace("data-theme', 'dark'", "data-theme', 'light'").replace("classList.add('dark')", "classList.remove('dark')");
    await capture('http://127.0.0.1:4174/#dashboard', 1280, 800, 'admin_dashboard_1280px_light.png', authSetupAdminLight);

    // 9. ADMIN SITE - DASHBOARD (Desktop 1280px - Hovered Expanded)
    const hoverSidebarAdmin = authSetupAdmin + `
      var sidebar = document.getElementById('sidebar');
      if (sidebar) {
        sidebar.classList.add('is-expanded');
      }
    `;
    await capture('http://127.0.0.1:4174/#dashboard', 1280, 800, 'admin_dashboard_1280px_hover_expanded.png', hoverSidebarAdmin);

    // 10. ADMIN SITE - USERS (Desktop 1280px)
    await capture('http://127.0.0.1:4174/#users', 1280, 800, 'admin_users_1280px.png', authSetupAdmin);

    // 11. ADMIN SITE - PAYMENTS (Desktop 1280px)
    await capture('http://127.0.0.1:4174/#payments', 1280, 800, 'admin_payments_1280px.png', authSetupAdmin);

    // 12. ADMIN SITE - SITE CONTENT (Desktop 1280px)
    await capture('http://127.0.0.1:4174/#content', 1280, 800, 'admin_content_1280px.png', authSetupAdmin);

    // 13. ADMIN SITE - MOBILE DRAWER (375px Mobile Drawer Open)
    const mobileDrawerOpen = authSetupAdmin + `
      var sidebar = document.getElementById('sidebar');
      var overlay = document.getElementById('sidebarOverlay');
      if (sidebar) sidebar.classList.add('open');
      if (overlay) { overlay.classList.add('active'); overlay.classList.add('show'); }
      document.body.classList.add('sidebar-open');
    `;
    await capture('http://127.0.0.1:4174/#dashboard', 375, 667, 'admin_drawer_375px_mobile.png', mobileDrawerOpen);

    // Verify DOM assertions directly inside Chrome
    console.log('\nRunning live DOM assertions in Chrome...');
    
    // Assert 1: Main site header has NO desktop toggle button on 1280px
    const mainToggleCheck = await sendCommand('Runtime.evaluate', {
      expression: `Boolean(document.querySelector('header .hidden.lg\\\\:flex') || document.querySelector('header svg.lucide-panel-left-close'))`,
      returnByValue: true
    });
    console.log('  Main Desktop Toggle Button present:', mainToggleCheck.result?.value === true ? 'FAIL (present)' : 'PASS (absent)');

    // Assert 2: Admin site header has NO toggle button on 1280px
    await sendCommand('Emulation.setDeviceMetricsOverride', { width: 1280, height: 800, deviceScaleFactor: 1, mobile: false });
    await sendCommand('Page.navigate', { url: 'http://127.0.0.1:4174/?t=' + Date.now() + '#dashboard' });
    await new Promise(r => setTimeout(r, 1500));
    const adminToggleCheck = await sendCommand('Runtime.evaluate', {
      expression: `(() => {
        window.dispatchEvent(new Event('resize'));
        return {
          innerWidth: window.innerWidth,
          hasToggle: Boolean(document.getElementById('sidebarToggle')),
          hasTitle: Boolean(document.getElementById('pageTitle')),
          toggleHtml: document.getElementById('sidebarToggle')?.outerHTML || null
        };
      })()`,
      returnByValue: true
    });
    console.log('  Admin Desktop evaluation:', JSON.stringify(adminToggleCheck.result?.value));
    const isTogglePresent = adminToggleCheck.result?.value?.hasToggle || adminToggleCheck.result?.value?.hasTitle;
    console.log('  Admin Desktop Sidebar Toggle / pageTitle in DOM:', isTogglePresent ? 'FAIL (present)' : 'PASS (absent)');

    // Assert 3: Admin site header HAS menu button on 375px
    await sendCommand('Emulation.setDeviceMetricsOverride', { width: 375, height: 667, deviceScaleFactor: 1, mobile: true });
    await new Promise(r => setTimeout(r, 800));
    const adminMobileToggleCheck = await sendCommand('Runtime.evaluate', {
      expression: `Boolean(document.getElementById('sidebarToggle'))`,
      returnByValue: true
    });
    console.log('  Admin Mobile Menu Button in DOM on 375px:', adminMobileToggleCheck.result?.value === true ? 'PASS (present)' : 'FAIL (missing)');

    console.log('\nAll captures and verifications complete.');

  } catch(err) {
    console.error('Error during capture/verification:', err);
  } finally {
    ws.close();
    chromeProc.kill();
    frontendServer.close();
    adminServer.close();
  }
}

run();
