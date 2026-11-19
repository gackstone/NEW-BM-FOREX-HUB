import React, { useState, useEffect } from 'react';
import { ShieldCheck, ShieldAlert, ArrowRight, CheckCircle2, Clock, XCircle, AlertTriangle } from 'lucide-react';
import { api } from '../services/api';
import { APP_NAME } from '../config/appConfig';

export const KYCPage: React.FC = () => {
  const [kycStatus, setKycStatus] = useState<any | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isStartingSession, setIsStartingSession] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const fetchKycStatus = async () => {
    try {
      setIsLoading(true);
      const res = await (api as any).request('/kyc/status');
      setKycStatus(res.kyc);
    } catch (err: any) {
      setErrorMsg(err.message || 'Unable to retrieve KYC status.');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchKycStatus();
  }, []);

  const handleStartVerification = async () => {
    setIsStartingSession(true);
    setErrorMsg(null);
    try {
      const res = await (api as any).request('/kyc/session', {
        method: 'POST',
        body: JSON.stringify({})
      });

      if (res.sessionUrl) {
        window.location.href = res.sessionUrl;
      } else {
        throw new Error('Didit verification session URL not returned.');
      }
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to initiate Didit KYC session.');
    } finally {
      setIsStartingSession(false);
    }
  };

  const status = kycStatus?.status || 'NOT_STARTED';

  return (
    <div className="max-w-4xl mx-auto px-4 py-8 space-y-6">
      <div className="border-b border-border pb-5">
        <div className="flex items-center space-x-3">
          <div className="p-2.5 rounded-xl bg-brand-500/10 text-brand-400 border border-brand-500/20">
            <ShieldCheck className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-content-primary">
              Identity Verification (KYC / AML)
            </h1>
            <p className="text-xs text-content-muted mt-1">
              Powered by Didit Identity Verification. Secure, institutional-grade compliance for {APP_NAME}.
            </p>
          </div>
        </div>
      </div>

      {errorMsg && (
        <div className="p-4 rounded-xl bg-loss/10 border border-loss/20 text-loss text-xs flex items-center space-x-2">
          <AlertTriangle className="w-4 h-4 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* STATUS OVERVIEW CARD */}
      <div className="rounded-xl border border-border bg-surface p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-border-subtle pb-4">
          <div>
            <span className="text-xs text-content-muted uppercase tracking-wider block">Current Verification Status</span>
            <div className="flex items-center space-x-2 mt-1">
              {status === 'APPROVED' ? (
                <>
                  <CheckCircle2 className="w-5 h-5 text-profit" />
                  <span className="text-lg font-bold text-profit">VERIFIED (APPROVED)</span>
                </>
              ) : status === 'IN_REVIEW' || status === 'PENDING' ? (
                <>
                  <Clock className="w-5 h-5 text-amber-400" />
                  <span className="text-lg font-bold text-amber-400">IN REVIEW / PENDING</span>
                </>
              ) : status === 'DECLINED' ? (
                <>
                  <XCircle className="w-5 h-5 text-loss" />
                  <span className="text-lg font-bold text-loss">DECLINED / REJECTED</span>
                </>
              ) : (
                <>
                  <ShieldAlert className="w-5 h-5 text-content-muted" />
                  <span className="text-lg font-bold text-content-primary">NOT VERIFIED</span>
                </>
              )}
            </div>
          </div>

          <div>
            {status !== 'APPROVED' && (
              <button
                onClick={handleStartVerification}
                disabled={isStartingSession}
                className="px-5 py-2.5 rounded-xl bg-brand-500 hover:bg-brand-600 text-white font-bold text-xs flex items-center space-x-2 transition-colors shadow-md disabled:opacity-50"
              >
                <span>{isStartingSession ? 'Launching Didit Verification...' : status === 'DECLINED' ? 'Resubmit Verification' : 'Start Identity Verification'}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>

        {/* Verification Details */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2">
          <div className="p-3.5 rounded-lg bg-surface-secondary border border-border-subtle">
            <span className="text-content-muted block text-[10px] uppercase">Compliance Workflow</span>
            <span className="font-semibold text-content-primary text-xs mt-0.5 block">Didit v3 Identity Suite</span>
          </div>
          <div className="p-3.5 rounded-lg bg-surface-secondary border border-border-subtle">
            <span className="text-content-muted block text-[10px] uppercase">Document Type</span>
            <span className="font-semibold text-content-primary text-xs mt-0.5 block">{kycStatus?.documentType || 'Passport / National ID'}</span>
          </div>
          <div className="p-3.5 rounded-lg bg-surface-secondary border border-border-subtle">
            <span className="text-content-muted block text-[10px] uppercase">Last Updated</span>
            <span className="font-semibold text-content-primary text-xs mt-0.5 block">
              {kycStatus?.updatedAt ? new Date(kycStatus.updatedAt).toLocaleDateString() : 'Pending Submission'}
            </span>
          </div>
        </div>
      </div>

      {/* WHY VERIFICATION MATTERS */}
      <div className="rounded-xl border border-border bg-surface p-6 space-y-4">
        <h3 className="text-base font-bold text-content-primary">Why Complete Identity Verification?</h3>
        <p className="text-xs text-content-secondary leading-relaxed">
          {APP_NAME} complies with international anti-money laundering (AML) and counter-terrorist financing (CTF) standards.
          Completing Didit verification protects your trading accounts, unlocks institutional bot fleet orchestration, and enables crypto settlement.
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
          <div className="flex items-start space-x-2.5 text-xs text-content-secondary">
            <CheckCircle2 className="w-4 h-4 text-brand-400 shrink-0 mt-0.5" />
            <span>Encrypted government ID OCR and biometric liveness check.</span>
          </div>
          <div className="flex items-start space-x-2.5 text-xs text-content-secondary">
            <CheckCircle2 className="w-4 h-4 text-brand-400 shrink-0 mt-0.5" />
            <span>Zero broker passwords stored; identity records strictly isolated.</span>
          </div>
          <div className="flex items-start space-x-2.5 text-xs text-content-secondary">
            <CheckCircle2 className="w-4 h-4 text-brand-400 shrink-0 mt-0.5" />
            <span>Instant automated approvals in under 2 minutes.</span>
          </div>
          <div className="flex items-start space-x-2.5 text-xs text-content-secondary">
            <CheckCircle2 className="w-4 h-4 text-brand-400 shrink-0 mt-0.5" />
            <span>Full compliance with global financial regulatory guidelines.</span>
          </div>
        </div>
      </div>
    </div>
  );
};

export default KYCPage;
