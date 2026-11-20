# BM Forex Hub Admin — Sidebar Rollback Report

## 1. Executive Summary

- **Rollback Objective**: Revert all administrator dashboard sidebar modifications introduced by the latest sidebar restoration prompt back to the exact previous working implementation, appearance, behavior, dimensions, and interaction logic.
- **Authoritative Recovery Reference Commit**: `aa7a6c7642ec5680519a7a5af3e1bde1da356d58` (*"commit bm"*, Fri Nov 20 19:15:30 2026 +0300).
- **Project**: `C:\Users\Gackstone_Baraka\Downloads\NEW BM FOREX HUB`
- **Admin Target**: `https://admin.bmforexhub.exchange` / `arcadefx/admin/`
- **Status**: **100% REVERTED TO PREVIOUS WORKING STATE & FULLY VERIFIED**

---

## 2. Recovery Reference & Files Restored

Using Git object inspection against the last known working commit `aa7a6c7642ec5680519a7a5af3e1bde1da356d58`, the exact previous files were extracted and verified byte-for-byte:

| File Path | Previous State Restored | Rollback Action Taken | Verification |
|:---|:---|:---|:---:|
| `arcadefx/admin/css/admin.css` | Original compact rail ($72\text{px}$), original hover overlay with $80\text{ms}/180\text{ms}$ delay, static rail margin on `.main`. Removed pinned mode, `.sidebar.is-pinned`, `.sidebar-pin-btn`, and `body.sidebar-pinned .main`. | Restored from `aa7a6c7` | Identical to `aa7a6c7` (`git diff` clean) |
| `arcadefx/admin/index.php` | Original sidebar markup without `#sidebarPinBtn` and without custom `aria-label`/`aria-expanded` attributes. | Restored from `aa7a6c7` | Identical to `aa7a6c7` (`git diff` clean) |
| `arcadefx/admin/js/admin.js` | Original hover handlers ($80\text{ms}$ in / $180\text{ms}$ out), original sidebar toggle behavior, original history hash init. Removed `isSidebarPinned`, `setPinnedState`, `sidebarPinBtn` listener, and resize observer. | Restored from `aa7a6c7` | Identical to `aa7a6c7` (`git diff` clean) |
| `arcadefx/admin/index.html` | Compiled production HTML bundle regenerated from restored `index.php`. | Regenerated via `generate-html.js` | Identical to `aa7a6c7` (`git diff` clean) |

---

## 3. Behaviors Successfully Restored

1. **Original Sidebar Dimensions & Appearance**:
   - Collapsed rail width: $72\text{px}$ (`--sidebar-w-collapsed`).
   - Expanded width: $256\text{px}$ (`--sidebar-w-expanded`).
   - Content margin: $72\text{px}$ fixed rail (`margin-left: var(--sidebar-w-collapsed) !important`).
2. **Original Expand-on-Hover Animation**:
   - Expansion begins on mouse entry after $80\text{ms}$ debounce.
   - Smooth $240\text{ms}$ width transition (`cubic-bezier(0.4, 0, 0.2, 1)`) with elevation shadow (`0 16px 40px rgba(0, 0, 0, 0.55)`).
   - Labels and group headers fade in ($160\text{ms}$ ease, $60\text{ms}$ delay).
   - Smooth collapse on pointer leave after $180\text{ms}$ delay.
3. **Original Toggle Functionality**:
   - Desktop: `#sidebarToggle` toggles `.is-expanded` directly on `#sidebar`.
   - Mobile: `#sidebarToggle` opens/closes the off-canvas drawer with backdrop overlay.
   - **No new pinned sidebar state or pin buttons remain.**
4. **Original Mobile & Tablet Drawer**:
   - Off-canvas drawer (`transform: translateX(-100%)`) with dark blurred backdrop overlay.
   - Drawer dismissal via `#drawerCloseBtn`, `#sidebarOverlay`, and navigation item selection.
   - Real-time digital clock display in drawer header.

---

## 4. Strict Preservation of Unrelated Improvements

The rollback strictly targeted sidebar modifications. All critical production bug fixes and brand updates from prior maintenance sprints remain 100% intact:

1. **BM Forex Hub PWA Branding & Assets**:
   - Official circular crest (`BM-ForexHub-Logo-Circle.png`, $636\times 636\text{px}$, RGBA) preserved.
   - Complete multi-resolution icon set ($16\text{px}$ to $512\text{px}$) and Android safe-zone maskable icons in both `arcadefx/frontend/public/` and `arcadefx/admin/` preserved.
   - Web App Manifests (`manifest.webmanifest`, `manifest.json`) with `id: "bmforexhub-pwa-v3"`, `short_name: "BM Forex"` preserved.
   - Service worker cache busting (`bm-forexhub-static-cache-v3` and `bm-admin-shell-v3`) preserved.
2. **Admin Dashboard Runtime Unfreezing Fixes**:
   - `#pageTitle` null dereference guard in `admin.js` and `<span id="pageTitle" class="sr-only" aria-live="polite">` in `index.php` preserved (preventing the navigation freeze).
   - Safe dual-naming form lookups for Live Classes, Educational Articles, and Announcements preserved.
   - `admin-mobile.css` link preserved in `index.php`.
   - Table horizontal scroll wrap (`.table-wrap`, `min-width: 620px`) preserved.
3. **Database & Backend Architecture**:
   - Supabase project reference `rmnudqejyrrklltodiaf` unchanged.
   - Zero database records, authentication accounts, or RLS policies altered.

---

## 5. Build & Verification Results

| Verification Check | Target Command | Result |
|:---|:---|:---:|
| **Git Diff against Recovery Target (`aa7a6c7`)** | `git diff aa7a6c7 -- arcadefx/admin/` | **0 differences (Clean match)** |
| **Admin DOM Null-Safety Audit** | `node scripts/find_all_missing_dom.js` | **0 missing element lookups** (Clean) |
| **Admin Shell Verification** | `node arcadefx/admin/build.js --test` | **50/50 critical admin files verified** |
| **Backend API Production Bundle** | `npm run build:backend` | **Exit code 0** (Generated `app.bundle.js` $5,574.8\text{ KB}$) |
| **Frontend Production Build** | `npm run build:frontend` | **Exit code 0** (Vite transformed 2,381 modules, Workbox precached 135 entries) |

---

## 6. Conclusion & Acceptance Criteria Verification

- [x] Sidebar restored to its exact previous working implementation (`aa7a6c7`).
- [x] Previous sidebar appearance, dimensions, and styles restored.
- [x] Previous expand/collapse behavior restored.
- [x] Previous hover animation ($80\text{ms}$ in / $180\text{ms}$ out) restored.
- [x] Previous navigation behavior restored.
- [x] No new pinned-sidebar functionality remains.
- [x] No unrelated project modifications reverted.
- [x] BM Forex Hub branding remains intact.
- [x] PWA configuration remains intact.
- [x] Supabase integration remains intact.
- [x] All 19 dashboard modules remain accessible.
- [x] Production build succeeds.
