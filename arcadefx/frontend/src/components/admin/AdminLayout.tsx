import React from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { useAdminSidebar } from '../../hooks/useAdminSidebar';
import { AdminSidebar } from './AdminSidebar';
import { AdminMobileDrawer } from './AdminMobileDrawer';
import { AdminHeader } from './AdminHeader';
import { MobileBottomNav } from '../layout/MobileBottomNav';
import { InstallPrompt } from '../layout/InstallPrompt';
import { NotificationPermissionPrompt } from '../notifications/NotificationPermissionPrompt';

export const AdminLayout: React.FC = () => {
  const {
    isDesktopExpanded,
    isMobileOpen,
    isHovered,
    isEffectiveExpanded,
    toggleDesktop,
    toggleMobile,
    openMobile,
    closeMobile,
    handlePointerEnter,
    handlePointerLeave
  } = useAdminSidebar();

  const location = useLocation();
  const isChartsRoute = location.pathname.startsWith('/charts');

  return (
    <div className="admin-layout flex min-h-[100dvh] w-full overflow-hidden bg-background text-foreground antialiased selection:bg-primary selection:text-primary-foreground transition-colors duration-200 relative">
      {/* 1. Desktop Docked In-Flow Sidebar (>=1024px — Width transitions smoothly from 72px to 256px) */}
      <AdminSidebar
        isExpanded={isDesktopExpanded}
        isHovered={isHovered}
        isEffectiveExpanded={isEffectiveExpanded}
        onToggleExpand={toggleDesktop}
        onPointerEnter={handlePointerEnter}
        onPointerLeave={handlePointerLeave}
      />

      {/* 2. Mobile Responsive Slide-In Drawer (<1024px — Hidden by default, tap/keyboard accessible) */}
      <AdminMobileDrawer
        isOpen={isMobileOpen}
        onClose={closeMobile}
      />

      {/* 3. Main Workspace Canvas (Automatically resizes when sidebar expands, NEVER overlapped) */}
      <div className="admin-main flex-1 min-w-0 flex flex-col h-[100dvh] overflow-y-auto overflow-x-hidden bg-background">
        {/* Centralized Admin Header with Mobile Drawer Toggle & Desktop Sidebar Toggle */}
        <AdminHeader
          isMobileOpen={isMobileOpen}
          onToggleMobile={toggleMobile}
          isDesktopExpanded={isDesktopExpanded}
          onToggleDesktop={toggleDesktop}
        />

        {/* Dynamic Route Content Area */}
        <main
          className={
            isChartsRoute
              ? 'flex-1 flex flex-col min-w-0 min-h-0 p-2 sm:p-3 lg:p-4 pb-[calc(4.75rem+env(safe-area-inset-bottom))] lg:pb-4 w-full max-w-none animate-in fade-in duration-200'
              : 'flex-1 p-4 sm:p-6 lg:p-8 pb-[calc(5.25rem+env(safe-area-inset-bottom))] lg:pb-8 w-full max-w-[1600px] mx-auto animate-in fade-in duration-200'
          }
        >
          <Outlet />
        </main>
      </div>

      {/* Mobile Bottom Quick-Access Bar (below lg: 1024px) */}
      <MobileBottomNav onMore={openMobile} />

      {/* Progressive Web App Install Prompt */}
      <InstallPrompt />

      {/* Web Push Notification Permission Prompt */}
      <NotificationPermissionPrompt />
    </div>
  );
};

export default AdminLayout;
