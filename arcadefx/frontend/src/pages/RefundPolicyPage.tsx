import React from 'react';
import { MetaHead } from '../components/common/MetaHead';
import { PublicNavbar } from '../components/public/PublicNavbar';
import { PublicFooter } from '../components/public/PublicFooter';
import { Breadcrumbs } from '../components/public/Breadcrumbs';
import { RotateCcw, Scale, CheckCircle2, AlertTriangle } from 'lucide-react';
import { APP_NAME } from '../config/appConfig';

export const RefundPolicyPage: React.FC = () => {
  return (
    <div className="min-h-screen bg-canvas text-content-primary flex flex-col antialiased ambient-glow-bg">
      <MetaHead
        title={`Refund & Cancellation Policy | ${APP_NAME}`}
        description="Standard digital software delivery, subscription cancellation, and refund terms for BM Forex Hub."
        canonicalPath="/refund-policy"
      />
      <PublicNavbar />

      <main className="flex-1 max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-16 w-full space-y-8">
        <Breadcrumbs items={[{ name: 'Legal', path: '/terms' }, { name: 'Refund Policy', path: '/refund-policy' }]} />

        <div className="space-y-3">
          <div className="flex items-center gap-3">
            <div className="p-3 rounded-2xl bg-brand-500/10 text-brand-600 dark:text-brand-400">
              <RotateCcw className="w-6 h-6" aria-hidden="true" />
            </div>
            <div>
              <h1 className="text-2xl sm:text-3xl font-extrabold text-content-primary tracking-tight">
                Refund &amp; Subscription Cancellation Policy
              </h1>
              <p className="text-xs text-content-muted">
                BM FOREX HUB LTD • Operational Version 1.0
              </p>
            </div>
          </div>
        </div>

        <div className="framer-card p-6 sm:p-10 rounded-3xl space-y-8 text-xs sm:text-sm text-content-secondary leading-relaxed border border-border-subtle">
          <section className="space-y-3">
            <h2 className="text-base sm:text-lg font-bold text-content-primary flex items-center gap-2">
              <Scale className="w-4 h-4 text-brand-primary" />
              <span>1. Digital Software &amp; Immediate Access</span>
            </h2>
            <p>
              Due to the immediate digital delivery and non-tangible nature of software licenses, automated bot orchestration tools, and algorithmic indicator source code (Pine Script v5), all completed one-time purchases and recurring subscription fees are generally non-refundable once access keys or script permissions have been granted.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-base sm:text-lg font-bold text-content-primary flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-brand-primary" />
              <span>2. Subscription Cancellation</span>
            </h2>
            <p>
              Subscribers may cancel recurring billing at any time from their account settings. Cancellation halts future renewals while preserving active access through the end of the current paid billing cycle.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-base sm:text-lg font-bold text-content-primary flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-brand-primary" />
              <span>3. Exceptional Review Circumstances</span>
            </h2>
            <p>
              In rare instances of demonstrable billing error, duplicate charge, or prolonged unresolvable server failure within 48 hours of initial transaction, our support desk may evaluate refund requests on an individual basis. Contact: <strong>support@bmforexhub.exchange</strong>.
            </p>
          </section>
        </div>
      </main>

      <PublicFooter />
    </div>
  );
};

export default RefundPolicyPage;
