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
  ShieldAlert,
  Users
} from 'lucide-react';
import { BOT_NAME } from './appConfig';
import {
  ADMIN_PRIMARY_NAV_ITEMS,
  ADMIN_SETTINGS_ITEM,
  ADMIN_SIGNOUT_ITEM,
  ADMIN_TERMINAL_ITEM,
  ALL_ADMIN_NAV_ITEMS,
  AdminNavItem
} from '../components/admin/navigation';

export type { AdminNavItem };
export {
  ADMIN_PRIMARY_NAV_ITEMS,
  ADMIN_SETTINGS_ITEM,
  ADMIN_SIGNOUT_ITEM,
  ADMIN_TERMINAL_ITEM,
  ALL_ADMIN_NAV_ITEMS
};

export interface NavItemConfig {
  id: string;
  name: string;
  to: string;
  icon: React.ComponentType<{ className?: string }>;
  badge?: string;
  adminOnly?: boolean;
}

export interface NavGroupConfig {
  id: string;
  name: string;
  icon: React.ComponentType<{ className?: string }>;
  items: NavItemConfig[];
  basePaths: string[];
}

/**
 * Primary navigation aligned with centralized 16-item configuration
 */
export const PRIMARY_NAV_ITEMS: NavItemConfig[] = ADMIN_PRIMARY_NAV_ITEMS;

export const MARKET_INTEL_GROUP: NavGroupConfig = {
  id: 'market-intel',
  name: 'Market Intelligence',
  icon: TrendingUp,
  basePaths: ['/signals', '/charts', '/order-book', '/macro-calendar', '/currency-strength', '/sec-tracker'],
  items: [
    { id: 'signals', name: 'Live Signal Grid', to: '/signals', icon: Activity },
    { id: 'charts', name: 'Charts', to: '/charts', icon: TrendingUp },
    { id: 'order-book', name: 'Order Book Intelligence', to: '/order-book', icon: Layers },
    { id: 'macro-calendar', name: 'Economic Calendar', to: '/macro-calendar', icon: Calendar },
    { id: 'currency-strength', name: 'Currency Strength', to: '/currency-strength', icon: Scale },
    { id: 'sec-tracker', name: 'SEC & Politician Tracker', to: '/sec-tracker', icon: FileText }
  ]
};

export const BOTTOM_NAV_ITEMS: NavItemConfig[] = [
  { id: 'billing', name: 'Subscriptions & Billing', to: '/billing', icon: CreditCard },
  { id: 'kyc', name: 'KYC Verification', to: '/kyc', icon: ShieldCheck },
  { id: 'community', name: 'Our Community', to: '/community', icon: Users },
  { id: 'settings', name: 'Settings', to: '/settings', icon: Settings, badge: '!' },
  { id: 'admin', name: 'Admin Terminal', to: '/admin', icon: ShieldAlert, adminOnly: true }
];
