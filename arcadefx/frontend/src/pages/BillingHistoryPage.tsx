import React, { useState, useEffect, useMemo } from 'react';
import { Link } from 'react-router-dom';
import {
  CreditCard,
  ShieldCheck,
  CheckCircle2,
  Clock,
  AlertTriangle,
  RefreshCw,
  ExternalLink,
  ChevronRight,
  Receipt,
  Download,
  Calendar,
  Sparkles,
  ArrowUpRight,
  XCircle,
  HelpCircle
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { api } from '../services/api';
import { ALL_PLANS, PlanConfig, getPlanByCode } from '../config/plansConfig';
import { UnifiedCheckoutModal } from '../components/payments/UnifiedCheckoutModal';

interface ActiveSubscriptionEvaluation {
  isActive: boolean;
  plan: PlanConfig | null;
  planName: string;
  description: string;
  isExpired: boolean;
  daysRemaining: number | null;
  periodEnd: string | null;
}

export const BillingHistoryPage: React.FC = () => {
  const { user } = useAuth();
  const [subscription, setSubscription] = useState<any | null>(null);
  const [payments, setPayments] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [selectedPlanForCheckout, setSelectedPlanForCheckout] = useState<PlanConfig | null>(null);
  const [selectedReceipt, setSelectedReceipt] = useState<any | null>(null);

  const loadBillingData = async () => {
    setIsLoading(true);
    setLoadError(null);
    try {
      const [subRes, historyRes] = await Promise.all([
        (api as any).request('/billing/subscription').catch((err: any) => {
          // 404 or missing subscription is a valid unsubscribed state, not a network crash
          if (err?.status === 404 || err?.status === 401) {
            return { success: true, subscription: null };
          }
          throw err;
        }),
        (api as any).request('/billing/history').catch((err: any) => {
          if (err?.status === 404 || err?.status === 401) {
            return { success: true, payments: [] };
          }
          throw err;
        })
      ]);

      if (subRes && subRes.subscription) {
        setSubscription(subRes.subscription);
      } else {
        setSubscription(null);
      }

      if (historyRes && Array.isArray(historyRes.payments)) {
        setPayments(historyRes.payments);
      } else {
        setPayments([]);
      }
    } catch (err: any) {
      console.error('Failed to load billing details:', err);
      setLoadError(err?.message || 'Unable to connect to the billing service. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadBillingData();
  }, []);

  // Strict evaluation of active paid subscription state
  const activeSubInfo = useMemo<ActiveSubscriptionEvaluation>(() => {
    if (!subscription) {
      return {
        isActive: false,
        plan: null,
        planName: 'Free Community Tier',
        description: 'You are currently on the baseline community tier with standard latency data and public analysis.',
        isExpired: false,
        daysRemaining: null,
        periodEnd: null
      };
    }

    const status = String(subscription.status || '').toLowerCase().trim();
    const planKey = String(subscription.plan_key || subscription.plan_code || subscription.planCode || '').toLowerCase().trim();
    const periodEnd = subscription.current_period_end || subscription.currentPeriodEnd || null;

    // Explicit non-active statuses or non-paid tier
    const isInactiveStatus = !status || ['none', 'inactive', 'canceled', 'cancelled', 'expired', 'free'].includes(status);
    const isFreePlan = ['starter', 'free', 'community', 'free_community'].includes(planKey);

    // Check expiration
    let isExpired = status === 'expired';
    let daysRemaining: number | null = null;
    if (periodEnd) {
      const expiry = new Date(periodEnd);
      if (!isNaN(expiry.getTime())) {
        const diffMs = expiry.getTime() - Date.now();
        daysRemaining = Math.max(0, Math.ceil(diffMs / (1000 * 60 * 60 * 24)));
        if (diffMs <= 0) {
          isExpired = true;
        }
      }
    }

    // If marked none/inactive/expired/free or has no real subscription ID, treat as State A
    if (isInactiveStatus || isFreePlan || isExpired || (!subscription.id && !subscription.subscriptionId)) {
      return {
        isActive: false,
        plan: null,
        planName: 'Free Community Tier',
        description: 'You are currently on the baseline community tier with standard latency data and public analysis.',
        isExpired,
        daysRemaining: isExpired ? 0 : null,
        periodEnd
      };
    }

    // Active paid tier
    const matchedPlan = getPlanByCode(planKey) || ALL_PLANS.find(p =>
      p.id.toLowerCase() === planKey ||
      p.name.toLowerCase() === String(subscription.plan_name || subscription.planName || '').toLowerCase()
    ) || null;

    return {
      isActive: ['active', 'trialing'].includes(status),
      plan: matchedPlan,
      planName: matchedPlan?.name || subscription.plan_name || subscription.planName || 'Active Premium Plan',
      description: matchedPlan?.description || 'Active premium subscription tier with high-frequency updates and full analytical access.',
      isExpired: false,
      daysRemaining,
      periodEnd
    };
  }, [subscription]);

  return (
    <div className="space-y-6 max-w-6xl mx-auto">
      {/* Top Banner / Title */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-border pb-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-black text-content-primary flex items-center gap-2.5">
            <CreditCard className="w-6 h-6 text-brand-400" />
            <span>Subscriptions & Billing</span>
          </h1>
          <p className="text-xs text-content-secondary mt-1">
            Manage your BM Forex Hub licenses, signals, indicators, and transaction history.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={loadBillingData}
            disabled={isLoading}
            className="p-2 rounded-xl bg-surface-secondary border border-border text-content-muted hover:text-content-primary transition disabled:opacity-50"
            title="Refresh billing data"
          >
            <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} />
          </button>
          <Link
            to="/pricing"
            className="px-4 py-2 rounded-xl bg-brand-500 hover:bg-brand-600 text-white text-xs font-bold transition flex items-center gap-1.5 shadow-sm"
          >
            <span>Browse All Plans</span>
            <ArrowUpRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      </div>

      {/* Subscription Status Card */}
      {isLoading ? (
        /* State C: Loading Skeleton (prevents flicker) */
        <div className="p-6 rounded-2xl border border-border bg-surface relative overflow-hidden animate-pulse">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
            <div className="space-y-3 flex-1">
              <div className="flex items-center gap-2.5">
                <div className="h-3 w-20 bg-surface-secondary rounded" />
                <div className="h-5 w-24 bg-surface-secondary rounded-full" />
              </div>
              <div className="h-7 w-64 bg-surface-secondary rounded" />
              <div className="h-4 w-full max-w-lg bg-surface-secondary rounded" />
            </div>
            <div className="w-64 h-12 bg-surface-secondary rounded-xl shrink-0" />
          </div>
        </div>
      ) : loadError ? (
        /* State D: Explicit Error State */
        <div className="p-6 rounded-2xl border border-red-500/30 bg-red-500/5 relative overflow-hidden">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-start gap-3">
              <AlertTriangle className="w-5 h-5 text-red-400 shrink-0 mt-0.5" />
              <div>
                <h3 className="text-sm font-bold text-red-300">Unable to load subscription details</h3>
                <p className="text-xs text-content-muted mt-1">{loadError}</p>
              </div>
            </div>
            <button
              onClick={loadBillingData}
              className="px-4 py-2 rounded-xl bg-surface-secondary border border-border hover:bg-surface text-content-primary text-xs font-semibold transition shrink-0"
            >
              Retry
            </button>
          </div>
        </div>
      ) : !activeSubInfo.isActive ? (
        /* State A: Unsubscribed / Free Community Tier (Exact Reference Screenshot 2) */
        <div className="p-6 rounded-2xl border border-border bg-surface relative overflow-hidden">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
            <div className="space-y-3">
              <div className="flex items-center gap-2.5">
                <span className="text-xs font-mono uppercase tracking-wider text-content-muted">Current Plan</span>
                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider border bg-amber-500/10 text-amber-400 border-amber-500/30">
                  FREE / INACTIVE
                </span>
              </div>

              <h2 className="text-2xl font-extrabold text-content-primary">
                Free Community Tier
              </h2>

              <p className="text-xs text-content-secondary max-w-xl">
                You are currently on the baseline community tier with standard latency data and public analysis.
              </p>
            </div>

            <div className="flex flex-col sm:flex-row lg:flex-col gap-2 shrink-0">
              <Link
                to="/pricing"
                className="px-5 py-3 rounded-xl bg-gradient-to-r from-blue-600 via-indigo-600 to-purple-600 hover:from-blue-500 hover:to-purple-500 text-white text-xs font-bold transition text-center shadow-md flex items-center justify-center gap-2 group"
              >
                <Sparkles className="w-4 h-4 text-amber-300 group-hover:scale-110 transition-transform" />
                <span>Upgrade to Pro / Bot License</span>
              </Link>
              <p className="text-[10px] text-content-muted text-center lg:text-right">
                Need assistance? Email billing@bmforexhub.exchange
              </p>
            </div>
          </div>
        </div>
      ) : (
        /* State B: Active Paid Subscription */
        <div className="p-6 rounded-2xl border border-border bg-surface relative overflow-hidden">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
            <div className="space-y-3">
              <div className="flex items-center gap-2.5">
                <span className="text-xs font-mono uppercase tracking-wider text-content-muted">Current Plan</span>
                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider border bg-emerald-500/10 text-emerald-400 border-emerald-500/30">
                  ACTIVE
                </span>
              </div>

              <h2 className="text-2xl font-extrabold text-content-primary">
                {activeSubInfo.planName}
              </h2>

              <p className="text-xs text-content-secondary max-w-xl">
                {activeSubInfo.description}
              </p>

              {activeSubInfo.periodEnd && (
                <div className="flex items-center gap-4 text-xs font-mono text-content-muted pt-1">
                  <span className="flex items-center gap-1.5">
                    <Calendar className="w-3.5 h-3.5 text-brand-400" />
                    Renewal / Expiry:{' '}
                    <strong className="text-content-primary">
                      {new Date(activeSubInfo.periodEnd).toLocaleDateString(undefined, {
                        year: 'numeric',
                        month: 'short',
                        day: 'numeric'
                      })}
                    </strong>
                  </span>
                  {activeSubInfo.daysRemaining !== null && (
                    <span className={activeSubInfo.daysRemaining < 5 ? 'text-amber-400 font-bold' : 'text-content-secondary'}>
                      ({activeSubInfo.daysRemaining} {activeSubInfo.daysRemaining === 1 ? 'day' : 'days'} remaining)
                    </span>
                  )}
                </div>
              )}
            </div>

            <div className="flex flex-col sm:flex-row lg:flex-col gap-2 shrink-0">
              <div className="flex gap-2">
                <Link
                  to="/pricing"
                  className="px-4 py-2.5 rounded-xl bg-surface-secondary border border-border hover:bg-surface text-content-primary text-xs font-semibold transition text-center"
                >
                  Change Plan
                </Link>
                {activeSubInfo.plan && (
                  <button
                    onClick={() => setSelectedPlanForCheckout(activeSubInfo.plan)}
                    className="px-4 py-2.5 rounded-xl bg-brand-500 hover:bg-brand-600 text-white text-xs font-bold transition text-center shadow-sm"
                  >
                    Renew Early
                  </button>
                )}
              </div>
              <p className="text-[10px] text-content-muted text-center lg:text-right">
                Need assistance? Email billing@bmforexhub.exchange
              </p>
            </div>
          </div>

          {/* Feature Entitlement Highlights if active paid plan */}
          {activeSubInfo.plan && (
            <div className="mt-6 pt-5 border-t border-border/60">
              <span className="text-[10px] font-mono uppercase tracking-wider text-content-muted block mb-2.5">
                Included Entitlements & Features
              </span>
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2">
                {Object.entries(activeSubInfo.plan.features)
                  .filter(([_, enabled]) => Boolean(enabled))
                  .map(([featKey], i) => (
                    <div key={i} className="flex items-center gap-2 text-xs text-content-secondary">
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                      <span className="capitalize">{featKey.replace(/([A-Z])/g, ' $1').trim()}</span>
                    </div>
                  ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Payment History Table */}
      <div className="rounded-2xl border border-border bg-surface p-5 space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Receipt className="w-4 h-4 text-brand-400" />
            <h3 className="text-sm font-bold text-content-primary">Payment & Invoice History</h3>
          </div>
          <span className="text-xs font-mono text-content-muted">
            {payments.length} {payments.length === 1 ? 'Transaction' : 'Transactions'}
          </span>
        </div>

        {isLoading ? (
          <div className="py-12 text-center text-xs text-content-muted font-mono">
            <RefreshCw className="w-5 h-5 animate-spin mx-auto mb-2 text-brand-400" />
            Loading transaction history...
          </div>
        ) : payments.length === 0 ? (
          <div className="py-12 text-center space-y-2 border border-dashed border-border rounded-xl">
            <Receipt className="w-8 h-8 text-content-muted mx-auto" />
            <p className="text-xs text-content-secondary font-medium">No recorded transactions found.</p>
            <p className="text-[11px] text-content-muted max-w-sm mx-auto">
              When you purchase a bot license, signal membership, or mentorship session, receipts will appear here.
            </p>
            <div className="pt-2">
              <Link
                to="/pricing"
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-surface-secondary border border-border text-xs text-content-primary hover:bg-surface font-semibold"
              >
                Browse Plans Catalog
              </Link>
            </div>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="bg-surface-secondary text-content-secondary uppercase text-[10px] tracking-wider border-b border-border">
                <tr>
                  <th className="py-2.5 px-3">Date</th>
                  <th className="py-2.5 px-3">Reference / Order</th>
                  <th className="py-2.5 px-3">Plan / Description</th>
                  <th className="py-2.5 px-3">Method / Gateway</th>
                  <th className="py-2.5 px-3">Amount</th>
                  <th className="py-2.5 px-3">Status</th>
                  <th className="py-2.5 px-3 text-right">Receipt</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {payments.map((p) => {
                  const isSuccess = p.status === 'succeeded' || p.status === 'success' || p.status === 'confirmed';
                  const isPending = p.status === 'pending';
                  const isFailed = p.status === 'failed';

                  return (
                    <tr key={p.id} className="hover:bg-surface-secondary/40 transition">
                      <td className="py-3 px-3 font-mono text-[11px] text-content-muted whitespace-nowrap">
                        {new Date(p.created_at).toLocaleDateString(undefined, {
                          year: 'numeric',
                          month: 'short',
                          day: 'numeric'
                        })}
                      </td>
                      <td className="py-3 px-3 font-mono text-[11px] text-content-primary">
                        <span className="font-semibold">{p.payment_reference || p.reference || p.id}</span>
                      </td>
                      <td className="py-3 px-3 font-medium text-content-primary">
                        {p.plan_name || p.plan_id || 'Subscription'}
                      </td>
                      <td className="py-3 px-3 text-content-secondary capitalize">
                        {p.provider === 'kora'
                          ? 'Kora (M-Pesa / Card)'
                          : p.provider === 'binance_usdt'
                          ? 'Binance USDT TRC20'
                          : p.provider || 'Gateway'}
                      </td>
                      <td className="py-3 px-3 font-mono font-semibold text-content-primary">
                        ${p.amount_usd ? Number(p.amount_usd).toFixed(2) : '0.00'}
                        {p.amount_kes && (
                          <span className="text-[10px] text-content-muted block">
                            (KES {Number(p.amount_kes).toLocaleString()})
                          </span>
                        )}
                      </td>
                      <td className="py-3 px-3">
                        <span
                          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                            isSuccess
                              ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                              : isPending
                              ? 'bg-amber-500/10 text-amber-400 border border-amber-500/20'
                              : 'bg-red-500/10 text-red-400 border border-red-500/20'
                          }`}
                        >
                          {isSuccess && <CheckCircle2 className="w-3 h-3" />}
                          {isPending && <Clock className="w-3 h-3" />}
                          {isFailed && <XCircle className="w-3 h-3" />}
                          <span>{p.status}</span>
                        </span>
                      </td>
                      <td className="py-3 px-3 text-right">
                        <button
                          onClick={() => setSelectedReceipt(p)}
                          className="px-2.5 py-1 rounded-lg bg-surface-secondary hover:bg-surface border border-border text-[11px] text-content-primary font-medium transition inline-flex items-center gap-1"
                        >
                          <Receipt className="w-3 h-3" />
                          <span>View</span>
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Receipt Modal */}
      {selectedReceipt && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-md rounded-2xl border border-border bg-surface p-6 shadow-2xl relative space-y-4">
            <div className="flex items-center justify-between border-b border-border pb-3">
              <div className="flex items-center gap-2">
                <Receipt className="w-5 h-5 text-brand-400" />
                <span className="font-bold text-sm text-content-primary">Payment Receipt</span>
              </div>
              <button
                onClick={() => setSelectedReceipt(null)}
                className="text-content-muted hover:text-content-primary text-lg"
              >
                &times;
              </button>
            </div>

            <div className="p-4 rounded-xl bg-surface-secondary border border-border/80 space-y-3 font-mono text-xs">
              <div className="flex justify-between">
                <span className="text-content-muted">Receipt Ref:</span>
                <span className="font-bold text-content-primary">{selectedReceipt.payment_reference || selectedReceipt.id}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-content-muted">Date:</span>
                <span className="text-content-primary">
                  {new Date(selectedReceipt.created_at).toLocaleString()}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-content-muted">Customer:</span>
                <span className="text-content-primary">{selectedReceipt.customer_email || user?.email}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-content-muted">Service / Plan:</span>
                <span className="text-brand-400 font-bold">{selectedReceipt.plan_name || selectedReceipt.plan_id}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-content-muted">Gateway:</span>
                <span className="capitalize text-content-primary">{selectedReceipt.provider}</span>
              </div>
              <div className="flex justify-between pt-2 border-t border-border">
                <span className="text-content-muted font-bold">Total Paid:</span>
                <span className="font-extrabold text-profit">
                  ${Number(selectedReceipt.amount_usd || 0).toFixed(2)} USD
                  {selectedReceipt.amount_kes && ` (~KES ${Number(selectedReceipt.amount_kes).toLocaleString()})`}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-content-muted">Status:</span>
                <span className="font-bold text-emerald-400 uppercase">{selectedReceipt.status}</span>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                onClick={() => window.print()}
                className="px-4 py-2 rounded-xl bg-surface-secondary hover:bg-surface border border-border text-xs font-semibold text-content-primary inline-flex items-center gap-1.5 transition"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Print / Save PDF</span>
              </button>
              <button
                onClick={() => setSelectedReceipt(null)}
                className="px-4 py-2 rounded-xl bg-brand-500 hover:bg-brand-600 text-white text-xs font-bold transition"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Checkout Modal */}
      {selectedPlanForCheckout && (
        <UnifiedCheckoutModal
          isOpen={Boolean(selectedPlanForCheckout)}
          plan={{
            code: selectedPlanForCheckout.code,
            name: selectedPlanForCheckout.name,
            priceUsd: selectedPlanForCheckout.priceUsd ?? (selectedPlanForCheckout.priceMonthlyCents / 100),
            priceKes: selectedPlanForCheckout.priceKes,
            description: selectedPlanForCheckout.description,
            billingType: selectedPlanForCheckout.billingType
          }}
          onClose={() => {
            setSelectedPlanForCheckout(null);
            loadBillingData();
          }}
          onSuccess={() => {
            setSelectedPlanForCheckout(null);
            loadBillingData();
          }}
        />
      )}
    </div>
  );
};
