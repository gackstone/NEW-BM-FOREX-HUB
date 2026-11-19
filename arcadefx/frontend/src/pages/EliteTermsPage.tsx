import React from 'react';
import { MetaHead } from '../components/common/MetaHead';
import { PublicNavbar } from '../components/public/PublicNavbar';
import { PublicFooter } from '../components/public/PublicFooter';
import { Breadcrumbs } from '../components/public/Breadcrumbs';
import { Award, Scale, BookOpen, AlertTriangle } from 'lucide-react';
import { APP_NAME } from '../config/appConfig';

export const EliteTermsPage: React.FC = () => {
  return (
    <div className="min-h-screen bg-canvas text-content-primary flex flex-col antialiased ambient-glow-bg">
      <MetaHead
        title={`BM Elites Mentorship & VIP Membership Terms | ${APP_NAME}`}
        description="Terms and conditions governing enrollment, live classes, community access, and mentorship in the BM Elites program."
        canonicalPath="/terms-elite"
      />
      <PublicNavbar />

      <main className="flex-1 max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-16 w-full space-y-8">
        <Breadcrumbs items={[{ name: 'Legal', path: '/terms' }, { name: 'BM Elites Terms', path: '/terms-elite' }]} />

        <div className="space-y-3">
          <div className="flex items-center gap-3">
            <div className="p-3 rounded-2xl bg-brand-500/10 text-brand-600 dark:text-brand-400">
              <Award className="w-6 h-6" aria-hidden="true" />
            </div>
            <div>
              <h1 className="text-2xl sm:text-3xl font-extrabold text-content-primary tracking-tight">
                BM Elites Mentorship &amp; Membership Agreement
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
              <BookOpen className="w-4 h-4 text-brand-primary" />
              <span>1. Program Scope &amp; Educational Structure</span>
            </h2>
            <p>
              The BM Elites program provides systematic trading education, weekly live market breakdown webinars, proprietary indicator access (BM Quantum Edge), and community mentorship.
            </p>
            <p>
              All educational sessions and materials are strictly instructional and informative. Neither BM FOREX HUB LTD nor its instructors provide individualized investment advice or financial management services.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-base sm:text-lg font-bold text-content-primary flex items-center gap-2">
              <Scale className="w-4 h-4 text-brand-primary" />
              <span>2. Membership Entitlements &amp; Access Conduct</span>
            </h2>
            <ul className="list-disc pl-5 space-y-1.5">
              <li>Members receive non-transferable access to the BM Elites private trading circle and scheduled live classes.</li>
              <li>Unauthorized redistribution, recording, or commercial resale of intellectual property or proprietary indicators will result in immediate termination without refund.</li>
              <li>Respectful and constructive communication is mandatory in all official community forums.</li>
            </ul>
          </section>

          <section className="space-y-3">
            <h2 className="text-base sm:text-lg font-bold text-content-primary flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-brand-primary" />
              <span>3. Financial Risk Acknowledgment</span>
            </h2>
            <p>
              Forex and CFD trading carries substantial financial risk. Past student or instructor performance does not guarantee future results. Members trade entirely at their own discretion and risk.
            </p>
          </section>
        </div>
      </main>

      <PublicFooter />
    </div>
  );
};

export default EliteTermsPage;
