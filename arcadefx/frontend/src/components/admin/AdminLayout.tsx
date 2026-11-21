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
    isMobileOpen,
    isHovered,
    isEffectiveExpanded,
    toggleMobile,
    openMobile,
    closeMobile,
    handlePointerEnter,
    handlePointerLeave,
    handleFocusEnter,
    handleFocusLeave
  } = useAdminSidebar();

  const location = useLocation();
  const isChartsRoute = location.pathname.startsWith('/charts');

  return (
    <div className="admin-layout flex min-h-[100dvh] w-full overflow-hidden bg-background text-foreground antialiased selection:bg-primary selection:text-primary-foreground transition-colors duration-200 relative">
      {/* 1. Desktop Docked Sidebar (>=1024px — Fixed 72px rail expanding to 256px overlay on hover) */}
      <AdminSidebar
        isHovered={isHovered}
        isEffectiveExpanded={isEffectiveExpanded}
        onPointerEnter={handlePointerEnter}
        onPointerLeave={handlePointerLeave}
        onFocus={handleFocusEnter}
        onBlur={handleFocusLeave}
      />

      {/* 2. Mobile Responsive Slide-In Drawer (<1024px — Hidden by default, tap/keyboard accessible) */}
      <AdminMobileDrawer
        isOpen={isMobileOpen}
        onClose={closeMobile}
      />

      {/* 3. Desktop Stationary Spacer: permanently reserves 72px rail width so content NEVER shifts on hover */}
      <div className="hidden lg:block w-[72px] shrink-0 pointer-events-none" aria-hidden="true" />

      {/* 4. Main Workspace Canvas (Full remaining width, scrolls normally, non-scrollable on mobile charts) */}
      <div
        className={`admin-main flex-1 min-w-0 flex flex-col h-[100dvh] bg-background ${
          isChartsRoute ? 'overflow-hidden lg:overflow-y-auto' : 'overflow-y-auto overflow-x-hidden'
        }`}
      >
        {/* Centralized Admin Header with Mobile Drawer Toggle (No toggle button on desktop) */}
        <AdminHeader
          isMobileOpen={isMobileOpen}
          onToggleMobile={toggleMobile}
        />

        {/* Dynamic Route Content Area */}
        <main
          className={
            isChartsRoute
              ? 'mobile-charts-main flex-1 flex flex-col min-w-0 min-h-0 p-2 sm:p-3 lg:p-4 pb-[calc(4.75rem+env(safe-area-inset-bottom))] lg:pb-4 w-full max-w-none animate-in fade-in duration-200'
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
