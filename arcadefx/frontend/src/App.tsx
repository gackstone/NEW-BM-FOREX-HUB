import React, { useEffect, Suspense, lazy } from 'react';
import { Routes, Route, Navigate, useLocation, useSearchParams } from 'react-router-dom';
import { useAuth } from './context/AuthContext';
import { AppLayout } from './components/layout/AppLayout';
import { AdminLayout } from './components/admin/AdminLayout';
import { trackPageView } from './services/analytics';
import { Logo } from './components/common/Logo';

// PWA & Consent Components
import { PwaInstallPrompt } from './components/pwa/PwaInstallPrompt';
import { PwaUpdateBanner } from './components/pwa/PwaUpdateBanner';
import { CookieConsentBanner } from './components/common/CookieConsentBanner';

// Route-based code-splitting with dynamic imports (Named export resolver)
const LandingPage = lazy(() => import('./pages/LandingPage').then(m => ({ default: m.LandingPage })));
const MethodologyPage = lazy(() => import('./pages/MethodologyPage').then(m => ({ default: m.MethodologyPage })));
const SecurityPage = lazy(() => import('./pages/SecurityPage').then(m => ({ default: m.SecurityPage })));
const TermsPage = lazy(() => import('./pages/TermsPage').then(m => ({ default: m.TermsPage })));
const PrivacyPolicyPage = lazy(() => import('./pages/PrivacyPolicyPage').then(m => ({ default: m.PrivacyPolicyPage })));
const CookiePolicyPage = lazy(() => import('./pages/CookiePolicyPage').then(m => ({ default: m.CookiePolicyPage })));
const DisclaimerPage = lazy(() => import('./pages/DisclaimerPage').then(m => ({ default: m.DisclaimerPage })));
const FAQPage = lazy(() => import('./pages/FAQPage').then(m => ({ default: m.FAQPage })));
const AmlKycPolicyPage = lazy(() => import('./pages/AmlKycPolicyPage').then(m => ({ default: m.AmlKycPolicyPage })));
const EliteTermsPage = lazy(() => import('./pages/EliteTermsPage').then(m => ({ default: m.EliteTermsPage })));
const RiskDisclosurePage = lazy(() => import('./pages/RiskDisclosurePage').then(m => ({ default: m.RiskDisclosurePage })));
const RefundPolicyPage = lazy(() => import('./pages/RefundPolicyPage').then(m => ({ default: m.RefundPolicyPage })));
const CopyrightIpPage = lazy(() => import('./pages/CopyrightIpPage').then(m => ({ default: m.CopyrightIpPage })));
const LoginPage = lazy(() => import('./pages/LoginPage').then(m => ({ default: m.LoginPage })));
const RegisterPage = lazy(() => import('./pages/RegisterPage').then(m => ({ default: m.RegisterPage })));
const ForgotPasswordPage = lazy(() => import('./pages/ForgotPasswordPage').then(m => ({ default: m.ForgotPasswordPage })));
const ResetPasswordPage = lazy(() => import('./pages/ResetPasswordPage').then(m => ({ default: m.ResetPasswordPage })));
const AuthConfirmPage = lazy(() => import('./pages/AuthConfirmPage').then(m => ({ default: m.AuthConfirmPage })));
const PairDevicePage = lazy(() => import('./pages/PairDevicePage').then(m => ({ default: m.PairDevicePage })));
const ThankYouPage = lazy(() => import('./pages/ThankYouPage').then(m => ({ default: m.ThankYouPage })));
const PricingPage = lazy(() => import('./pages/PricingPage').then(m => ({ default: m.PricingPage })));
const NotFoundPage = lazy(() => import('./pages/NotFoundPage').then(m => ({ default: m.NotFoundPage })));

