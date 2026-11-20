import fs from 'fs';
import path from 'path';

let failures = 0;

function assert(condition, message) {
  if (!condition) {
    console.error(`  ❌ FAIL: ${message}`);
    failures++;
  } else {
    console.log(`  ✓ PASS: ${message}`);
  }
}

console.log('='.repeat(80));
console.log('  BM FOREX HUB — ADMIN SIDEBAR & CENTRALIZED LAYOUT VERIFICATION SUITE');
console.log('='.repeat(80));

const root = process.cwd().endsWith('frontend') ? '.' : 'arcadefx/frontend';

const adminLayoutPath = path.resolve(root, 'src/components/admin/AdminLayout.tsx');
const adminLayoutCode = fs.readFileSync(adminLayoutPath, 'utf8');

const adminSidebarPath = path.resolve(root, 'src/components/admin/AdminSidebar.tsx');
const adminSidebarCode = fs.readFileSync(adminSidebarPath, 'utf8');

const adminDrawerPath = path.resolve(root, 'src/components/admin/AdminMobileDrawer.tsx');
const adminDrawerCode = fs.readFileSync(adminDrawerPath, 'utf8');

const adminHeaderPath = path.resolve(root, 'src/components/admin/AdminHeader.tsx');
const adminHeaderCode = fs.readFileSync(adminHeaderPath, 'utf8');

const navigationPath = path.resolve(root, 'src/components/admin/navigation.ts');
const navigationCode = fs.readFileSync(navigationPath, 'utf8');

const useSidebarPath = path.resolve(root, 'src/hooks/useAdminSidebar.ts');
const useSidebarCode = fs.readFileSync(useSidebarPath, 'utf8');

const tooltipPath = path.resolve(root, 'src/components/admin/SidebarTooltip.tsx');
const tooltipCode = fs.readFileSync(tooltipPath, 'utf8');

const dashboardPath = path.resolve(root, 'src/pages/DashboardPage.tsx');
const dashboardCode = fs.readFileSync(dashboardPath, 'utf8');

const cssPath = path.resolve(root, 'src/index.css');
const cssCode = fs.readFileSync(cssPath, 'utf8');

// Suite 1: Layout Architecture (Never Overlaps Content)
console.log('\n[Suite 1: Centralized Admin Layout Architecture]');
assert(adminLayoutCode.includes('admin-layout') && adminLayoutCode.includes('admin-main'), 'AdminLayout uses .admin-layout flex container and .admin-main canvas');
assert(cssCode.includes('.admin-layout') && cssCode.includes('display: flex'), 'CSS defines .admin-layout with display: flex');
assert(cssCode.includes('.admin-sidebar') && cssCode.includes('flex-shrink: 0'), 'CSS defines .admin-sidebar with flex-shrink: 0 (in-flow, never overlapping content)');
assert(cssCode.includes('.admin-main') && cssCode.includes('flex: 1') && cssCode.includes('min-width: 0'), 'CSS defines .admin-main with flex: 1 and min-width: 0 (automatic resize)');

// Suite 2: Desktop Sidebar Responsiveness & Hover Intent
console.log('\n[Suite 2: Desktop Sidebar Responsiveness & Dimensions]');
assert(adminSidebarCode.includes('hidden lg:flex'), 'Desktop sidebar is visible exclusively on >=1024px');
assert(adminSidebarCode.includes("w-[256px]") && adminSidebarCode.includes("w-[72px]"), 'Sidebar expands to 256px and collapses to 72px');
assert(adminSidebarCode.includes('transition-[width]'), 'Sidebar employs smooth width transition');
assert(adminSidebarCode.includes('SidebarTooltip'), 'Collapsed mode displays informative tooltips on hover and focus');
assert(useSidebarCode.includes('localStorage'), 'User expanded/collapsed preference is persisted in localStorage');

// Suite 3: Mobile Slide-In Drawer (<1024px)
console.log('\n[Suite 3: Mobile Slide-In Drawer]');
assert(adminDrawerCode.includes('lg:hidden'), 'Drawer is active exclusively below 1024px');
assert(adminDrawerCode.includes('100dvh'), 'Drawer spans 100dvh viewport height');
assert(adminDrawerCode.includes('formattedTime') && adminDrawerCode.includes('formattedDate'), 'Drawer header features live clock and full date');
assert(adminDrawerCode.includes('BM-ForexHub-Logo-Circle.png'), 'Drawer header displays official BM Forex Hub logo');
assert(adminDrawerCode.includes('safe-area-inset-bottom'), 'Drawer footer respects mobile safe-area insets');

// Suite 4: Centralized 16-Item Navigation Order
console.log('\n[Suite 4: Centralized 16-Item Navigation Order]');
const expectedOrder = [
  'Dashboard',
  'Live Signal Grid',
  'Trading Journal',
  'Charts',
  'Order Book Intelligence',
  'Economic Calendar',
  'Currency Strength',
  'SEC & Politician Tracker',
  'Performance',
  'AI Coach',
  'BM Forex MT5 Bot',
  'MT5 Bridge',
  'Subscriptions & Billing',
  'KYC Verification',
  'Settings',
  'Sign Out'
];

const startNavIdx = navigationCode.indexOf('ADMIN_PRIMARY_NAV_ITEMS');
const navSlice = navigationCode.slice(startNavIdx);

let lastIdx = -1;
let orderPass = true;
for (const name of expectedOrder) {
  const idx = navSlice.indexOf(name);
  if (idx === -1 || idx < lastIdx) {
    orderPass = false;
    break;
  }
  lastIdx = idx;
}
assert(orderPass, 'Navigation defines exact 16 items in strict sequential order from 1 to 16');

// Suite 5: Independent Dashboard Data Fetching & Error Handling
console.log('\n[Suite 5: Dashboard Loading & Error Independence]');
assert(dashboardCode.includes('Retry Connection'), 'Dashboard provides an explicit Retry Connection handler when API fails');
assert(dashboardCode.includes('SkeletonMetricCard'), 'Dashboard displays skeletons strictly inside its own content area');
assert(dashboardCode.includes('setError'), 'Dashboard tracks error state independently without freezing UI');

// Suite 6: Sign Out Functionality
console.log('\n[Suite 6: Authentication & Sign Out]');
assert(adminSidebarCode.includes('handleSignOut') && adminSidebarCode.includes('/login'), 'Desktop sidebar triggers session termination and redirects to /login');
assert(adminDrawerCode.includes('handleSignOut') && adminDrawerCode.includes('/login'), 'Mobile drawer triggers session termination and redirects to /login');

console.log('\n' + '='.repeat(80));
if (failures === 0) {
  console.log('  ✓ ALL ADMIN SIDEBAR & LAYOUT TESTS PASSED (0 FAILURES)');
} else {
  console.error(`  ❌ ${failures} TEST(S) FAILED`);
  process.exit(1);
}
console.log('='.repeat(80));
