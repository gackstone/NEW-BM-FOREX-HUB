# BM Forex Hub — PWA Asset Audit & Inventory

## 1. Overview

This document provides a forensic inventory of all icon, splash, and branding assets in the BM Forex Hub production workspaces:
- Main Client Workspace: `arcadefx/frontend/public/`
- Administrator Workspace: `arcadefx/admin/`

All assets have been generated directly from the authoritative high-resolution master file:
`arcadefx/frontend/public/BM-ForexHub-Logo-Circle.png` ($636 \times 636\text{ px}$, RGBA, 32-bit).

---

## 2. Main Frontend PWA Assets (`arcadefx/frontend/public/`)

| Relative Path | Dimensions | Channels | Purpose / Target Platform | Verification Status |
|:---|:---:|:---:|:---|:---:|
| `BM-ForexHub-Logo-Circle.png` | $636 \times 636$ | RGBA | Authoritative Master Crest | Verified Master |
| `favicon.ico` | Multi (16,32,48) | RGBA | Windows Browser Tab Icon | Verified Multi-res |
| `favicon.png` | $32 \times 32$ | RGBA | Standard Web Favicon | Verified |
| `apple-touch-icon.png` | $180 \times 180$ | RGBA | iOS Safari Home Screen Bookmark | Verified |
| `pwa-192x192.png` | $192 \times 192$ | RGBA | Standard PWA Splash / Launcher (`any`) | Verified |
| `pwa-512x512.png` | $512 \times 512$ | RGBA | High-DPI PWA Launcher (`any`) | Verified |
| `pwa-maskable-192x192.png` | $192 \times 192$ | RGBA | Android Adaptive Icon (`maskable`, 10% safe zone) | Verified |
| `pwa-maskable-512x512.png` | $512 \times 512$ | RGBA | Android High-DPI Adaptive Icon (`maskable`) | Verified |
| `icons/icon-16x16.png` | $16 \times 16$ | RGBA | Favicon Mini | Verified |
| `icons/icon-32x32.png` | $32 \times 32$ | RGBA | Standard Web Desktop | Verified |
| `icons/icon-48x48.png` | $48 \times 48$ | RGBA | Android Legacy Taskbar | Verified |
| `icons/icon-72x72.png` | $72 \times 72$ | RGBA | Android Low-Density Launcher | Verified |
| `icons/icon-96x96.png` | $96 \times 96$ | RGBA | Android Medium-Density Launcher | Verified |
| `icons/icon-128x128.png` | $128 \times 128$ | RGBA | Chrome Web Store / Desktop Shortcut | Verified |
| `icons/icon-144x144.png` | $144 \times 144$ | RGBA | Windows Tile / Android High-DPI | Verified |
| `icons/icon-152x152.png` | $152 \times 152$ | RGBA | iPad Touch Icon | Verified |
| `icons/icon-180x180.png` | $180 \times 180$ | RGBA | iPhone Retina Display | Verified |
| `icons/icon-192x192.png` | $192 \times 192$ | RGBA | Android xxhdpi Launcher | Verified |
| `icons/icon-256x256.png` | $256 \times 256$ | RGBA | Windows App Package Standard | Verified |
| `icons/icon-384x384.png` | $384 \times 384$ | RGBA | Android xxxhdpi Launcher | Verified |
| `icons/icon-512x512.png` | $512 \times 512$ | RGBA | Google Play / Full PWA Launcher | Verified |
| `icons/icon-maskable-192x192.png` | $192 \times 192$ | RGBA | Maskable Icon (safe zone padded) | Verified |
| `icons/icon-maskable-512x512.png` | $512 \times 512$ | RGBA | Maskable Icon (safe zone padded) | Verified |

---

## 3. Administrator PWA Assets (`arcadefx/admin/`)

| Relative Path | Dimensions | Channels | Purpose / Target Platform | Verification Status |
|:---|:---:|:---:|:---|:---:|
| `BM-ForexHub-Logo-Circle.png` | $636 \times 636$ | RGBA | Admin Master Crest & Brand Header | Verified Master |
| `favicon.ico` | Multi (16,32,48) | RGBA | Admin Portal Browser Favicon | Verified Multi-res |
| `favicon.png` | $32 \times 32$ | RGBA | Admin Portal Tab Icon | Verified |
| `apple-touch-icon.png` | $180 \times 180$ | RGBA | iOS Safari Admin Shortcut | Verified |
| `pwa-192x192.png` | $192 \times 192$ | RGBA | Admin PWA Launcher (`any`) | Verified |
| `pwa-512x512.png` | $512 \times 512$ | RGBA | Admin PWA High-DPI Launcher (`any`) | Verified |
| `pwa-maskable-192x192.png` | $192 \times 192$ | RGBA | Android Adaptive Admin Icon (`maskable`) | Verified |
| `pwa-maskable-512x512.png` | $512 \times 512$ | RGBA | Android High-DPI Admin Icon (`maskable`) | Verified |
| `icons/icon-16x16.png` through `512x512.png` | (13 sizes) | RGBA | Complete Responsive Icon Hierarchy | Verified (13/13) |

---

## 4. Legacy Fallback Aliases (Overridden to Prevent Stale Renders)

To safeguard against hardcoded paths in legacy templates, the following alias files were synchronized with the official BM Forex Hub crest:

1. `arcadefx/frontend/public/brand/bmforexhub-logo.png` ($636 \times 636$)
2. `arcadefx/frontend/public/brand/arcadefx-logo.png` ($636 \times 636$)
3. `arcadefx/frontend/public/brand/arcade-fx-badge.png` ($636 \times 636$)
4. `arcadefx/frontend/public/brand/arcade-fx-mark.png` ($636 \times 636$)
5. `arcadefx/admin/arcade-fx-badge.png` ($636 \times 636$)

---

## 5. Web App Manifest Audit Comparison

| Attribute | Main Website (`/manifest.webmanifest`) | Administrator Portal (`/admin/manifest.webmanifest`) |
|:---|:---|:---|
| `id` | `bmforexhub-pwa-v3` | `bm-admin-pwa-v2` |
| `name` | `BM Forex Hub` | `BM Forex Hub Admin` |
| `short_name` | `BM Forex` | `BM Admin` |
| `start_url` | `/` | `/admin/` |
| `scope` | `/` | `/admin/` |
| `display` | `standalone` | `standalone` |
| `theme_color` | `#0B0F14` | `#101722` |
| `background_color` | `#0B0F14` | `#101722` |
| `icons count` | 15 definitions (any + maskable) | 15 definitions (any + maskable) |
| `service_worker` | `dist/sw.js` (Workbox cache v3) | `sw.js` (`bm-admin-shell-v3`) |