// Protected Application Pages
const DashboardPage = lazy(() => import('./pages/DashboardPage').then(m => ({ default: m.DashboardPage })));
const BillingHistoryPage = lazy(() => import('./pages/BillingHistoryPage').then(m => ({ default: m.BillingHistoryPage })));
const JournalPage = lazy(() => import('./pages/JournalPage').then(m => ({ default: m.JournalPage })));
const PerformancePage = lazy(() => import('./pages/PerformancePage').then(m => ({ default: m.PerformancePage })));
const RiskGuardianPage = lazy(() => import('./pages/RiskGuardianPage').then(m => ({ default: m.RiskGuardianPage })));
const MT5BotPage = lazy(() => import('./pages/MT5BotPage').then(m => ({ default: m.MT5BotPage })));
const AICoachPage = lazy(() => import('./pages/AICoachPage').then(m => ({ default: m.AICoachPage })));
const GamificationPage = lazy(() => import('./pages/GamificationPage').then(m => ({ default: m.GamificationPage })));
const BridgeAccountsPage = lazy(() => import('./pages/BridgeAccountsPage').then(m => ({ default: m.BridgeAccountsPage })));
const AdminPage = lazy(() => import('./pages/AdminPage').then(m => ({ default: m.AdminPage })));
const SettingsPage = lazy(() => import('./pages/SettingsPage').then(m => ({ default: m.SettingsPage })));
const KYCPage = lazy(() => import('./pages/KYCPage').then(m => ({ default: m.KYCPage })));
const ChartsPage = lazy(() => import('./pages/ChartsPage').then(m => ({ default: m.ChartsPage })));
const OrderBookPage = lazy(() => import('./pages/OrderBookPage').then(m => ({ default: m.OrderBookPage })));
const MacroCalendarPage = lazy(() => import('./pages/MacroCalendarPage').then(m => ({ default: m.MacroCalendarPage })));
const CurrencyStrengthPage = lazy(() => import('./pages/CurrencyStrengthPage').then(m => ({ default: m.CurrencyStrengthPage })));
const SecTrackerPage = lazy(() => import('./pages/SecTrackerPage').then(m => ({ default: m.SecTrackerPage })));
const ContactCommunityPage = lazy(() => import('./pages/ContactCommunityPage').then(m => ({ default: m.ContactCommunityPage })));
const LiveSignalGridPage = lazy(() => import('./pages/LiveSignalGridPage').then(m => ({ default: m.LiveSignalGridPage })));

const RouteLoadingFallback: React.FC = () => (
  <div className="min-h-[60vh] flex items-center justify-center text-content-muted text-xs font-mono">
    <div className="flex flex-col items-center space-y-3">
      <div className="w-7 h-7 border-2 border-brand-500 border-t-transparent rounded-full animate-spin" />
      <span className="tracking-wider text-[11px]">LOADING MODULE...</span>
    </div>
  </div>
);

const ProtectedRoute: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, isLoading } = useAuth();
  if (isLoading) {
    return (
      <div className="min-h-screen bg-canvas flex items-center justify-center text-content-muted text-xs font-mono">
        <div className="flex flex-col items-center space-y-3">
          <div className="mb-2">
            <Logo size="lg" />
          </div>
          <div className="w-8 h-8 border-2 border-brand-500 border-t-transparent rounded-full animate-spin" />
          <span className="text-[#102D2B] dark:text-white font-bold tracking-wider transition-colors">INITIALIZING BM FOREX HUB OS...</span>
        </div>
      </div>
    );
  }
  if (!user) {
    return <Navigate to="/login" replace />;
  }
  return <>{children}</>;
};

// Smart redirect for legacy /intelligence links (preserves symbol queries into /charts)
const IntelligenceRedirect: React.FC = () => {
  const [params] = useSearchParams();
  const symbol = params.get('symbol');
  if (symbol) {
    return <Navigate to={`/charts?symbol=${encodeURIComponent(symbol)}`} replace />;
  }
  return <Navigate to="/dashboard" replace />;
};

