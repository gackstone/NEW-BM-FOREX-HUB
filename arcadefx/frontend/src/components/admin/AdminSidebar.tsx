import React, { useCallback } from 'react';
import { NavLink, useLocation, useNavigate } from 'react-router-dom';
import {
  PanelLeftClose,
  PanelLeftOpen,
  LogOut,
  Settings,
  ShieldAlert
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import {
  ADMIN_PRIMARY_NAV_ITEMS,
  ADMIN_SETTINGS_ITEM,
  ADMIN_TERMINAL_ITEM,
  AdminNavItem
} from './navigation';
import { SidebarTooltip } from './SidebarTooltip';

export interface AdminSidebarProps {
  isExpanded: boolean;
  isHovered: boolean;
  isEffectiveExpanded: boolean;
  onToggleExpand: () => void;
  onPointerEnter: (e: React.PointerEvent) => void;
  onPointerLeave: (e: React.PointerEvent) => void;
}

export const AdminSidebar: React.FC<AdminSidebarProps> = ({
  isExpanded,
  isHovered,
  isEffectiveExpanded,
  onToggleExpand,
  onPointerEnter,
  onPointerLeave
}) => {
  const auth = useAuth() as ReturnType<typeof useAuth> & {
    logout?: () => unknown;
    signOut?: () => unknown;
  };
  const { user } = auth;
  const location = useLocation();
  const navigate = useNavigate();

  const handleSignOut = useCallback(async () => {
    try {
      const fn = auth.logout ?? auth.signOut;
      if (fn) {
        await fn();
      }
    } catch (err) {
      console.warn('[AdminSidebar] Error during sign-out:', err);
    } finally {
      navigate('/login', { replace: true });
    }
  }, [auth, navigate]);

  const isRouteActive = useCallback((to: string) => {
    if (to === '/dashboard') {
      return location.pathname === '/dashboard';
    }
    return location.pathname === to || location.pathname.startsWith(to + '/');
  }, [location.pathname]);

  const isSettingsActive = location.pathname.startsWith('/settings');

  return (
    <aside
      aria-label="Administrator Navigation"
      onPointerEnter={onPointerEnter}
      onPointerLeave={onPointerLeave}
      className={`admin-sidebar hidden lg:flex flex-col shrink-0 h-[100dvh] bg-surface border-r border-border select-none z-30 transition-[width] duration-250 ease-in-out ${
        isEffectiveExpanded ? 'w-[256px]' : 'w-[72px]'
      }`}
    >
      {/* 1. Brand & Collapse/Expand Header (Height: 64px, perfectly aligned with AdminHeader) */}
      <div className="h-16 min-h-[64px] border-b border-border flex items-center justify-between px-3 shrink-0 overflow-hidden">
        <NavLink
          to="/dashboard"
          className="flex items-center min-w-0 h-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary rounded-lg group"
          aria-label="BM Forex Hub Dashboard"
        >
          {/* Logo Crest */}
          <div className="w-[48px] h-full flex items-center justify-center shrink-0">
            <div className="w-9 h-9 min-w-[36px] min-h-[36px] rounded-lg bg-surface-secondary border border-border flex items-center justify-center overflow-hidden shrink-0 group-hover:scale-105 transition-transform duration-150">
              <img
                src="/BM-ForexHub-Logo-Circle.png"
                alt="BM Forex Hub"
                width={22}
                height={22}
                className="w-5.5 h-5.5 object-contain"
                onError={(e) => {
                  e.currentTarget.src = '/BM-ForexHub-Logo-Circle.png';
                }}
              />
            </div>
          </div>

          {/* Brand Wordmark (visible in expanded state) */}
          <div
            className={`flex flex-col pl-2 min-w-0 transition-opacity duration-200 overflow-hidden ${
              isEffectiveExpanded ? 'opacity-100' : 'opacity-0 pointer-events-none'
            }`}
          >
            <span className="font-heading font-extrabold text-[15px] tracking-tight text-[#102D2B] dark:text-white whitespace-nowrap truncate">
              BM FOREX <span className="text-[#0057B8] dark:text-[#3284FF] font-black">HUB</span>
            </span>
            <span className="text-[10px] font-mono tracking-wider text-content-muted uppercase">
              Admin OS
            </span>
          </div>
        </NavLink>

        {/* Toggle Collapse/Expand Button (visible in expanded state or on hover) */}
        {isEffectiveExpanded && (
          <button
            type="button"
            onClick={onToggleExpand}
            aria-label={isExpanded ? 'Collapse sidebar' : 'Keep sidebar expanded'}
            title={isExpanded ? 'Collapse sidebar' : 'Keep sidebar expanded'}
            className="p-1.5 rounded-lg text-content-muted hover:text-content-primary hover:bg-surface-secondary transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary shrink-0"
          >
            {isExpanded ? (
              <PanelLeftClose className="w-4 h-4" />
            ) : (
              <PanelLeftOpen className="w-4 h-4 text-primary" />
            )}
          </button>
        )}
      </div>

      {/* 2. Scrollable Navigation List (Items 1 to 14) */}
      <nav
        aria-label="Primary Navigation"
        className="flex-1 overflow-y-auto overflow-x-hidden no-scrollbar py-3 px-3 space-y-1"
      >
        {ADMIN_PRIMARY_NAV_ITEMS.map((item: AdminNavItem) => {
          const Icon = item.icon;
          const active = isRouteActive(item.to);

          return (
            <div key={item.id} className="relative py-0.5 group">
              {/* Left Active Accent Pill Flush against sidebar edge */}
              {active && (
                <span
                  className="absolute left-[-12px] top-1.5 bottom-1.5 w-[3px] rounded-r-[3px] bg-primary z-10"
                  aria-hidden="true"
                />
              )}

              <NavLink
                to={item.to}
                aria-label={item.name}
                aria-current={active ? 'page' : undefined}
                className={`group/link flex items-center min-h-[42px] h-[42px] rounded-[10px] text-[14px] transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
                  active
                    ? 'bg-primary/10 text-primary font-semibold'
                    : 'text-content-secondary hover:text-content-primary hover:bg-surface-secondary font-medium'
                }`}
              >
                {/* Icon Column (Permanently centered in 48px width) */}
                <div className="w-[48px] h-full flex items-center justify-center shrink-0">
                  <div className="w-9 h-9 rounded-lg flex items-center justify-center">
                    <Icon className={`w-5 h-5 ${active ? 'text-primary stroke-[2.2]' : 'stroke-[1.75]'}`} />
                  </div>
                </div>

                {/* Text Label (shown smoothly when expanded) */}
                <span
                  className={`whitespace-nowrap overflow-hidden leading-none truncate pl-1 transition-opacity duration-200 ${
                    isEffectiveExpanded ? 'opacity-100' : 'opacity-0 w-0 pointer-events-none'
                  }`}
                >
                  {item.name}
                </span>

                {/* Badge if present */}
                {item.badge && isEffectiveExpanded && (
                  <span className="ml-auto mr-2 px-1.5 py-0.5 rounded-full text-[10px] font-bold bg-danger-soft text-danger border border-danger/20 shrink-0">
                    {item.badge}
                  </span>
                )}
              </NavLink>

              {/* Collapsed Tooltip (accessible on hover and focus) */}
              <SidebarTooltip
                content={item.name}
                badge={item.badge}
                visible={!isEffectiveExpanded}
              />
            </div>
          );
        })}

        {/* Admin Terminal (if user role is administrator) */}
        {user?.role === 'admin' && (
          <div className="relative py-0.5 group">
            {location.pathname.startsWith('/admin') && (
              <span
                className="absolute left-[-12px] top-1.5 bottom-1.5 w-[3px] rounded-r-[3px] bg-primary z-10"
                aria-hidden="true"
              />
            )}
            <NavLink
              to="/admin"
              aria-label="Admin Terminal"
              aria-current={location.pathname.startsWith('/admin') ? 'page' : undefined}
              className={`group/link flex items-center min-h-[42px] h-[42px] rounded-[10px] text-[14px] transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
                location.pathname.startsWith('/admin')
                  ? 'bg-primary/10 text-primary font-semibold'
                  : 'text-content-secondary hover:text-content-primary hover:bg-surface-secondary font-medium'
              }`}
            >
              <div className="w-[48px] h-full flex items-center justify-center shrink-0">
                <div className="w-9 h-9 rounded-lg flex items-center justify-center">
                  <ShieldAlert className="w-5 h-5 text-amber-500 stroke-[2]" />
                </div>
              </div>
              <span
                className={`whitespace-nowrap overflow-hidden leading-none truncate pl-1 transition-opacity duration-200 ${
                  isEffectiveExpanded ? 'opacity-100' : 'opacity-0 w-0 pointer-events-none'
                }`}
              >
                Admin Terminal
              </span>
            </NavLink>
            <SidebarTooltip
              content="Admin Terminal"
              visible={!isEffectiveExpanded}
            />
          </div>
        )}
      </nav>

      {/* 3. Pinned Bottom Navigation: Settings (Item 15) & Sign Out (Item 16) */}
      <div className="shrink-0 border-t border-border p-3 space-y-1 overflow-hidden">
        {/* Settings Navigation Item */}
        <div className="relative py-0.5 group">
          {isSettingsActive && (
            <span
              className="absolute left-[-12px] top-1.5 bottom-1.5 w-[3px] rounded-r-[3px] bg-primary z-10"
              aria-hidden="true"
            />
          )}
          <NavLink
            to={ADMIN_SETTINGS_ITEM.to}
            aria-label={ADMIN_SETTINGS_ITEM.name}
            aria-current={isSettingsActive ? 'page' : undefined}
            className={`group/link flex items-center min-h-[42px] h-[42px] rounded-[10px] text-[14px] transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
              isSettingsActive
                ? 'bg-primary/10 text-primary font-semibold'
                : 'text-content-secondary hover:text-content-primary hover:bg-surface-secondary font-medium'
            }`}
          >
            <div className="w-[48px] h-full flex items-center justify-center shrink-0">
              <div className="w-9 h-9 rounded-lg flex items-center justify-center">
                <Settings className={`w-5 h-5 ${isSettingsActive ? 'text-primary stroke-[2.2]' : 'stroke-[1.75]'}`} />
              </div>
            </div>
            <span
              className={`whitespace-nowrap overflow-hidden leading-none truncate pl-1 transition-opacity duration-200 ${
                isEffectiveExpanded ? 'opacity-100' : 'opacity-0 w-0 pointer-events-none'
              }`}
            >
              {ADMIN_SETTINGS_ITEM.name}
            </span>
          </NavLink>
          <SidebarTooltip
            content={ADMIN_SETTINGS_ITEM.name}
            visible={!isEffectiveExpanded}
          />
        </div>

        {/* Sign Out Action Item */}
        <div className="relative py-0.5 group">
          <button
            type="button"
            onClick={handleSignOut}
            aria-label="Sign Out"
            className="w-full group/link flex items-center min-h-[42px] h-[42px] rounded-[10px] text-[14px] font-medium text-content-secondary hover:text-danger hover:bg-danger-soft transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-danger"
          >
            <div className="w-[48px] h-full flex items-center justify-center shrink-0">
              <div className="w-9 h-9 rounded-lg flex items-center justify-center">
                <LogOut className="w-5 h-5 stroke-[1.75]" />
              </div>
            </div>
            <span
              className={`whitespace-nowrap overflow-hidden leading-none truncate pl-1 transition-opacity duration-200 text-left ${
                isEffectiveExpanded ? 'opacity-100' : 'opacity-0 w-0 pointer-events-none'
              }`}
            >
              Sign Out
            </span>
          </button>
          <SidebarTooltip
            content="Sign Out"
            visible={!isEffectiveExpanded}
          />
        </div>
      </div>
    </aside>
  );
};
