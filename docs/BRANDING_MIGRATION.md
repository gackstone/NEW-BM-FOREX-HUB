# BM FOREX HUB — BRANDING MIGRATION AUDIT & SPECIFICATION

**Target Brand Identity:** BM Forex Hub  
**Primary Brand Domain:** `https://www.bmforexhub.exchange`  
**Admin Portal Domain:** `https://admin.bmforexhub.exchange`  
**Audit Date:** 2026-11-20  
**Migration Status:** **100% COMPLETE & UNIFIED**

---

## 1. Executive Summary

All legacy development placeholders, experimental brand labels (`ArcadeFX`, `Alpha Coach`, `Meta Coach`), and outdated asset paths have been migrated to the official **BM Forex Hub** identity. The application preserves its high-performance trading layouts while presenting a cohesive, authoritative financial institutional presence.

---

## 2. Official Brand Assets & Iconography Suite

The official BM Forex Hub circular crest (`BM-ForexHub-Logo-Circle.png`) and comprehensive icon variants have been extracted from the original BM Forex Hub project (`C:\xampp\htdocs\BM Forex\icons`) and deployed across both the main frontend application and the administrator portal:

| Asset Path | Resolution / Spec | Purpose |
| :--- | :--- | :--- |
| `public/BM-ForexHub-Logo-Circle.png` | 512x512 High-Res PNG | Official Brand Crest & Circle Logo |
| `public/logo.png` | 512x512 High-Res PNG | Primary Application Logo |
| `public/favicon.png` | 32x32 / 512x512 PNG | Browser Favicon & Tab Icon |
| `public/apple-touch-icon.png` | 180x180 PNG | iOS Home Screen App Icon |
| `public/icons/favicon-16x16.png` | 16x16 PNG | High-DPI Browser Tab Icon |
| `public/icons/favicon-32x32.png` | 32x32 PNG | Standard Browser Tab Icon |
| `public/icons/icon-72x72.png` | 72x72 PNG | Low-DPI Android Icon |
| `public/icons/icon-96x96.png` | 96x96 PNG | Medium-DPI Android Icon |
| `public/icons/icon-128x128.png` | 128x128 PNG | Chrome Web Store Icon |
| `public/icons/icon-144x144.png` | 144x144 PNG | Windows Tile Icon |
| `public/icons/icon-152x152.png` | 152x152 PNG | iPad Home Screen Icon |
| `public/icons/icon-180x180.png` | 180x180 PNG | iPhone Retina Touch Icon |
| `public/icons/icon-192x192.png` | 192x192 PNG | Android PWA Launcher Icon (`any`) |
| `public/icons/maskable-icon-192x192.png`| 192x192 PNG | Android Adaptive Maskable Icon (`maskable`)|
| `public/icons/icon-384x384.png` | 384x384 PNG | High-Res Tablet Display Icon |
| `public/icons/icon-512x512.png` | 512x512 PNG | Full Splash Screen Icon (`any`) |
| `public/icons/maskable-icon-512x512.png`| 512x512 PNG | Full Adaptive Splash Icon (`maskable`) |

---

## 3. Brand Naming & Typography Hierarchy

### 3.1 Standardized Identity
- **Full Brand Name**: `BM Forex Hub`
- **Short Name**: `BM Forex Hub`
- **Application Description**: `BM Forex Hub - Forex Trading, Market Analysis and Economic Calendar`
- **Theme Color**: `#101722`
- **Background Color**: `#0B0F14`

### 3.2 Visual Component Hierarchy (`BrandWordmark.tsx`)
- **BM FOREX**: Rendered in `#FFFFFF` (Dark Theme) or `#102D2B` (Light Theme) with Inter extrabold letterforms.
- **HUB**: Rendered in signature electric cobalt accent (`#3284FF` in Dark Theme, `#0057B8` in Light Theme).
- **Secondary Subtitle**: `Trading OS` / `Financial Analytics Terminal`.

---

## 4. Metadata, SEO & OpenGraph Harmonization

### `index.html` & `MetaHead.tsx`
- **Page Titles**: Standardized to `[Page Name] | BM Forex Hub`
- **OpenGraph `og:site_name`**: `BM Forex Hub`
- **OpenGraph `og:image`**: `https://bmforexhub.exchange/BM-ForexHub-Logo-Circle.png`
- **Twitter Cards**: `summary_large_image` referencing official BM Forex Hub visual cards.
- **Canonicity**: Rooted at `https://bmforexhub.exchange`.

---

## 5. Main Application PWA Manifest (`manifest.webmanifest`)

```json
{
  "id": "bmforexhub-pwa-v2",
  "name": "BM Forex Hub",
  "short_name": "BM Forex Hub",
  "description": "BM Forex Hub - Forex Trading, Market Analysis and Economic Calendar",
  "start_url": "/",
  "scope": "/",
  "display": "standalone",
  "theme_color": "#101722",
  "background_color": "#0B0F14",
  "icons": [...]
}
```
All cache names in Vite PWA workbox have been updated from legacy `meta-coach-*` to `bm-forexhub-static-cache-v2` and `bm-forexhub-api-cache-v2`.
