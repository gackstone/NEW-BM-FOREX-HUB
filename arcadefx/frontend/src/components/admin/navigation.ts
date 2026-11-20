import React from 'react';
import {
  LayoutDashboard,
  Activity,
  BookOpen,
  TrendingUp,
  Layers,
  Calendar,
  Scale,
  FileText,
  LineChart,
  Zap,
  Bot,
  Cpu,
  CreditCard,
  ShieldCheck,
  Settings,
  LogOut,
  ShieldAlert
} from 'lucide-react';
import { BOT_NAME } from '../../config/appConfig';

export interface AdminNavItem {
  id: string;
  name: string;
  to: string;
  icon: React.ComponentType<{ className?: string }>;
  badge?: string;
  adminOnly?: boolean;
  isAction?: boolean;
}

/**
 * Authoritative Master Navigation Configuration
 * Exact 16 items in strict order required by Phase 4:
 * 1. Dashboard
 * 2. Live Signal Grid
 * 3. Trading Journal
 * 4. Charts
 * 5. Order Book Intelligence
 * 6. Economic Calendar
 * 7. Currency Strength
 * 8. SEC & Politician Tracker
 * 9. Performance
 * 10. AI Coach
 * 11. BM Forex MT5 Bot
 * 12. MT5 Bridge
 * 13. Subscriptions & Billing
 * 14. KYC Verification
 * 15. Settings
 * 16. Sign Out
 */
export const ADMIN_PRIMARY_NAV_ITEMS: AdminNavItem[] = [
  { id: 'dashboard', name: 'Dashboard', to: '/dashboard', icon: LayoutDashboard },
  { id: 'signals', name: 'Live Signal Grid', to: '/signals', icon: Activity },
  { id: 'journal', name: 'Trading Journal', to: '/journal', icon: BookOpen },
  { id: 'charts', name: 'Charts', to: '/charts', icon: TrendingUp },
  { id: 'order-book', name: 'Order Book Intelligence', to: '/order-book', icon: Layers },
  { id: 'macro-calendar', name: 'Economic Calendar', to: '/macro-calendar', icon: Calendar },
  { id: 'currency-strength', name: 'Currency Strength', to: '/currency-strength', icon: Scale },
  { id: 'sec-tracker', name: 'SEC & Politician Tracker', to: '/sec-tracker', icon: FileText },
  { id: 'performance', name: 'Performance', to: '/performance', icon: LineChart },
  { id: 'ai-coach', name: 'AI Coach', to: '/ai-coach', icon: Zap },
  { id: 'mt5-bot', name: BOT_NAME || 'BM Forex MT5 Bot', to: '/bot', icon: Bot },
  { id: 'bridge', name: 'MT5 Bridge', to: '/bridge', icon: Cpu },
  { id: 'billing', name: 'Subscriptions & Billing', to: '/billing', icon: CreditCard },
  { id: 'kyc', name: 'KYC Verification', to: '/kyc', icon: ShieldCheck }
];

export const ADMIN_SETTINGS_ITEM: AdminNavItem = {
  id: 'settings',
  name: 'Settings',
  to: '/settings',
  icon: Settings,
  badge: '!'
};

export const ADMIN_SIGNOUT_ITEM: AdminNavItem = {
  id: 'sign-out',
  name: 'Sign Out',
  to: '#sign-out',
  icon: LogOut,
  isAction: true
};

export const ADMIN_TERMINAL_ITEM: AdminNavItem = {
  id: 'admin-terminal',
  name: 'Admin Terminal',
  to: '/admin',
  icon: ShieldAlert,
  adminOnly: true
};

/**
 * Complete list containing all 16 items in sequence for mobile drawers and linear iterations.
 */
export const ALL_ADMIN_NAV_ITEMS: AdminNavItem[] = [
  ...ADMIN_PRIMARY_NAV_ITEMS,
  ADMIN_SETTINGS_ITEM,
  ADMIN_SIGNOUT_ITEM
];