export const App: React.FC = () => {
  const location = useLocation();

  // Track page views on route change (only fires if user has accepted cookies)
  useEffect(() => {
    trackPageView(location.pathname);
  }, [location.pathname]);

  return (
    <>
      <Suspense fallback={<RouteLoadingFallback />}>
        <Routes>
          {/* Public Routes */}
          <Route path="/" element={<LandingPage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route path="/forgot-password" element={<ForgotPasswordPage />} />
          <Route path="/reset-password" element={<ResetPasswordPage />} />
          <Route path="/update-password" element={<ResetPasswordPage />} />
          <Route path="/auth/confirm" element={<AuthConfirmPage />} />
          <Route path="/auth/*" element={<NotFoundPage isAuthRoute />} />
          <Route path="/welcome" element={<ThankYouPage />} />
          <Route path="/thank-you" element={<ThankYouPage />} />
          <Route path="/pair" element={<PairDevicePage />} />
          <Route path="/methodology" element={<MethodologyPage />} />
          <Route path="/security" element={<SecurityPage />} />
          <Route path="/terms" element={<TermsPage />} />
          <Route path="/terms-of-service" element={<TermsPage />} />
          <Route path="/terms-elite" element={<EliteTermsPage />} />
          <Route path="/aml-kyc" element={<AmlKycPolicyPage />} />
          <Route path="/risk-disclosure" element={<RiskDisclosurePage />} />
          <Route path="/refund-policy" element={<RefundPolicyPage />} />
          <Route path="/copyright-ip" element={<CopyrightIpPage />} />
          <Route path="/privacy" element={<PrivacyPolicyPage />} />
          <Route path="/cookies" element={<CookiePolicyPage />} />
          <Route path="/disclaimer" element={<DisclaimerPage />} />
          <Route path="/faq" element={<FAQPage />} />
          <Route path="/pricing" element={<PricingPage />} />
          <Route path="/contact" element={<ContactCommunityPage isPublic />} />
          <Route path="/subscribe" element={<Navigate to="/pricing" replace />} />
          <Route path="/subscriptions" element={<Navigate to="/pricing" replace />} />

          {/* Protected Dashboard Routes */}
          <Route
            element={
              <ProtectedRoute>
                <AdminLayout />
              </ProtectedRoute>
            }
          >
            {/* Core Product Pillars */}
            <Route path="/dashboard" element={<DashboardPage />} />
            <Route path="/signals" element={<LiveSignalGridPage />} />
            <Route path="/signal-grid" element={<Navigate to="/signals" replace />} />
            <Route path="/live-signal-grid" element={<Navigate to="/signals" replace />} />
            <Route path="/billing" element={<BillingHistoryPage />} />
            <Route path="/subscription" element={<Navigate to="/billing" replace />} />
            <Route path="/kyc" element={<KYCPage />} />
            <Route path="/journal" element={<JournalPage />} />
            <Route path="/trading-journal" element={<Navigate to="/journal" replace />} />
            <Route path="/intelligence" element={<IntelligenceRedirect />} />
            <Route path="/charts" element={<ChartsPage />} />
            <Route path="/order-book" element={<OrderBookPage />} />
            <Route path="/macro-calendar" element={<MacroCalendarPage />} />
            <Route path="/currency-strength" element={<CurrencyStrengthPage />} />
            <Route path="/sec-tracker" element={<SecTrackerPage />} />
            <Route path="/performance" element={<PerformancePage />} />
            <Route path="/strategy-lab" element={<Navigate to="/dashboard" replace />} />
            <Route path="/risk-guardian" element={<RiskGuardianPage />} />
            <Route path="/bot" element={<MT5BotPage />} />
            <Route path="/mt5-bot" element={<Navigate to="/bot" replace />} />
            <Route path="/ai-coach" element={<AICoachPage />} />
            <Route path="/rewards" element={<GamificationPage />} />
            <Route path="/discipline" element={<GamificationPage />} />
            <Route path="/gamification" element={<Navigate to="/rewards" replace />} />
            <Route path="/community" element={<ContactCommunityPage />} />
            <Route path="/contact" element={<ContactCommunityPage />} />
            <Route path="/bridge" element={<BridgeAccountsPage />} />
            <Route path="/mt5-bridge" element={<Navigate to="/bridge" replace />} />
            <Route path="/admin" element={<AdminPage />} />
            <Route path="/settings" element={<SettingsPage />} />

            {/* Legacy Clean Redirects (Prevent Broken Bookmarks) */}
            <Route path="/disclosures" element={<Navigate to="/sec-tracker" replace />} />
            <Route path="/economic-calendar" element={<Navigate to="/macro-calendar" replace />} />
            <Route path="/news" element={<Navigate to="/macro-calendar" replace />} />
            <Route path="/analytics" element={<Navigate to="/performance" replace />} />
            <Route path="/calendar" element={<Navigate to="/journal" replace />} />
            <Route path="/sessions" element={<Navigate to="/performance" replace />} />
            <Route path="/symbols" element={<Navigate to="/performance" replace />} />
            <Route path="/trader-dna" element={<Navigate to="/performance" replace />} />
            <Route path="/reports" element={<Navigate to="/performance" replace />} />
            <Route path="/replay" element={<Navigate to="/dashboard" replace />} />
          </Route>

          {/* Custom On-Brand 404 Fallback */}
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </Suspense>

      {/* Cross-Platform PWA Installation & Update Experience */}
      <PwaInstallPrompt />
      <PwaUpdateBanner />

      {/* Compact Cookie Consent Banner (GA4 Opt-In) */}
      <CookieConsentBanner />
    </>
  );
};
