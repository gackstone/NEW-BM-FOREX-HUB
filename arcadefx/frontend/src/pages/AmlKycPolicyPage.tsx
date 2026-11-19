import React from 'react';
import { MetaHead } from '../components/common/MetaHead';
import { PublicNavbar } from '../components/public/PublicNavbar';
import { PublicFooter } from '../components/public/PublicFooter';
import { Breadcrumbs } from '../components/public/Breadcrumbs';
import { ShieldCheck, Scale, FileText, AlertTriangle } from 'lucide-react';
import { APP_NAME } from '../config/appConfig';

export const AmlKycPolicyPage: React.FC = () => {
  return (
    <div className="min-h-screen bg-canvas text-content-primary flex flex-col antialiased ambient-glow-bg">
      <MetaHead
        title={`AML & KYC Policy | ${APP_NAME}`}
        description="Anti-Money Laundering (AML) and Know Your Customer (KYC) Policy and Compliance Framework for BM Forex Hub."
        canonicalPath="/aml-kyc"
      />
      <PublicNavbar />

      <main className="flex-1 max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-16 w-full space-y-8">
        <Breadcrumbs items={[{ name: 'Legal', path: '/terms' }, { name: 'AML & KYC Policy', path: '/aml-kyc' }]} />

        <div className="space-y-3">
          <div className="flex items-center gap-3">
            <div className="p-3 rounded-2xl bg-brand-500/10 text-brand-600 dark:text-brand-400">
              <ShieldCheck className="w-6 h-6" aria-hidden="true" />
            </div>
            <div>
              <h1 className="text-2xl sm:text-3xl font-extrabold text-content-primary tracking-tight">
                Anti-Money Laundering (AML) &amp; Know Your Customer (KYC) Policy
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
              <span>1. Introduction &amp; Commitment</span>
            </h2>
            <p>
              This Anti-Money Laundering (AML) and Know Your Customer (KYC) Policy outlines the steadfast commitment of <strong>BM FOREX HUB LTD</strong> ("Company," "we," "our," or "us") to preventing money laundering, terrorist financing, fraud, identity theft, and other financial crimes.
            </p>
            <p>
              This Policy applies to all customers, students, members, subscribers, business partners, and users of our trading intelligence platform, educational modules, and automated software services.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-base sm:text-lg font-bold text-content-primary flex items-center gap-2">
              <FileText className="w-4 h-4 text-brand-primary" />
              <span>2. Purpose &amp; Scope</span>
            </h2>
            <ul className="list-disc pl-5 space-y-1.5">
              <li>Protect BM FOREX HUB LTD and its community from financial crime and unauthorized impersonation.</li>
              <li>Verify customer identity using industry-standard identity verification partners (including Didit v3 Identity Suite).</li>
              <li>Prevent fraud, chargeback abuse, and unauthorized synthetic identities.</li>
              <li>Comply with international anti-money laundering and counter-terrorist financing directives.</li>
            </ul>
          </section>

          <section className="space-y-3">
            <h2 className="text-base sm:text-lg font-bold text-content-primary flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-brand-primary" />
              <span>3. Verification Tiers &amp; Due Diligence</span>
            </h2>
            <p>
              Depending on account activity, subscription tier, and payment methods (e.g., cryptocurrency settlement or enterprise bot fleet orchestration), users may be required to complete Customer Due Diligence (CDD), including:
            </p>
            <ul className="list-disc pl-5 space-y-1.5">
              <li>Valid government-issued national identity document, passport, or driver's license.</li>
              <li>Biometric liveness detection and facial match verification.</li>
              <li>Proof of residential address (bank statement, utility bill within 90 days).</li>
              <li>Sanctions and PEP (Politically Exposed Persons) screening.</li>
            </ul>
          </section>

          <section className="space-y-3">
            <h2 className="text-base sm:text-lg font-bold text-content-primary flex items-center gap-2">
              <Scale className="w-4 h-4 text-brand-primary" />
              <span>4. Prohibited Jurisdictions &amp; Activities</span>
            </h2>
            <p>
              BM Forex Hub prohibits service access to individuals or entities located in FATF blacklisted or sanctioned jurisdictions, including but not limited to North Korea, Iran, and Syria, as well as persons listed on UN, OFAC, or EU sanctions databases.
            </p>
          </section>
        </div>
      </main>

      <PublicFooter />
    </div>
  );
};

export default AmlKycPolicyPage;
