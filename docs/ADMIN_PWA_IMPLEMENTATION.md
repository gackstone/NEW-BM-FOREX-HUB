# BM FOREX HUB ADMIN — PROGRESSIVE WEB APP (PWA) IMPLEMENTATION

**Admin Application Host:** `admin.bmforexhub.exchange`  
**Application Identity:** `BM Forex Hub Admin` (`BM Admin`)  
**Service Worker Version:** `bm-admin-shell-v2`  
**Implementation Status:** **FULLY IMPLEMENTED & SECURITY COMPLIANT**

---

## 1. Executive Summary

The BM Forex Hub Administrator Dashboard at `admin.bmforexhub.exchange` is now independently installable as a Progressive Web App across Windows (Chrome/Edge), macOS, Android, and iOS. It features an isolated application manifest, dedicated service worker, offline fallback shell, and an interactive installation banner.

---

## 2. Independent Application Identity & Manifest

Unlike the trader-facing terminal, the administration portal operates under its own PWA manifest (`arcadefx/admin/manifest.webmanifest` and `manifest.json`), preventing scope collision and credential leakage:

| Property | Value | Notes |
| :--- | :--- | :--- |
| **`id`** | `bm-admin-pwa-v1` | Unique application ID |
| **`name`** | `BM Forex Hub Admin` | Full desktop launcher name |
| **`short_name`** | `BM Admin` | Mobile home screen label |
| **`description`** | `BM Forex Hub Administration and Management Portal` | System description |
| **`start_url`** | `./` | Loads authenticated dashboard root |
| **`scope`** | `./` | Confined strictly to admin subpath / subdomain |
| **`display`** | `standalone` | Native window without browser address bar |
| **`theme_color`** | `#101722` | Admin navy title bar |
| **`background_color`** | `#0B0F14` | Void splash background |

---

## 3. Strict Security Service Worker Architecture (`sw.js`)

In accordance with institutional financial data security standards, the admin service worker enforces a zero-cache policy on sensitive endpoints:

```
                          ┌─────────────────────────────┐
                          │   Admin Browser Request     │
                          └──────────────┬──────────────┘
                                         │
                   ┌─────────────────────┴─────────────────────┐
                   │                                           │
         Is Private Endpoint?                          Static Asset?
   (Supabase /rest/v1/, api/*.php,              (CSS, JS Shell, Fonts, Icons)
   auth tokens, query params)                                  │
                   │                                           ▼
                   ▼                             ┌───────────────────────────┐
     ┌───────────────────────────┐               │     Cache-First with      │
     │      NETWORK ONLY         │               │     Network Fallback      │
     │  (Never enters Cache)     │               └───────────────────────────┘
     └─────────────┬─────────────┘
                   │
                   ▼ (If Offline)
     ┌───────────────────────────┐
     │ Renders offline.html      │
     │ (No stale private records)│
     └───────────────────────────┘
```

### Prohibited from Cache Storage
- `https://*.supabase.co/rest/v1/*` (Profiles, payments, subscriptions, audit logs)
- `/api/*.php` (KYC management, user management, indicator access)
- Supabase Auth tokens and user credentials
- Sensitive financial metrics and KYC session inspection payloads

---

## 4. Responsive Installation Banner (`pwa-install.js`)

### 4.1 Chrome, Edge, and Android (Native Install Prompt)
- The script intercepts the browser's `beforeinstallprompt` event and prevents the default mini-infobar.
- After a 1.5-second layout stabilization delay, it slides in a floating, non-intrusive card at the bottom right.
- Displays official circle logo, title "Install BM Forex Hub Admin", description, "Later" button, and "Install App" button.
- Invokes native `prompt()` on user click; handles accepted and dismissed states.

### 4.2 iOS Safari Support
- iOS Safari does not support `beforeinstallprompt`. The script detects iOS Safari (`/iphone|ipad|ipod/i`) when running in browser mode and presents a 3-step visual instruction modal:
  1. Tap the Safari **Share** icon.
  2. Select **Add to Home Screen**.
  3. Confirm **Add** in the top right.

### 4.3 Standalone & Dismissal Guards
- **Installed Detection**: Checks `window.matchMedia('(display-mode: standalone)').matches` and `navigator.standalone`. If running as an installed PWA, all install banners are suppressed.
- **7-Day Snooze**: Dismissing the banner records a timestamp in `localStorage.getItem('bm_admin_pwa_dismissed')`, suppressing prompts for 7 days.
- **Manual Trigger**: Exposes `window.triggerBmAdminPwaInstall()` for manual triggering from navigation or profile settings.
