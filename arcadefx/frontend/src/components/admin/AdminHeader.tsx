import React, { useState, useEffect, useRef, useMemo } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import { api } from '../../services/api';
import { NotificationDrawer } from '../notifications/NotificationDrawer';
import { NotificationSettingsModal } from '../notifications/NotificationSettingsModal';
import { PushNotificationService } from '../../services/pushNotificationService';
import { ADMIN_PRIMARY_NAV_ITEMS, ADMIN_SETTINGS_ITEM } from './navigation';
import { SUPPORTED_INSTRUMENTS } from '../../config/tradingViewSymbols';
import {
  Bell,
  Search,
  Moon,
  Sun,
  Laptop,
  Check,
  Menu,
  X,
  TrendingUp,
  ArrowRight,
  Clock,
  Bot,
  PanelLeftClose,
  PanelLeftOpen
} from 'lucide-react';

export interface AdminHeaderProps {
  isMobileOpen?: boolean;
  onToggleMobile?: () => void;
  isDesktopExpanded?: boolean;
  onToggleDesktop?: () => void;
}

export const AdminHeader: React.FC<AdminHeaderProps> = ({
  isMobileOpen = false,
  onToggleMobile,
  isDesktopExpanded = true,
  onToggleDesktop
}) => {
  const { user } = useAuth();
  const { theme, mode, setMode, toggleTheme } = useTheme();
  const navigate = useNavigate();
  const location = useLocation();
  const isCoachActive = location.pathname.startsWith('/ai-coach');

  const [unreadCount, setUnreadCount] = useState<number>(0);
  const [showNotifications, setShowNotifications] = useState<boolean>(false);
  const [isNotificationSettingsOpen, setIsNotificationSettingsOpen] = useState<boolean>(false);
  const [isSearchOpen, setIsSearchOpen] = useState<boolean>(false);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [isThemeMenuOpen, setIsThemeMenuOpen] = useState<boolean>(false);
  const themeMenuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleOutsideClick = (event: MouseEvent) => {
      if (themeMenuRef.current && !themeMenuRef.current.contains(event.target as Node)) {
        setIsThemeMenuOpen(false);
      }
    };
    if (isThemeMenuOpen) {
      document.addEventListener('mousedown', handleOutsideClick);
      return () => document.removeEventListener('mousedown', handleOutsideClick);
    }
  }, [isThemeMenuOpen]);

  // Live Compact Clock (Weekday + HH:MM)
  const [currentDate, setCurrentDate] = useState<Date>(() => new Date());

  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentDate(new Date());
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  const formattedCompactDate = useMemo(() => {
    const weekday = currentDate.toLocaleDateString(undefined, { weekday: 'short' });
    const hours = String(currentDate.getHours()).padStart(2, '0');
    const minutes = String(currentDate.getMinutes()).padStart(2, '0');
    return `${weekday} ${hours}:${minutes}`;
  }, [currentDate]);

  const notificationRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (user) {
      loadNotifications();
      PushNotificationService.initForegroundListener(() => {
        loadNotifications();
      });
    }
  }, [user]);

  useEffect(() => {
    const handleOutsideClick = (e: MouseEvent) => {
      if (notificationRef.current && !notificationRef.current.contains(e.target as Node)) {
        setShowNotifications(false);
      }
    };
    if (showNotifications) {
      document.addEventListener('mousedown', handleOutsideClick);
    }
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, [showNotifications]);

  const loadNotifications = async () => {
    try {
      const res = await api.getNotifications();
      if (res && res.notifications) {
        setUnreadCount(res.notifications.filter((n: any) => !n.read).length);
      }
    } catch {
      // Quiet background failure
    }
  };

  // Keyboard shortcut Ctrl+K / Cmd+K to open search
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setIsSearchOpen(true);
      }
      if (e.key === 'Escape' && isSearchOpen) {
        setIsSearchOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isSearchOpen]);

  useEffect(() => {
    if (isSearchOpen) {
      setTimeout(() => searchInputRef.current?.focus(), 50);
    } else {
      setSearchQuery('');
    }
  }, [isSearchOpen]);

  const allNavDestinations = useMemo(() => {
    return [...ADMIN_PRIMARY_NAV_ITEMS, ADMIN_SETTINGS_ITEM];
  }, []);

  const filteredPages = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return allNavDestinations;
    return allNavDestinations.filter(
      (item) =>
        item.name.toLowerCase().includes(q) ||
        item.to.toLowerCase().includes(q)
    );
  }, [allNavDestinations, searchQuery]);

  const filteredSymbols = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return SUPPORTED_INSTRUMENTS.slice(0, 8);
    return SUPPORTED_INSTRUMENTS.filter(
      (inst) =>
        inst.symbol.toLowerCase().includes(q) ||
        inst.name.toLowerCase().includes(q) ||
        inst.exchange.toLowerCase().includes(q)
    ).slice(0, 10);
  }, [searchQuery]);

  const headerButtonClass =
    'w-10 h-10 min-w-[40px] min-h-[40px] rounded-xl bg-surface hover:bg-surface-secondary border border-border text-content-primary flex items-center justify-center transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary active:scale-95';

  return (
    <>
      <header className="sticky top-0 z-20 bg-surface/90 backdrop-blur-md border-b border-border px-3 sm:px-6 lg:px-8 py-2.5 h-16 min-h-[64px] flex items-center transition-colors duration-150 shadow-xs">
        <div className="flex items-center justify-between gap-3 w-full">
          {/* LEFT SIDE: Menu button (Mobile) / Desktop Toggle Button / Search */}
          <div className="flex items-center gap-2.5 sm:gap-3">
            {/* 1. Mobile Menu Button (below lg: 1024px) */}
            <button
              type="button"
              onClick={onToggleMobile}
              aria-label="Toggle navigation drawer"
              aria-expanded={isMobileOpen}
              title="Toggle navigation drawer"
              className={`lg:hidden ${headerButtonClass} ${
                isMobileOpen ? 'border-primary text-primary bg-primary/10' : ''
              }`}
            >
              <Menu className="w-5 h-5 stroke-[1.85]" />
            </button>

            {/* 2. Desktop Sidebar Collapse Toggle Button (lg and above) */}
            <button
              type="button"
              onClick={onToggleDesktop}
              aria-label={isDesktopExpanded ? 'Collapse sidebar' : 'Expand sidebar'}
              title={isDesktopExpanded ? 'Collapse sidebar' : 'Expand sidebar'}
              className={`hidden lg:flex ${headerButtonClass}`}
            >
              {isDesktopExpanded ? (
                <PanelLeftClose className="w-5 h-5 stroke-[1.85]" />
              ) : (
                <PanelLeftOpen className="w-5 h-5 stroke-[1.85] text-primary" />
              )}
            </button>

            {/* 3. Global Search Button */}
            <button
              type="button"
              onClick={() => setIsSearchOpen(true)}
              aria-label="Open global search"
              aria-expanded={isSearchOpen}
              title="Search pages and market symbols (Ctrl+K)"
              className={`${headerButtonClass} ${
                isSearchOpen ? 'border-primary text-primary bg-primary/10' : ''
              }`}
            >
              <Search className="w-5 h-5 stroke-[1.85]" />
            </button>
          </div>

          {/* RIGHT SIDE: Live Clock, AI Coach, Notifications, Theme Selector */}
          <div className="flex items-center gap-2.5 sm:gap-3">
            {/* Live Clock Display (Desktop Only) */}
            <div
              className="hidden lg:flex items-center gap-1.5 px-3 py-2 rounded-xl bg-surface border border-border text-xs font-semibold text-content-secondary tabular-nums select-none shadow-2xs"
              aria-label={`Current time: ${formattedCompactDate}`}
              title="Local time"
            >
              <Clock className="w-3.5 h-3.5 text-primary shrink-0" aria-hidden="true" />
              <span>{formattedCompactDate}</span>
            </div>

            {/* AI Coach Action Button */}
            <button
              type="button"
              onClick={() => navigate('/ai-coach')}
              aria-label="AI Coach"
              aria-current={isCoachActive ? 'page' : undefined}
              title="AI Coach"
              className={`${headerButtonClass} relative group ${
                isCoachActive ? 'border-primary text-primary bg-primary/10 shadow-2xs' : ''
              }`}
            >
              <Bot className="w-5 h-5 stroke-[1.85] transition-transform duration-150 group-hover:scale-105" />
              <span className="sr-only">AI Coach</span>
            </button>

            {/* Notifications Popover Trigger */}
            <div className="relative" ref={notificationRef}>
              <button
                type="button"
                onClick={() => setShowNotifications((prev) => !prev)}
                aria-label="Open notifications"
                aria-expanded={showNotifications}
                title="Notifications"
                className={`${headerButtonClass} relative`}
              >
                <Bell className="w-5 h-5 stroke-[1.85]" />
                {unreadCount > 0 && (
                  <span className="absolute top-1.5 right-1.5 w-2.5 h-2.5 bg-danger rounded-full ring-2 ring-surface animate-pulse" />
                )}
              </button>

              {/* Notification Popover Drawer */}
              <NotificationDrawer
                isOpen={showNotifications}
                onClose={() => setShowNotifications(false)}
                onOpenSettings={() => {
                  setShowNotifications(false);
                  setIsNotificationSettingsOpen(true);
                }}
                unreadCount={unreadCount}
                onRefreshCount={loadNotifications}
              />
            </div>

            {/* Theme Toggle Dropdown Menu */}
            <div className="relative" ref={themeMenuRef}>
              <button
                type="button"
                onClick={() => setIsThemeMenuOpen((prev) => !prev)}
                aria-label="Theme mode"
                aria-expanded={isThemeMenuOpen}
                title="Toggle visual theme"
                className={`${headerButtonClass} relative`}
              >
                {theme === 'dark' ? (
                  <Moon className="w-5 h-5 stroke-[1.85] text-primary" />
                ) : (
                  <Sun className="w-5 h-5 stroke-[1.85] text-amber-500" />
                )}
              </button>

              {isThemeMenuOpen && (
                <div className="absolute right-0 mt-2 w-44 rounded-xl bg-surface border border-border shadow-xl p-1.5 z-50 animate-in fade-in zoom-in-95 duration-100">
                  <button
                    type="button"
                    onClick={() => {
                      setMode('light');
                      setIsThemeMenuOpen(false);
                    }}
                    className={`w-full flex items-center justify-between px-3 py-2 text-xs font-semibold rounded-lg transition-colors ${
                      mode === 'light'
                        ? 'bg-primary/10 text-primary'
                        : 'text-content-secondary hover:text-content-primary hover:bg-surface-secondary'
                    }`}
                  >
                    <span className="flex items-center gap-2">
                      <Sun className="w-4 h-4 text-amber-500" /> Light
                    </span>
                    {mode === 'light' && <Check className="w-3.5 h-3.5 text-primary" />}
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setMode('dark');
                      setIsThemeMenuOpen(false);
                    }}
                    className={`w-full flex items-center justify-between px-3 py-2 text-xs font-semibold rounded-lg transition-colors ${
                      mode === 'dark'
                        ? 'bg-primary/10 text-primary'
                        : 'text-content-secondary hover:text-content-primary hover:bg-surface-secondary'
                    }`}
                  >
                    <span className="flex items-center gap-2">
                      <Moon className="w-4 h-4 text-primary" /> Dark
                    </span>
                    {mode === 'dark' && <Check className="w-3.5 h-3.5 text-primary" />}
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setMode('system');
                      setIsThemeMenuOpen(false);
                    }}
                    className={`w-full flex items-center justify-between px-3 py-2 text-xs font-semibold rounded-lg transition-colors ${
                      mode === 'system'
                        ? 'bg-primary/10 text-primary'
                        : 'text-content-secondary hover:text-content-primary hover:bg-surface-secondary'
                    }`}
                  >
                    <span className="flex items-center gap-2">
                      <Laptop className="w-4 h-4 text-content-muted" /> System
                    </span>
                    {mode === 'system' && <Check className="w-3.5 h-3.5 text-primary" />}
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </header>

      {/* Global Search Modal */}
      {isSearchOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-start justify-center p-4 pt-16 sm:pt-24 animate-in fade-in duration-150"
          onClick={() => setIsSearchOpen(false)}
        >
          <div
            className="w-full max-w-xl rounded-2xl bg-surface border border-border shadow-2xl overflow-hidden animate-in zoom-in-95 duration-150"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center gap-3 px-4 py-3.5 border-b border-border bg-surface-secondary/40">
              <Search className="w-5 h-5 text-content-muted shrink-0" />
              <input
                ref={searchInputRef}
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search modules, charts, instruments... (Esc to close)"
                className="w-full bg-transparent text-content-primary text-sm font-medium placeholder:text-content-muted focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setIsSearchOpen(false)}
                className="p-1 rounded-lg text-content-muted hover:text-content-primary hover:bg-surface-secondary"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="max-h-[60vh] overflow-y-auto p-3 space-y-4">
              {/* Pages & Modules */}
              <div>
                <div className="text-[11px] font-bold text-content-muted uppercase tracking-wider px-2 pb-1.5">
                  Admin Modules & Pages
                </div>
                <div className="space-y-0.5">
                  {filteredPages.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        setIsSearchOpen(false);
                        navigate(item.to);
                      }}
                      className="w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-semibold text-content-secondary hover:text-content-primary hover:bg-surface-secondary text-left transition-colors"
                    >
                      <span className="flex items-center gap-2.5">
                        <item.icon className="w-4 h-4 text-primary" />
                        {item.name}
                      </span>
                      <ArrowRight className="w-3.5 h-3.5 text-content-muted opacity-60" />
                    </button>
                  ))}
                </div>
              </div>

              {/* Supported Market Instruments */}
              {filteredSymbols.length > 0 && (
                <div className="border-t border-border pt-3">
                  <div className="text-[11px] font-bold text-content-muted uppercase tracking-wider px-2 pb-1.5">
                    Market Instruments & Charts
                  </div>
                  <div className="grid grid-cols-2 gap-1">
                    {filteredSymbols.map((inst) => (
                      <button
                        key={inst.symbol}
                        type="button"
                        onClick={() => {
                          setIsSearchOpen(false);
                          navigate(`/charts?symbol=${encodeURIComponent(inst.symbol)}`);
                        }}
                        className="flex items-center justify-between px-3 py-2 rounded-xl text-xs font-semibold text-content-secondary hover:text-content-primary hover:bg-surface-secondary text-left transition-colors"
                      >
                        <span className="flex items-center gap-2 truncate">
                          <TrendingUp className="w-3.5 h-3.5 text-primary shrink-0" />
                          <span className="font-bold text-content-primary font-mono">{inst.symbol}</span>
                        </span>
                        <span className="text-[10px] text-content-muted truncate ml-1">{inst.name}</span>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Web Push Notification Settings Modal */}
      <NotificationSettingsModal
        isOpen={isNotificationSettingsOpen}
        onClose={() => setIsNotificationSettingsOpen(false)}
      />
    </>
  );
};
