# BM FOREX HUB — BRAND CONSOLIDATION AUDIT & IDENTITY VERIFICATION

---

## 1. Brand Identity Standards

- **Authoritative Platform Name:** **BM FOREX HUB**
- **Public Domain:** `https://bmforexhub.exchange` (with fallback alias `https://arcadefx.live`)
- **Tagline:** *Professional MT5 Bot Management & Forex Intelligence OS*
- **Primary Brand Color:** Deep Gold (`#D4AF37` / `#F59E0B`) with Neon Blue (`#3B82F6`) and Obsidian Dark Base (`#060709`)
- **Official Logo Mark:** High-resolution circular gold emblem (`/BM-ForexHub-Logo-Circle.png`)
- **Official Wordmark:** `BM FOREX HUB` with stylized `HUB` accent

---

## 2. Brand Replacement Ledger

All customer-facing occurrences of legacy "Arcade Fx", "ArcadeFX", and "Meta Coach" have been systematically audited and updated:

| Surface / File | Prior Value | Updated Canonical Value | Verification |
| :--- | :--- | :--- | :--- |
| **`index.html`** | `<link rel="icon" href="/assets/arcadefx-logo.svg">` | `<link rel="icon" type="image/png" href="/BM-ForexHub-Logo-Circle.png">` | Verified |
| **`index.html`** | Title: `BM Forex Hub — MT5 Bot Management & Performance OS` | Preserved canonical BM Forex Hub title & OpenGraph metadata | Verified |
| **`MetaHead.tsx`** | `const DEFAULT_OG_IMAGE = .../arcade-fx-og.png` | `const DEFAULT_OG_IMAGE = .../BM-ForexHub-Logo-Circle.png` | Verified |
| **`MetaHead.tsx`** | Suffix: `| Arcade Fx` | Suffix: `| BM Forex Hub` | Verified |
| **`MetaHead.tsx`** | `og:site_name`: `Arcade Fx` | `og:site_name`: `BM Forex Hub` | Verified |
| **`Sidebar.tsx`** | Desktop Label: `Arcade Fx` | Desktop Label: `BM Forex Hub` | Verified |
| **`Sidebar.tsx`** | Logo Badge: `/brand/arcade-fx-badge.png` | Circular Mark: `/BM-ForexHub-Logo-Circle.png` | Verified |
| **`AuthLayout.tsx`** | Accessibility: `Go to Arcade Fx home` | Accessibility: `Go to BM Forex Hub home` | Verified |
| **`Navbar.tsx`** | `Arcade Fx Instant Navigation` | `BM Forex Hub Instant Navigation` | Verified |
| **`ChatComposer.tsx`** | `ArcadeFx analyzes trading journals...` | `BM Forex Hub analyzes trading journals...` | Verified |
| **`InstallPrompt.tsx`**| `Install Arcade Fx` | `Install BM Forex Hub` | Verified |
| **`NotificationPrompt`**| `even when ArcadeFX.live is running...` | `even when BM Forex Hub is running...` | Verified |
| **`AICoachPage.tsx`** | Title: `ArcadeFx AI Trading Coach` | Title: `BM Forex Hub AI Trading Coach` | Verified |
| **`AICoachPage.tsx`** | Subtitle: `ArcadeFx AI Assistant` | Subtitle: `BM Forex Hub AI Assistant` | Verified |
| **`LoginPage.tsx`** | Title: `Sign In — Arcade Fx Trading OS` | Title: `Sign In — BM Forex Hub Trading OS` | Verified |
| **`RegisterPage.tsx`** | Title: `Sign Up — Arcade Fx Trading OS` | Title: `Sign Up — BM Forex Hub Trading OS` | Verified |
| **`ForgotPasswordPage`**| Title: `Forgot Password — Arcade Fx` | Title: `Forgot Password — BM Forex Hub` | Verified |
| **`ResetPasswordPage`** | Title: `Set New Password — Arcade Fx` | Title: `Set New Password — BM Forex Hub` | Verified |
| **`LandingPage.tsx`** | Subhead: `Arcade Fx OS v1.0.6` | Subhead: `BM Forex Hub OS v2.0.0` | Verified |
| **`PricingPage.tsx`** | `Official Commercial Catalog · ArcadeFX...` | `Official Commercial Catalog · BM Forex Hub` | Verified |
| **`PublicFooter.tsx`** | Disclaimer: `Arcade Fx is a software tool...`| Disclaimer: `BM Forex Hub is a software tool...` | Verified |
| **`TermsPage.tsx`** | `Arcade Fx` throughout | `BM Forex Hub` throughout | Verified |
| **`PrivacyPolicyPage`**| `Arcade Fx` throughout | `BM Forex Hub` throughout | Verified |
| **`CookiePolicyPage`** | `Arcade Fx` throughout | `BM Forex Hub` throughout | Verified |
| **`DisclaimerPage`** | `Arcade Fx` throughout | `BM Forex Hub` throughout | Verified |

---

## 3. Retained Internal Identifiers

In accordance with strict system stability guidelines, internal code identifiers that do not face end-users have been preserved where renaming would introduce unnecessary regression risks:
- Local storage key prefixes (`arcadefx_theme`, `arcadefx_chart_workspace_v1`)
- Internal folder names (`arcadefx/`, `arcadefx/backend`, `arcadefx/frontend`)
- MT5 deep link protocol handlers (`arcadefx-companion://open`)
- Legacy repository release endpoints
