# BM Forex Hub — PWA Branding Repair & Identity Correction

## Executive Summary

During production deployment, an identity inconsistency was identified between the main website and administrator portal:
- **Main Website PWA (`https://www.bmforexhub.exchange`)**: Visible UI displayed "BM Forex Hub", but when installed to a mobile home screen or desktop application drawer, it displayed the outdated **ArcadeFX** hexagon/controller logo.
- **Admin Dashboard PWA (`https://admin.bmforexhub.exchange`)**: Installed with the official **BM Forex Hub** circular crest.

This document details the complete forensic investigation, root cause discovery, asset regeneration pipeline, manifest re-architecting, and cache-busting implementation that permanently unifies the application identity under the authoritative **BM Forex Hub** brand.

---

## 1. Root Cause Analysis

### 1.1 The Stale Asset Generation Pipeline
In the codebase transition from ArcadeFX to BM Forex Hub:
- An asset generator script `arcadefx/scripts/generate_arcade_fx_assets.py` had previously been executed during early development.
- It derived all PWA icons (`pwa-192x192.png`, `pwa-512x512.png`, `apple-touch-icon.png`, and `icons/icon-*.png`) from `arcade_fx_badge_original.png`.
- When the frontend UI was updated to show the BM Forex Hub circle logo (`BM-ForexHub-Logo-Circle.png`), the underlying PWA icons in `arcadefx/frontend/public/` remained the compiled ArcadeFX assets.
- Furthermore, `arcadefx/frontend/vite.config.ts` configured the Vite PWA plugin (`VitePWA`) with the outdated app ID `arcade-fx-pwa` and static cache `arcadefx-static-cache-v1`.
- Because browsers and service workers strongly cache web app manifests and icon assets, installed PWAs and returning clients continued serving the cached ArcadeFX logo.

---

## 2. Authoritative Brand Assets

The official BM Forex Hub master graphic was confirmed as:
- **Source File**: `arcadefx/frontend/public/BM-ForexHub-Logo-Circle.png`
- **Dimensions**: $636 \times 636\text{ px}$
- **Format**: 32-bit PNG with full alpha channel
- **Visual Identity**: Official circular crest featuring twin golden trading horns/bull crest, bold "BM" typography, and dark background (`#0B0F14`) with blue accents (`#2563EB`).

---

## 3. Automated Icon Generation Pipeline

We created and executed a dedicated Pillow image processing script: `scripts/generate_bm_forexhub_pwa_icons.py`.

### 3.1 Standard Square Icons (Any Purpose)
Generated using high-quality Lanczos resampling across all standard platform resolutions:
- $16 \times 16\text{ px}$, $32 \times 32\text{ px}$, $48 \times 48\text{ px}$, $72 \times 72\text{ px}$
- $96 \times 96\text{ px}$, $128 \times 128\text{ px}$, $144 \times 144\text{ px}$, $152 \times 152\text{ px}$
- $180 \times 180\text{ px}$ (Apple Touch Icon)
- $192 \times 192\text{ px}$, $256 \times 256\text{ px}$, $384 \times 384\text{ px}$, $512 \times 512\text{ px}$

### 3.2 Android Maskable Icons (Safe Zone Padding)
Android 8.0+ adaptive icons clip icons into arbitrary OEM shapes (circles, squircles, rounded rectangles). To prevent clipping the crest perimeter:
- A square canvas filled with the authoritative background `#0B0F14` was created.
- The crest was scaled down to 80% diameter ($80\% \times 512 = 410\text{ px}$) and centered, creating a generous 10% outer safe zone.
- Outputs generated: `icon-maskable-192x192.png`, `icon-maskable-512x512.png`, `pwa-maskable-192x192.png`, `pwa-maskable-512x512.png`.

### 3.3 Multi-Resolution Windows Favicon
- Generated `favicon.ico` containing embedded $[16, 32, 48]\text{ px}$ mipmaps.
- Generated `favicon.png` ($32 \times 32\text{ px}$).

### 3.4 Target Directories
Assets were synchronized into both client destinations:
1. `arcadefx/frontend/public/` (Main Client)
2. `arcadefx/admin/` (Admin Panel)

---

## 4. Manifest & Service Worker Cache Invalidation

### 4.1 Main Website PWA Configuration
Updated `arcadefx/frontend/vite.config.ts`:
- **App ID**: `bmforexhub-pwa-v3`
- **Application Name**: `BM Forex Hub`
- **Short Name**: `BM Forex`
- **Description**: `BM Forex Hub — Forex Trading, Market Analysis and Economic Calendar.`
- **Theme Color**: `#0B0F14`
- **Background Color**: `#0B0F14`
- **Display**: `standalone`
- **Orientation**: `portrait-primary`
- **Cache Name**: `bm-forexhub-static-cache-v3` (Workbox cache busting)

Updated `arcadefx/frontend/public/manifest.webmanifest` and `arcadefx/frontend/public/manifest.json`:
- Synchronized `short_name: "BM Forex"`, `id: "bmforexhub-pwa-v3"`.
- Linked all icon definitions including `maskable` and `any` declarations.
- Updated `arcadefx/frontend/index.html` with explicit `<link rel="manifest" href="/manifest.webmanifest" />`.

### 4.2 Administrator PWA Configuration
Updated `arcadefx/admin/manifest.webmanifest` and `arcadefx/admin/manifest.json`:
- **App ID**: `bm-admin-pwa-v2`
- **Application Name**: `BM Forex Hub Admin`
- **Short Name**: `BM Admin`
- **Start URL**: `/admin/`
- **Theme Color**: `#101722`
- **Cache Name**: `bm-admin-shell-v3` in `arcadefx/admin/sw.js`

### 4.3 Stale Legacy Fallback Neutralization
To eliminate regressions where old cached components or 3rd-party modules load obsolete image paths:
- `arcadefx/frontend/public/brand/bmforexhub-logo.png`
- `arcadefx/frontend/public/brand/arcadefx-logo.png`
- `arcadefx/frontend/public/brand/arcade-fx-badge.png`
- `arcadefx/frontend/public/brand/arcade-fx-mark.png`
- `arcadefx/admin/arcade-fx-badge.png`
All were backed up and overwritten with the authoritative BM Forex Hub circle crest.

---

## 5. Verification & Build Results

1. **Frontend Production Build**: `npm run build:frontend` executed via Vite v6.4.6.
   - Generated `dist/manifest.webmanifest` and `dist/sw.js` with 135 precached assets.
   - PWA registration verified clean with zero build warnings.
2. **Admin Verification**: `node arcadefx/admin/build.js --test` verified all 50 critical files and icons.
