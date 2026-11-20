import React, { useState, useEffect, useCallback } from 'react';
import { NavLink, useLocation, useNavigate } from 'react-router-dom';
import {
  X,
  Clock,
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

export interface AdminMobileDrawerProps {
  isOpen: boolean;
  onClose: () => void;
}

export const AdminMobileDrawer: React.FC<AdminMobileDrawerProps> = ({
  isOpen,
  onClose
}) => {
  const auth = useAuth() as ReturnType<typeof useAuth> & {
    logout?: () => unknown;
    signOut?: () => unknown;
  };
  const { user } = auth;
  const location = useLocation();
  const navigate = useNavigate();

  // Live Digital Clock & Full Calendar Date
  const [currentDate, setCurrentDate] = useState<Date>(() => new Date());

  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentDate(new Date());
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  const formattedTime = currentDate.toLocaleTimeString(undefined, {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit'
  });

  const formattedDate = currentDate.toLocaleDateString(undefined, {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric'
  });

  const handleSignOut = useCallback(async () => {
    onClose();
    try {
      const fn = auth.logout ?? auth.signOut;
      if (fn) {
        await fn();
      }
    } catch (err) {
      console.warn('[AdminMobileDrawer] Error during sign-out:', err);
    } finally {
      navigate('/login', { replace: true });
    }
  }, [auth, navigate, onClose]);

  const isRouteActive = useCallback((to: string) => {
    if (to === '/dashboard') {
      return location.pathname === '/dashboard';
    }
    return location.pathname === to || location.pathname.startsWith(to + '/');
  }, [location.pathname]);

  const isSettingsActive = location.pathname.startsWith('/settings');

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true" aria-label="Navigation Menu">
      {/* 1. Dimmed Backdrop with Tap-to-Dismiss */}
      <div
        onClick={onClose}
        aria-hidden="true"
        className="fixed inset-0 bg-black/65 backdrop-blur-xs transition-opacity duration-300 animate-in fade-in"
      />

      {/* 2. Slide-In Drawer Shell */}
      <aside
        className="fixed top-0 bottom-0 left-0 w-[290px] sm:w-[320px] max-w-[85vw] h-[100dvh] bg-surface border-r border-border flex flex-col shadow-2xl z-50 overflow-hidden animate-in slide-in-from-left duration-300 ease-out"
        style={{ height: '100dvh' }}
      >
        {/* Drawer Header: Logo, Title, Live Clock, Full Date & Close Button */}
        <div className="p-4 border-b border-border bg-surface-secondary/50 shrink-0">
          <div className="flex items-center justify-between pb-3">
            <NavLink
              to="/dashboard"
              onClick={onClose}
              className="flex items-center gap-2.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary rounded-lg"
              aria-label="BM Forex Hub Dashboard"
            >
              <div className="w-9 h-9 rounded-lg bg-surface border border-border flex items-center justify-center overflow-hidden shrink-0 shadow-xs">
                <img
                  src="/BM-ForexHub-Logo-Circle.png"
                  alt="BM Forex Hub"
                  width={24}
                  height={24}
                  className="w-6 h-6 object-contain"
                  onError={(e) => {
                    e.currentTarget.src = '/BM-ForexHub-Logo-Circle.png';
                  }}
                />
              </div>
              <div className="flex flex-col">
                <span className="font-heading font-extrabold text-[15px] tracking-tight text-[#102D2B] dark:text-white leading-none">
                  BM FOREX <span className="text-[#0057B8] dark:text-[#3284FF] font-black">HUB</span>
                </span>
                <span className="text-[10px] font-mono tracking-wider text-content-muted uppercase pt-0.5">
                  Admin OS
                </span>
              </div>
            </NavLink>

            {/* Close Button */}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close navigation drawer"
              className="p-2 rounded-lg text-content-muted hover:text-content-primary hover:bg-surface border border-transparent hover:border-border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Live Digital Clock & Full Date Header Display */}
          <div className="flex flex-col pt-1.5 border-t border-border/60">
            <div className="flex items-center gap-1.5 text-xs font-bold text-content-primary tracking-wide tabular-nums font-mono">
              <Clock className="w-3.5 h-3.5 text-primary shrink-0" aria-hidden="true" />
              <span>{formattedTime}</span>
            </div>
            <div className="text-[11px] font-medium text-content-muted truncate pt-0.5">
              {formattedDate}
            </div>
          </div>
        </div>

        {/* Drawer Body: Independently Scrollable Navigation List */}
        <nav
          aria-label="Mobile Navigation"
          className="flex-1 overflow-y-auto py-3 px-3 space-y-1 no-scrollbar"
        >
          {ADMIN_PRIMARY_NAV_ITEMS.map((item: AdminNavItem) => {
            const Icon = item.icon;
            const active = isRouteActive(item.to);

            return (
              <NavLink
                key={item.id}
                to={item.to}
                onClick={onClose}
                aria-label={item.name}
                aria-current={active ? 'page' : undefined}
                className={`group relative flex items-center min-h-[44px] rounded-xl px-3 transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
                  active
                    ? 'bg-primary/10 text-primary font-semibold shadow-xs'
                    : 'text-content-secondary hover:text-content-primary hover:bg-surface-secondary font-medium'
                }`}
              >
                {active && (
                  <span
                    className="absolute left-0 top-2 bottom-2 w-1 rounded-r-full bg-primary"
                    aria-hidden="true"
                  />
                )}
                <div className="w-7 h-7 flex items-center justify-center shrink-0 mr-2.5">
                  <Icon className={`w-5 h-5 ${active ? 'text-primary stroke-[2.2]' : 'stroke-[1.75]'}`} />
                </div>
                <span className="whitespace-nowrap truncate text-[14px]">
                  {item.name}
                </span>
                {item.badge && (
                  <span className="ml-auto px-1.5 py-0.5 rounded-full text-[10px] font-bold bg-danger-soft text-danger border border-danger/20 shrink-0">
                    {item.badge}
                  </span>
                )}
              </NavLink>
            );
          })}

          {/* Admin Terminal for Administrator Accounts */}
          {user?.role === 'admin' && (
            <NavLink
              to="/admin"
              onClick={onClose}
              aria-label="Admin Terminal"
              aria-current={location.pathname.startsWith('/admin') ? 'page' : undefined}
              className={`group relative flex items-center min-h-[44px] rounded-xl px-3 transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
                location.pathname.startsWith('/admin')
                  ? 'bg-primary/10 text-primary font-semibold shadow-xs'
                  : 'text-content-secondary hover:text-content-primary hover:bg-surface-secondary font-medium'
              }`}
            >
              <div className="w-7 h-7 flex items-center justify-center shrink-0 mr-2.5">
                <ShieldAlert className="w-5 h-5 text-amber-500 stroke-[2]" />
              </div>
              <span className="whitespace-nowrap truncate text-[14px]">
                Admin Terminal
              </span>
            </NavLink>
          )}
        </nav>

        {/* Drawer Footer: Pinned Settings & Sign Out (Never clipped, safe-area padded) */}
        <div className="shrink-0 border-t border-border p-3 space-y-1 bg-surface-secondary/40 pb-[calc(1rem+env(safe-area-inset-bottom))]">
          {/* Settings Item */}
          <NavLink
            to={ADMIN_SETTINGS_ITEM.to}
            onClick={onClose}
            aria-label={ADMIN_SETTINGS_ITEM.name}
            aria-current={isSettingsActive ? 'page' : undefined}
            className={`group flex items-center min-h-[44px] rounded-xl px-3 transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
              isSettingsActive
                ? 'bg-primary/10 text-primary font-semibold shadow-xs'
                : 'text-content-secondary hover:text-content-primary hover:bg-surface-secondary font-medium'
            }`}
          >
            <div className="w-7 h-7 flex items-center justify-center shrink-0 mr-2.5">
              <Settings className={`w-5 h-5 ${isSettingsActive ? 'text-primary stroke-[2.2]' : 'stroke-[1.75]'}`} />
            </div>
            <span className="whitespace-nowrap truncate text-[14px]">
              {ADMIN_SETTINGS_ITEM.name}
            </span>
          </NavLink>

          {/* Sign Out Button */}
          <button
            type="button"
            onClick={handleSignOut}
            aria-label="Sign Out"
            className="w-full group flex items-center min-h-[44px] rounded-xl px-3 text-[14px] font-medium text-danger hover:bg-danger-soft transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-danger"
          >
            <div className="w-7 h-7 flex items-center justify-center shrink-0 mr-2.5">
              <LogOut className="w-5 h-5 stroke-[1.75]" />
            </div>
            <span className="whitespace-nowrap truncate">
              Sign Out
            </span>
          </button>
        </div>
      </aside>
    </div>
  );
};
