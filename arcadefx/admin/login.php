<?php
require_once __DIR__ . '/config.php';
if (!empty($_SESSION['admin_id'])) { header('Location: index.php'); exit; }

$error = '';

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
  $username = trim($_POST['username'] ?? '');
  $password = $_POST['password'] ?? '';

  if ($username === '' || $password === '') {
    $error = 'Please enter both username and password.';
  } else {
    $is_email = filter_var($username, FILTER_VALIDATE_EMAIL);

    if ($is_email) {
      $email = $username;
      $ch = curl_init(SUPABASE_URL . '/auth/v1/token?grant_type=password');
      curl_setopt_array($ch, [
        CURLOPT_RETURNTRANSFER => true,
        CURLOPT_POST           => true,
        CURLOPT_HTTPHEADER     => [
          'apikey: ' . SUPABASE_ANON,
          'Content-Type: application/json',
        ],
        CURLOPT_POSTFIELDS => json_encode([
          'email'    => $email,
          'password' => $password,
        ]),
        CURLOPT_TIMEOUT => 15,
      ]);
      $resp = curl_exec($ch);
      $code = curl_getinfo($ch, CURLINFO_HTTP_CODE);
      curl_close($ch);
      $auth = json_decode($resp, true);

      $permanent_admins = ['bonfacewana3072@gmail.com', 'langatgift6@gmail.com', 'gackstoneb@gmail.com', 'info@admin.bmforexhub.exchange'];
      $is_perm_admin = in_array(strtolower($email), $permanent_admins, true);

      if ($code === 200 && !empty($auth['access_token'])) {
        $parts = explode('.', $auth['access_token']);
        $payload = json_decode(base64_decode($parts[1]), true);
        $user_id = $payload['sub'] ?? null;

        if ($user_id) {
          $email_check = sb_admin_get('profiles', [
            'select' => 'id,username,role',
            'id' => 'eq.' . $user_id,
          ]);

          if ($is_perm_admin) {
            $currentProfile = (!empty($email_check['data']) && is_array($email_check['data'])) ? $email_check['data'][0] : null;
            $adminUname = $currentProfile['username'] ?? explode('@', $email)[0];
            if (!$currentProfile) {
              sb_admin_post('profiles', [
                'id'         => $user_id,
                'username'   => $adminUname,
                'email'      => $email,
                'role'       => 'admin',
                'status'     => 'active',
                'created_at' => date('c'),
              ]);
            } elseif (($currentProfile['role'] ?? '') !== 'admin') {
              sb_admin_patch('profiles', ['id' => 'eq.' . $user_id], ['role' => 'admin']);
            }
            $email_check = ['code' => 200, 'data' => [['id' => $user_id, 'username' => $adminUname, 'role' => 'admin']]];
          }
        } else {
          $email_check = ['code' => 404, 'data' => null];
        }
      } else {
        $error = 'Invalid email or password.';
        $email_check = ['code' => 401, 'data' => null];
      }
    } else {
      $email_check = sb_admin_get('profiles', [
        'select' => 'id,username,role',
        'username' => 'eq.' . $username,
      ]);
    }

    if ($error === '' && $email_check['code'] === 200 && !empty($email_check['data'])) {
      $profile = $email_check['data'][0];
      if ($profile['role'] !== 'admin') {
        $error = 'Access denied. This account does not have admin privileges.';
      } else {
        if (!$is_email) {
          // Direct RPC call (sb_admin_get falls back to SQLite on non-array
          // responses, which would swallow the scalar email returned here)
          $ch = curl_init(SUPABASE_URL . '/rest/v1/rpc/get_email_by_username?' . http_build_query(['p_username' => $username]));
          curl_setopt_array($ch, [
            CURLOPT_RETURNTRANSFER => true,
            CURLOPT_HTTPHEADER     => sb_admin_headers(),
            CURLOPT_TIMEOUT        => 15,
          ]);
          $rpcResp = curl_exec($ch);
          $rpcCode = curl_getinfo($ch, CURLINFO_HTTP_CODE);
          curl_close($ch);
          $email = ($rpcCode >= 200 && $rpcCode < 300) ? json_decode($rpcResp, true) : null;

          if ($email && is_string($email)) {
            $ch = curl_init(SUPABASE_URL . '/auth/v1/token?grant_type=password');
            curl_setopt_array($ch, [
              CURLOPT_RETURNTRANSFER => true,
              CURLOPT_POST           => true,
              CURLOPT_HTTPHEADER     => [
                'apikey: ' . SUPABASE_ANON,
                'Content-Type: application/json',
              ],
              CURLOPT_POSTFIELDS => json_encode([
                'email'    => $email,
                'password' => $password,
              ]),
              CURLOPT_TIMEOUT => 15,
            ]);
            $resp = curl_exec($ch);
            $code = curl_getinfo($ch, CURLINFO_HTTP_CODE);
            curl_close($ch);
            $auth = json_decode($resp, true);

            if ($code === 200 && !empty($auth['access_token'])) {
              $_SESSION['admin_id']    = $profile['id'];
              $_SESSION['admin_user']  = $profile['username'];
              $_SESSION['admin_token'] = $auth['access_token'];
              header('Location: index.php');
              exit;
            } else {
              $error = 'Invalid password.';
            }
          } else {
            $error = 'Could not retrieve account email.';
          }
        } else {
          $_SESSION['admin_id']    = $profile['id'];
          $_SESSION['admin_user']  = $profile['username'];
          $_SESSION['admin_token'] = $auth['access_token'];
          header('Location: index.php');
          exit;
        }
      }
    } else if ($error === '' && !$is_email) {
      $error = 'No account found with that username.';
    } else if ($error === '' && $is_email) {
      $error = 'No account found with that email.';
    }
  }
}
?>
<!DOCTYPE html>
<html lang="en">
<head>
<script>(function(){try{var m=localStorage.getItem('bm_theme')||localStorage.getItem('bmTheme')||localStorage.getItem('theme')||(document.cookie.match(/(?:^|;\s*)bm_theme=([^;]+)/)||[])[1]||'system';var r=m==='system'||!m?(window.matchMedia&&window.matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light'):m;document.documentElement.setAttribute('data-theme',r);document.documentElement.setAttribute('data-theme-mode',m);document.documentElement.classList.toggle('dark',r==='dark');document.documentElement.style.colorScheme=r;}catch(e){}})();</script>
<link rel="stylesheet" href="css/theme-light.css?v=1">
<script src="js/theme.js" defer></script>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>Administrator Sign In — BM Forex Hub</title>
<link rel="icon" type="image/png" href="BM-ForexHub-Logo-Circle.png">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700;800&family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap">
<link rel="stylesheet" href="css/motion.css?v=<?= file_exists('css/motion.css') ? filemtime('css/motion.css') : 1 ?>">
<link rel="stylesheet" href="css/admin-mobile.css?v=<?= file_exists('css/admin-mobile.css') ? filemtime('css/admin-mobile.css') : 1 ?>">
<style>
:root {
  --void:          #080A0B;
  --panel:         #101112;
  --panel-raised:  #15191C;
  --hairline:      #202629;
  --ink:           #F5F7FA;
  --muted:         #A6B2BD;
  --ink-muted:     #A6B2BD;
  --ink-dim:       #768491;
  --blue:          #2563EB;
  --blue-hover:    #1D4ED8;
  --blue-active:   #1E3A8A;
  --blue-soft:     rgba(37, 99, 235, 0.12);
  --danger:        #EF4444;
  --danger-soft:   rgba(239, 68, 68, 0.12);
  --success:       #10B981;
  --radius:        20px;
  --radius-sm:     12px;
}
[data-theme="light"],
:root[data-theme="light"] {
  --void:          #F1F5F4;
  --panel:         #FFFFFF;
  --panel-raised:  #F5F7F7;
  --hairline:      #DFE7E5;
  --ink:           #102A2A;
  --muted:         #526579;
  --ink-muted:     #526579;
  --ink-dim:       #6C7E8F;
  --blue:          #0057B8;
  --blue-hover:    #004694;
  --blue-active:   #003875;
  --blue-soft:     rgba(0, 87, 184, 0.08);
  --danger:        #DC2626;
  --danger-soft:   rgba(220, 38, 38, 0.08);
  --success:       #059669;
}
*,*::before,*::after{box-sizing:border-box;margin:0;padding:0}
body {
  background: var(--void);
  color: var(--ink);
  font-family: 'Inter', system-ui, -apple-system, BlinkMacSystemFont, sans-serif;
  display: flex;
  align-items: center;
  justify-content: center;
  min-height: 100vh;
  padding: 24px 16px;
  -webkit-font-smoothing: antialiased;
  transition: background .2s ease, color .2s ease;
  position: relative;
  overflow-x: hidden;
}

/* Floating Top-Right Theme Toggle */
.top-theme-toggle {
  position: absolute;
  top: 20px;
  right: 20px;
  z-index: 50;
  width: 40px;
  height: 40px;
  border-radius: 12px;
  background: var(--panel);
  border: 1px solid var(--hairline);
  color: var(--ink-muted);
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  transition: all .15s ease;
  box-shadow: 0 2px 8px rgba(0,0,0,0.06);
}
.top-theme-toggle:hover {
  border-color: var(--blue);
  color: var(--blue);
}
.theme-toggle__moon { display: block; }
.theme-toggle__sun { display: none; }
[data-theme="light"] .theme-toggle__moon { display: none; }
[data-theme="light"] .theme-toggle__sun { display: block; }

/* Main Card Container */
.login-card {
  background: var(--panel);
  border: 1px solid var(--hairline);
  border-radius: var(--radius);
  padding: 38px 34px;
  width: 100%;
  max-width: 420px;
  box-shadow: 0 16px 40px rgba(0, 0, 0, 0.35);
  transition: background .2s ease, border-color .2s ease;
}
[data-theme="light"] .login-card {
  box-shadow: 0 12px 32px rgba(16, 42, 42, 0.08);
}

/* Brand Header */
.brand-header {
  display: flex;
  flex-direction: column;
  align-items: center;
  text-align: center;
  margin-bottom: 24px;
}
.brand-logo-wrap {
  position: relative;
  margin-bottom: 14px;
}
.brand-logo {
  width: 52px;
  height: 52px;
  border-radius: 50%;
  border: 2px solid var(--blue);
  display: block;
  box-shadow: 0 4px 12px rgba(37, 99, 235, 0.2);
}
.badge-admin {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-family: ui-monospace, 'SFMono-Regular', 'Cascadia Mono', Menlo, Consolas, monospace;
  font-size: 0.68rem;
  font-weight: 600;
  letter-spacing: 0.1em;
  text-transform: uppercase;
  background: var(--blue-soft);
  color: var(--blue);
  border: 1px solid rgba(37, 99, 235, 0.2);
  padding: 4px 12px;
  border-radius: 20px;
  margin-bottom: 12px;
}
.badge-admin-dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: var(--blue);
}
.login-title {
  font-family: 'Plus Jakarta Sans', 'Inter', system-ui, sans-serif;
  font-size: 1.35rem;
  font-weight: 800;
  letter-spacing: -0.02em;
  color: var(--ink);
  line-height: 1.2;
  margin-bottom: 6px;
  text-transform: uppercase;
}
.login-desc {
  font-size: 0.8rem;
  color: var(--ink-muted);
  line-height: 1.45;
  max-width: 310px;
}

/* Alert Error */
.alert-error {
  display: flex;
  align-items: flex-start;
  gap: 10px;
  background: var(--danger-soft);
  border: 1px solid rgba(239, 68, 68, 0.28);
  border-radius: var(--radius-sm);
  padding: 12px 14px;
  color: var(--danger);
  font-size: 0.82rem;
  font-weight: 500;
  margin-bottom: 20px;
  line-height: 1.4;
}
.alert-error svg {
  width: 18px;
  height: 18px;
  flex-shrink: 0;
  margin-top: 1px;
}

/* Form Fields */
.form-field {
  margin-bottom: 18px;
}
.field-label {
  display: block;
  font-family: ui-monospace, 'SFMono-Regular', 'Cascadia Mono', Menlo, Consolas, monospace;
  font-size: 0.7rem;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.08em;
  color: var(--ink-dim);
  margin-bottom: 8px;
}
.input-wrap {
  position: relative;
  display: flex;
  align-items: center;
}
.input-icon {
  position: absolute;
  left: 14px;
  width: 17px;
  height: 17px;
  color: var(--ink-dim);
  pointer-events: none;
  transition: color .15s ease;
}
.form-input {
  width: 100%;
  height: 44px;
  padding: 10px 14px 10px 42px;
  background: var(--panel-raised);
  border: 1px solid var(--hairline);
  border-radius: var(--radius-sm);
  color: var(--ink);
  font-family: 'Inter', system-ui, sans-serif;
  font-size: 0.88rem;
  outline: none;
  transition: all .15s ease;
}
.form-input--pwd {
  padding-right: 42px;
}
.form-input:focus {
  border-color: var(--blue);
  box-shadow: 0 0 0 3px rgba(37, 99, 235, 0.2);
  background: var(--panel);
}
.form-input:focus + .input-icon,
.input-wrap:focus-within .input-icon {
  color: var(--blue);
}
.pwd-toggle-btn {
  position: absolute;
  right: 12px;
  background: none;
  border: none;
  color: var(--ink-dim);
  cursor: pointer;
  padding: 4px;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 6px;
  transition: color .15s ease;
}
.pwd-toggle-btn:hover {
  color: var(--ink);
}

/* Submit Action Button */
.btn-submit {
  width: 100%;
  height: 46px;
  background: var(--blue);
  color: #FFFFFF;
  border: none;
  border-radius: var(--radius-sm);
  font-family: 'Inter', system-ui, sans-serif;
  font-size: 0.88rem;
  font-weight: 700;
  letter-spacing: 0.02em;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  margin-top: 22px;
  transition: background .15s ease, transform .15s ease, box-shadow .15s ease;
  box-shadow: 0 2px 6px rgba(37, 99, 235, 0.25);
}
.btn-submit:hover {
  background: var(--blue-hover);
  transform: translateY(-1px);
  box-shadow: 0 4px 12px rgba(37, 99, 235, 0.35);
}
.btn-submit:active {
  background: var(--blue-active);
  transform: translateY(0);
}
.btn-submit svg {
  width: 16px;
  height: 16px;
  stroke-width: 2.5;
}

/* Security Footnote */
.security-footnote {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  margin-top: 24px;
  padding-top: 18px;
  border-top: 1px solid var(--hairline);
  font-family: ui-monospace, 'SFMono-Regular', 'Cascadia Mono', Menlo, Consolas, monospace;
  font-size: 0.68rem;
  color: var(--ink-dim);
  text-align: center;
}
.status-dot-sec {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: var(--success);
  box-shadow: 0 0 6px rgba(16, 185, 129, 0.6);
  flex-shrink: 0;
}

/* Back Link */
.back-link-wrap {
  text-align: center;
  margin-top: 18px;
}
.back-link {
  font-size: 0.8rem;
  font-weight: 500;
  color: var(--ink-muted);
  text-decoration: none;
  transition: color .15s ease;
  display: inline-flex;
  align-items: center;
  gap: 4px;
}
.back-link:hover {
  color: var(--blue);
  text-decoration: none;
}
</style>
</head>
<body>

<!-- Floating Theme Toggle -->
<button type="button" class="theme-toggle top-theme-toggle" id="themeToggleBtn" title="Toggle light / dark theme" aria-label="Toggle light / dark theme">
  <svg class="theme-toggle__sun" xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M4.93 19.07l1.41-1.41M17.66 6.34l1.41-1.41"/></svg>
  <svg class="theme-toggle__moon" xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>
</button>

<div class="login-card">
  <!-- Brand Header -->
  <div class="brand-header">
    <div class="brand-logo-wrap">
      <img src="BM-ForexHub-Logo-Circle.png" alt="BM Forex Hub Logo" class="brand-logo">
    </div>
    <div class="badge-admin">
      <span class="badge-admin-dot"></span>
      <span>Administrator Access</span>
    </div>
    <h1 class="login-title">Control Center Sign In</h1>
    <p class="login-desc">Enter your administrative credentials to manage trading signals, users, and subscriptions.</p>
  </div>

  <?php if (!empty($error)): ?>
    <div class="alert-error" role="alert">
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>
      <span><?php echo htmlspecialchars($error); ?></span>
    </div>
  <?php endif; ?>

  <form method="POST" action="">
    <!-- Username / Email Field -->
    <div class="form-field">
      <label for="username" class="field-label">Admin Email or Username</label>
      <div class="input-wrap">
        <svg class="input-icon" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"/><polyline points="22,6 12,13 2,6"/></svg>
        <input type="text" id="username" name="username" class="form-input" autocomplete="username" required autofocus
               placeholder="admin@bmforexhub.exchange"
               value="<?php echo htmlspecialchars($_POST['username'] ?? ''); ?>">
      </div>
    </div>

    <!-- Password Field -->
    <div class="form-field">
      <label for="password" class="field-label">Security Password</label>
      <div class="input-wrap">
        <svg class="input-icon" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="11" width="18" height="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>
        <input type="password" id="password" name="password" class="form-input form-input--pwd" autocomplete="current-password" required placeholder="••••••••••••">
        <button type="button" class="pwd-toggle-btn" id="pwdToggleBtn" aria-label="Toggle password visibility" onclick="togglePasswordVisibility()">
          <svg id="eyeIcon" xmlns="http://www.w3.org/2000/svg" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>
          <svg id="eyeOffIcon" style="display:none;" xmlns="http://www.w3.org/2000/svg" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"/><line x1="1" y1="1" x2="23" y2="23"/></svg>
        </button>
      </div>
    </div>

    <!-- Submit Action -->
    <button type="submit" class="btn-submit">
      <span>Authorize & Enter</span>
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round"><line x1="5" y1="12" x2="19" y2="12"/><polyline points="12 5 19 12 12 19"/></svg>
    </button>
  </form>

  <!-- Security Footnote -->
  <div class="security-footnote">
    <span class="status-dot-sec"></span>
    <span>Encrypted TLS 1.3 • Zero Password Storage • Audit Logged</span>
  </div>

  <div class="back-link-wrap">
    <a href="https://bmforexhub.vercel.app/" class="back-link">
      <span>← Return to Public Terminal</span>
    </a>
  </div>
</div>

<script>
function togglePasswordVisibility() {
  var pwdInput = document.getElementById('password');
  var eye = document.getElementById('eyeIcon');
  var eyeOff = document.getElementById('eyeOffIcon');
  if (pwdInput.type === 'password') {
    pwdInput.type = 'text';
    eye.style.display = 'none';
    eyeOff.style.display = 'block';
  } else {
    pwdInput.type = 'password';
    eye.style.display = 'block';
    eyeOff.style.display = 'none';
  }
}
</script>
<script src="js/motion.js" defer></script>
</body>
</html>
