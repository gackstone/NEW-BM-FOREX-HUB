import React from 'react';
import { MetaHead } from '../components/common/MetaHead';
import { PublicNavbar } from '../components/public/PublicNavbar';
import { PublicFooter } from '../components/public/PublicFooter';
import { Breadcrumbs } from '../components/public/Breadcrumbs';
import { ShieldCheck, Copyright, Lock, FileCode } from 'lucide-react';
import { APP_NAME } from '../config/appConfig';

export const CopyrightIpPage: React.FC = () => {
  return (
    <div className="min-h-screen bg-canvas text-content-primary flex flex-col antialiased ambient-glow-bg">
      <MetaHead
        title={`Copyright & Intellectual Property Notice | ${APP_NAME}`}
        description="Copyright notice, proprietary algorithmic code protection, and trademark ownership for BM Forex Hub."
        canonicalPath="/copyright-ip"
      />
      <PublicNavbar />

      <main className="flex-1 max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-16 w-full space-y-8">
        <Breadcrumbs items={[{ name: 'Legal', path: '/terms' }, { name: 'Copyright & IP', path: '/copyright-ip' }]} />

        <div className="space-y-3">
          <div className="flex items-center gap-3">
            <div className="p-3 rounded-2xl bg-brand-500/10 text-brand-600 dark:text-brand-400">
              <Copyright className="w-6 h-6" aria-hidden="true" />
            </div>
            <div>
              <h1 className="text-2xl sm:text-3xl font-extrabold text-content-primary tracking-tight">
                Copyright &amp; Intellectual Property Notice
              </h1>
              <p className="text-xs text-content-muted">
                BM FOREX HUB LTD • All Rights Reserved
              </p>
            </div>
          </div>
        </div>

        <div className="framer-card p-6 sm:p-10 rounded-3xl space-y-8 text-xs sm:text-sm text-content-secondary leading-relaxed border border-border-subtle">
          <section className="space-y-3">
            <h2 className="text-base sm:text-lg font-bold text-content-primary flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-brand-primary" />
              <span>1. Ownership of Platform &amp; Trade Secrets</span>
            </h2>
            <p>
              All software, source code, user interfaces, branding, visual designs, audio assets, and quantitative analysis models comprising <strong>BM Forex Hub</strong> and <strong>BM FOREX HUB LTD</strong> are the exclusive intellectual property of BM FOREX HUB LTD and its licensors.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-base sm:text-lg font-bold text-content-primary flex items-center gap-2">
              <FileCode className="w-4 h-4 text-brand-primary" />
              <span>2. Algorithmic Trading Indicators (Pine Script v5)</span>
            </h2>
            <p>
              The <strong>BM Quantum Edge</strong> multi-engine indicator suite, its embedded mathematical formulas, trend filters, supply/demand algorithms, and Pine Script implementation are strictly protected trade secrets.
            </p>
            <p>
              Any attempt to decompile, reverse-engineer, leak, redistribute, copy, or commercially resell this script is strictly illegal and will be met with immediate legal enforcement.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-base sm:text-lg font-bold text-content-primary flex items-center gap-2">
              <Lock className="w-4 h-4 text-brand-primary" />
              <span>3. Trademarks &amp; Restrictions</span>
            </h2>
            <p>
              "BM Forex", "BM Forex Hub", "BM Quantum Edge", "BM Elites", and associated logos are registered or common-law trademarks of BM FOREX HUB LTD. MetaTrader 5 and MT5 are registered trademarks of MetaQuotes Software Corp. TradingView is a registered trademark of TradingView, Inc.
            </p>
          </section>
        </div>
      </main>

      <PublicFooter />
    </div>
  );
};

export default CopyrightIpPage;
