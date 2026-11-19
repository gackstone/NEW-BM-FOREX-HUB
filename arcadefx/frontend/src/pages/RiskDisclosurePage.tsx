import React from 'react';
import { MetaHead } from '../components/common/MetaHead';
import { PublicNavbar } from '../components/public/PublicNavbar';
import { PublicFooter } from '../components/public/PublicFooter';
import { Breadcrumbs } from '../components/public/Breadcrumbs';
import { AlertTriangle, TrendingDown, Scale, ShieldAlert } from 'lucide-react';
import { APP_NAME } from '../config/appConfig';

export const RiskDisclosurePage: React.FC = () => {
  return (
    <div className="min-h-screen bg-canvas text-content-primary flex flex-col antialiased ambient-glow-bg">
      <MetaHead
        title={`Risk Disclosure Statement | ${APP_NAME}`}
        description="Comprehensive high-risk financial warning and leveraged derivative disclosure statement for BM Forex Hub."
        canonicalPath="/risk-disclosure"
      />
      <PublicNavbar />

      <main className="flex-1 max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-16 w-full space-y-8">
        <Breadcrumbs items={[{ name: 'Legal', path: '/terms' }, { name: 'Risk Disclosure', path: '/risk-disclosure' }]} />

        <div className="space-y-3">
          <div className="flex items-center gap-3">
            <div className="p-3 rounded-2xl bg-amber-500/10 text-amber-600 dark:text-amber-400">
              <AlertTriangle className="w-6 h-6" aria-hidden="true" />
            </div>
            <div>
              <h1 className="text-2xl sm:text-3xl font-extrabold text-content-primary tracking-tight">
                High-Risk Financial Disclosure &amp; Warning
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
              <TrendingDown className="w-4 h-4 text-loss" />
              <span>1. Leveraged Trading Risk Warning</span>
            </h2>
            <p>
              Trading foreign exchange (Forex), contracts for difference (CFDs), commodities, and cryptocurrencies carries an inherently high level of risk and may not be suitable for all investors.
            </p>
            <p className="font-semibold text-loss">
              HIGH LEVERAGE CAN WORK AGAINST YOU AS WELL AS FOR YOU. YOU MAY SUSTAIN A TOTAL LOSS OF INITIAL FUNDS AND SHOULD NEVER INVEST CAPITAL YOU CANNOT AFFORD TO LOSE.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-base sm:text-lg font-bold text-content-primary flex items-center gap-2">
              <ShieldAlert className="w-4 h-4 text-brand-primary" />
              <span>2. Algorithmic Software &amp; Bot Automation</span>
            </h2>
            <p>
              Automated trading tools, bots (including MT5-OO1), and indicators (including BM Quantum Edge) execute systematic parameters. No algorithmic system can guarantee profits or prevent sudden drawdown during extreme market volatility, slippage, broker connectivity dropouts, or geopolitical flash crashes.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-base sm:text-lg font-bold text-content-primary flex items-center gap-2">
              <Scale className="w-4 h-4 text-brand-primary" />
              <span>3. Regulatory &amp; Independent Advice</span>
            </h2>
            <p>
              BM Forex Hub is an educational, analytical, and software tooling technology platform. We are not a regulated broker, registered investment adviser, or asset custodian. You must seek independent financial counsel if in doubt regarding your personal risk profile.
            </p>
          </section>
        </div>
      </main>

      <PublicFooter />
    </div>
  );
};

export default RiskDisclosurePage;
