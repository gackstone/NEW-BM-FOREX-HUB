import React, { useState, useEffect } from 'react';
import {
  Wallet,
  CreditCard,
  ShieldCheck,
  CheckCircle2,
  Clock,
  AlertTriangle,
  RefreshCw,
  ExternalLink,
  Search,
  Filter,
  Sliders,
  DollarSign,
  TrendingUp,
  UserCheck,
  XCircle,
  Plus,
  Receipt,
  ArrowUpRight,
  Send
} from 'lucide-react';
import { api } from '../../services/api';
import { ALL_PLANS } from '../../config/plansConfig';

export const AdminCommerceTab: React.FC = () => {
  const [metrics, setMetrics] = useState<any | null>(null);
  const [payments, setPayments] = useState<any[]>([]);
  const [subscriptions, setSubscriptions] = useState<any[]>([]);
  const [activeSubTab, setActiveSubTab] = useState<'payments' | 'subscriptions'>('payments');
  const [loading, setLoading] = useState<boolean>(true);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [providerFilter, setProviderFilter] = useState<string>('all');
  const [feedback, setFeedback] = useState<{ text: string; type: 'success' | 'error' } | null>(null);

  // Grant Subscription Modal State
  const [showGrantModal, setShowGrantModal] = useState<boolean>(false);
  const [grantEmail, setGrantEmail] = useState<string>('');
  const [grantPlanKey, setGrantPlanKey] = useState<string>('pro');
  const [grantDays, setGrantDays] = useState<number>(30);
  const [grantNotes, setGrantNotes] = useState<string>('');
  const [isGranting, setIsGranting] = useState<boolean>(false);

  // Payment Verification / Detail Modal State
  const [selectedPayment, setSelectedPayment] = useState<any | null>(null);
  const [isVerifying, setIsVerifying] = useState<boolean>(false);

  const loadCommerceData = async () => {
    setLoading(true);
    setFeedback(null);
    try {
      const [metRes, payRes, subRes] = await Promise.all([
        (api as any).request('/billing/admin/metrics').catch(() => ({ success: true, metrics: null })),
        (api as any).request('/billing/admin/payments').catch(() => ({ success: true, payments: [] })),
        (api as any).request('/billing/admin/subscriptions').catch(() => ({ success: true, subscriptions: [] }))
      ]);

      if (metRes && metRes.metrics) setMetrics(metRes.metrics);
      if (payRes && payRes.payments) setPayments(payRes.payments);
      if (subRes && subRes.subscriptions) setSubscriptions(subRes.subscriptions);
    } catch (err: any) {
      setFeedback({ text: err.message || 'Failed to load commerce administration data.', type: 'error' });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadCommerceData();
  }, []);

  const handleGrantSubscription = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!grantEmail) {
      setFeedback({ text: 'Customer email is required to grant subscription.', type: 'error' });
      return;
    }

    setIsGranting(true);
    setFeedback(null);
    try {
      const res = await (api as any).request('/billing/admin/subscriptions/grant', {
        method: 'POST',
        body: JSON.stringify({
          userEmail: grantEmail.trim().toLowerCase(),
          planKey: grantPlanKey,
          durationDays: Number(grantDays),
          notes: grantNotes
        })
      });

      if (res && res.success) {
        setFeedback({ text: `Subscription successfully granted to ${grantEmail}!`, type: 'success' });
        setShowGrantModal(false);
        setGrantEmail('');
        setGrantNotes('');
        loadCommerceData();
      } else {
        setFeedback({ text: res?.error || 'Failed to grant subscription.', type: 'error' });
      }
    } catch (err: any) {
      setFeedback({ text: err.message || 'Network error granting subscription.', type: 'error' });
    } finally {
      setIsGranting(false);
    }
  };

  const handleVerifyReference = async (reference: string) => {
    if (!reference) return;
    setIsVerifying(true);
    try {
      const res = await (api as any).request(`/billing/verify/${encodeURIComponent(reference)}`);
      if (res && res.success) {
        setFeedback({
          text: `Payment ${reference} verified! Status: ${res.payment?.status || 'updated'}`,
          type: 'success'
        });
        loadCommerceData();
        if (selectedPayment) {
          setSelectedPayment(res.payment);
        }
      } else {
        setFeedback({ text: res?.error || 'Verification reported no change.', type: 'error' });
      }
    } catch (err: any) {
      setFeedback({ text: err.message || 'Error executing gateway verification.', type: 'error' });
    } finally {
      setIsVerifying(false);
    }
  };

  // Filtered Payments
  const filteredPayments = payments.filter(p => {
    const matchesSearch =
      !searchQuery ||
      (p.payment_reference && p.payment_reference.toLowerCase().includes(searchQuery.toLowerCase())) ||
      (p.customer_email && p.customer_email.toLowerCase().includes(searchQuery.toLowerCase())) ||
      (p.plan_name && p.plan_name.toLowerCase().includes(searchQuery.toLowerCase()));

    const matchesStatus = statusFilter === 'all' || p.status === statusFilter;
    const matchesProvider = providerFilter === 'all' || p.provider === providerFilter;

    return matchesSearch && matchesStatus && matchesProvider;
  });

  // Filtered Subscriptions
  const filteredSubscriptions = subscriptions.filter(s => {
    const matchesSearch =
      !searchQuery ||
      (s.customer_email && s.customer_email.toLowerCase().includes(searchQuery.toLowerCase())) ||
      (s.plan_name && s.plan_name.toLowerCase().includes(searchQuery.toLowerCase())) ||
      (s.user_id && s.user_id.toLowerCase().includes(searchQuery.toLowerCase()));

    const matchesStatus = statusFilter === 'all' || s.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  return (
    <div className="space-y-6">
      {/* KPI Summary Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="p-4 rounded-xl border border-border bg-surface">
          <div className="flex items-center justify-between text-content-muted">
            <span className="text-[10px] uppercase font-mono tracking-wider">Gross Volume (USD)</span>
            <DollarSign className="w-4 h-4 text-brand-400" />
          </div>
          <span className="text-xl font-mono font-bold text-profit mt-1 block">
            ${Number(metrics?.totalRevenueUsd || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </span>
          <span className="text-[10px] text-content-muted">
            ~KES {Number(metrics?.totalRevenueKes || 0).toLocaleString()}
          </span>
        </div>

        <div className="p-4 rounded-xl border border-border bg-surface">
          <div className="flex items-center justify-between text-content-muted">
            <span className="text-[10px] uppercase font-mono tracking-wider">Active Subscriptions</span>
            <UserCheck className="w-4 h-4 text-emerald-400" />
          </div>
          <span className="text-xl font-mono font-bold text-content-primary mt-1 block">
            {metrics?.activeSubscriptions || 0}
          </span>
          <span className="text-[10px] text-content-muted">Licensed active traders</span>
        </div>

        <div className="p-4 rounded-xl border border-border bg-surface">
          <div className="flex items-center justify-between text-content-muted">
            <span className="text-[10px] uppercase font-mono tracking-wider">Paid Invoices</span>
            <CheckCircle2 className="w-4 h-4 text-brand-400" />
          </div>
          <span className="text-xl font-mono font-bold text-brand-400 mt-1 block">
            {metrics?.paidPaymentsCount || 0}
          </span>
          <span className="text-[10px] text-content-muted">
            {metrics?.totalPaymentsCount || 0} Total Initiated
          </span>
        </div>

        <div className="p-4 rounded-xl border border-border bg-surface">
          <div className="flex items-center justify-between text-content-muted">
            <span className="text-[10px] uppercase font-mono tracking-wider">Conversion Rate</span>
            <TrendingUp className="w-4 h-4 text-emerald-400" />
          </div>
          <span className="text-xl font-mono font-bold text-emerald-400 mt-1 block">
            {metrics?.successRate || '100%'}
          </span>
          <span className="text-[10px] text-content-muted">Gateway completion ratio</span>
        </div>
      </div>

      {/* Notifications / Feedback */}
      {feedback && (
        <div
          className={`p-3.5 rounded-xl border text-xs flex items-center justify-between ${
            feedback.type === 'success'
              ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300'
              : 'border-red-500/30 bg-red-500/10 text-red-300'
          }`}
        >
          <div className="flex items-center gap-2">
            {feedback.type === 'success' ? (
              <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-400" />
            ) : (
              <AlertTriangle className="w-4 h-4 shrink-0 text-red-400" />
            )}
            <span>{feedback.text}</span>
          </div>
          <button onClick={() => setFeedback(null)} className="text-content-muted hover:text-content-primary">
            &times;
          </button>
        </div>
      )}

      {/* Sub-Tabs & Action Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-border pb-3">
        <div className="flex items-center gap-2">
          <button
            onClick={() => setActiveSubTab('payments')}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition ${
              activeSubTab === 'payments'
                ? 'bg-brand-500 text-white'
                : 'bg-surface-secondary text-content-secondary hover:text-content-primary'
            }`}
          >
            <Receipt className="w-3.5 h-3.5" />
            <span>Payments Ledger ({payments.length})</span>
          </button>
          <button
            onClick={() => setActiveSubTab('subscriptions')}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition ${
              activeSubTab === 'subscriptions'
                ? 'bg-brand-500 text-white'
                : 'bg-surface-secondary text-content-secondary hover:text-content-primary'
            }`}
          >
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>Customer Subscriptions ({subscriptions.length})</span>
          </button>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => setShowGrantModal(true)}
            className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition flex items-center gap-1.5 shadow-sm"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Grant Subscription</span>
          </button>
          <button
            onClick={loadCommerceData}
            disabled={loading}
            className="p-1.5 rounded-lg bg-surface-secondary border border-border text-content-muted hover:text-content-primary transition"
            title="Refresh commerce data"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {/* Search & Filter Toolbar */}
      <div className="flex flex-col sm:flex-row gap-2">
        <div className="relative flex-1">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-content-muted" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={
              activeSubTab === 'payments'
                ? 'Search by reference, customer email, plan...'
                : 'Search by customer email, plan key...'
            }
            className="w-full pl-9 pr-3 py-2 rounded-xl bg-surface border border-border text-xs text-content-primary placeholder:text-content-muted focus:outline-none focus:border-brand-500"
          />
        </div>

        <div className="flex gap-2 shrink-0">
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3 py-2 rounded-xl bg-surface border border-border text-xs text-content-secondary focus:outline-none focus:border-brand-500"
          >
            <option value="all">All Statuses</option>
            <option value="succeeded">Succeeded</option>
            <option value="pending">Pending</option>
            <option value="failed">Failed</option>
            <option value="active">Active (Subs)</option>
            <option value="expired">Expired (Subs)</option>
          </select>

          {activeSubTab === 'payments' && (
            <select
              value={providerFilter}
              onChange={(e) => setProviderFilter(e.target.value)}
              className="px-3 py-2 rounded-xl bg-surface border border-border text-xs text-content-secondary focus:outline-none focus:border-brand-500"
            >
              <option value="all">All Gateways</option>
              <option value="kora">Kora (Mobile Money / Cards)</option>
              <option value="bybit_usdt">Bybit USDT (TRC20)</option>
              <option value="binance_usdt">Legacy USDT (TRC20)</option>
              <option value="stripe">Stripe</option>
              <option value="admin_grant">Admin Manual Grant</option>
            </select>
          )}
        </div>
      </div>

      {/* SUB-TAB 1: PAYMENTS LEDGER */}
      {activeSubTab === 'payments' && (
        <div className="rounded-xl border border-border bg-surface overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="bg-surface-secondary text-content-secondary uppercase text-[10px] tracking-wider border-b border-border">
                <tr>
                  <th className="py-2.5 px-3">Date</th>
                  <th className="py-2.5 px-3">Reference</th>
                  <th className="py-2.5 px-3">Customer</th>
                  <th className="py-2.5 px-3">Plan / Product</th>
                  <th className="py-2.5 px-3">Gateway</th>
                  <th className="py-2.5 px-3">Amount</th>
                  <th className="py-2.5 px-3">Status</th>
                  <th className="py-2.5 px-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {filteredPayments.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="py-8 text-center text-content-muted">
                      No payments found matching filter criteria.
                    </td>
                  </tr>
                ) : (
                  filteredPayments.map((p) => {
                    const isSuccess = p.status === 'succeeded' || p.status === 'success' || p.status === 'confirmed';
                    const isPending = p.status === 'pending';

                    return (
                      <tr key={p.id} className="hover:bg-surface-secondary/40 transition">
                        <td className="py-2.5 px-3 font-mono text-[11px] text-content-muted whitespace-nowrap">
                          {new Date(p.created_at).toLocaleDateString(undefined, {
                            month: 'short',
                            day: 'numeric',
                            hour: '2-digit',
                            minute: '2-digit'
                          })}
                        </td>
                        <td className="py-2.5 px-3 font-mono text-[11px] font-semibold text-content-primary">
                          {p.payment_reference || p.reference || p.id}
                        </td>
                        <td className="py-2.5 px-3 text-content-primary font-medium">
                          {p.customer_email || 'Anonymous'}
                        </td>
                        <td className="py-2.5 px-3 text-content-secondary">
                          {p.plan_name || p.plan_id}
                        </td>
                        <td className="py-2.5 px-3 font-mono uppercase text-[11px] text-content-secondary">
                          {p.provider}
                        </td>
                        <td className="py-2.5 px-3 font-mono font-bold text-content-primary">
                          ${Number(p.amount_usd || 0).toFixed(2)}
                          {p.amount_kes && (
                            <span className="text-[10px] text-content-muted block font-normal">
                              KES {Number(p.amount_kes).toLocaleString()}
                            </span>
                          )}
                        </td>
                        <td className="py-2.5 px-3">
                          <span
                            className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                              isSuccess
                                ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                                : isPending
                                ? 'bg-amber-500/10 text-amber-400 border border-amber-500/20'
                                : 'bg-red-500/10 text-red-400 border border-red-500/20'
                            }`}
                          >
                            <span>{p.status}</span>
                          </span>
                        </td>
                        <td className="py-2.5 px-3 text-right space-x-1 whitespace-nowrap">
                          {p.status === 'pending' && (
                            <button
                              onClick={() => handleVerifyReference(p.payment_reference)}
                              disabled={isVerifying}
                              className="px-2 py-1 rounded-md bg-amber-500/10 hover:bg-amber-500/20 text-amber-400 border border-amber-500/30 text-[10px] font-bold transition inline-flex items-center gap-1"
                              title="Reconcile with payment provider"
                            >
                              <RefreshCw className={`w-3 h-3 ${isVerifying ? 'animate-spin' : ''}`} />
                              <span>Verify</span>
                            </button>
                          )}
                          <button
                            onClick={() => setSelectedPayment(p)}
                            className="px-2 py-1 rounded-md bg-surface-secondary hover:bg-surface border border-border text-[10px] font-medium text-content-primary transition"
                          >
                            Details
                          </button>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* SUB-TAB 2: CUSTOMER SUBSCRIPTIONS */}
      {activeSubTab === 'subscriptions' && (
        <div className="rounded-xl border border-border bg-surface overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="bg-surface-secondary text-content-secondary uppercase text-[10px] tracking-wider border-b border-border">
                <tr>
                  <th className="py-2.5 px-3">Customer / Trader</th>
                  <th className="py-2.5 px-3">Plan Key</th>
                  <th className="py-2.5 px-3">Plan Name</th>
                  <th className="py-2.5 px-3">Expires / Renews</th>
                  <th className="py-2.5 px-3">Status</th>
                  <th className="py-2.5 px-3">Granted By / Notes</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {filteredSubscriptions.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-8 text-center text-content-muted">
                      No active or recorded subscriptions found.
                    </td>
                  </tr>
                ) : (
                  filteredSubscriptions.map((s) => {
                    const isActive = s.status === 'active' && (!s.current_period_end || new Date(s.current_period_end) > new Date());

                    return (
                      <tr key={s.id} className="hover:bg-surface-secondary/40 transition">
                        <td className="py-2.5 px-3 font-medium text-content-primary">
                          {s.customer_email || s.user_id}
                        </td>
                        <td className="py-2.5 px-3 font-mono text-[11px] text-brand-400">
                          {s.plan_key || s.plan_id}
                        </td>
                        <td className="py-2.5 px-3 text-content-secondary">
                          {s.plan_name || 'BM Forex Plan'}
                        </td>
                        <td className="py-2.5 px-3 font-mono text-[11px] text-content-muted">
                          {s.current_period_end
                            ? new Date(s.current_period_end).toLocaleDateString(undefined, {
                                year: 'numeric',
                                month: 'short',
                                day: 'numeric'
                              })
                            : 'Lifetime / Open'}
                        </td>
                        <td className="py-2.5 px-3">
                          <span
                            className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                              isActive
                                ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                                : 'bg-amber-500/10 text-amber-400 border border-amber-500/20'
                            }`}
                          >
                            {isActive ? 'ACTIVE' : (s.status ? s.status.toUpperCase() : 'EXPIRED')}
                          </span>
                        </td>
                        <td className="py-2.5 px-3 text-content-muted text-[11px]">
                          {s.granted_by ? `Granted by ${s.granted_by}` : (s.notes || 'Automated checkout')}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Grant Subscription Modal */}
      {showGrantModal && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-md rounded-2xl border border-border bg-surface p-6 shadow-2xl relative space-y-4">
            <div className="flex items-center justify-between border-b border-border pb-3">
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-5 h-5 text-emerald-400" />
                <span className="font-bold text-sm text-content-primary">Grant Trader Subscription</span>
              </div>
              <button
                onClick={() => setShowGrantModal(false)}
                className="text-content-muted hover:text-content-primary text-lg"
              >
                &times;
              </button>
            </div>

            <form onSubmit={handleGrantSubscription} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-content-secondary mb-1">
                  Customer Email Address
                </label>
                <input
                  type="email"
                  required
                  value={grantEmail}
                  onChange={(e) => setGrantEmail(e.target.value)}
                  placeholder="trader@example.com"
                  className="w-full px-3 py-2 rounded-xl bg-surface-secondary border border-border text-xs text-content-primary focus:outline-none focus:border-brand-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-content-secondary mb-1">
                  Plan / Entitlement Tier
                </label>
                <select
                  value={grantPlanKey}
                  onChange={(e) => setGrantPlanKey(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-surface-secondary border border-border text-xs text-content-primary focus:outline-none focus:border-brand-500"
                >
                  {ALL_PLANS.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} (${p.priceUsd} {p.billingCycle})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-content-secondary mb-1">
                  Duration (Days)
                </label>
                <input
                  type="number"
                  min="1"
                  max="3650"
                  value={grantDays}
                  onChange={(e) => setGrantDays(Number(e.target.value))}
                  className="w-full px-3 py-2 rounded-xl bg-surface-secondary border border-border text-xs text-content-primary focus:outline-none focus:border-brand-500"
                />
                <span className="text-[10px] text-content-muted mt-1 block">
                  30 = 1 month, 365 = 1 year, 3650 = Lifetime
                </span>
              </div>

              <div>
                <label className="block text-xs font-semibold text-content-secondary mb-1">
                  Administrative Reason / Reference Notes
                </label>
                <input
                  type="text"
                  value={grantNotes}
                  onChange={(e) => setGrantNotes(e.target.value)}
                  placeholder="Manual VIP upgrade, offline wire transfer, contest prize..."
                  className="w-full px-3 py-2 rounded-xl bg-surface-secondary border border-border text-xs text-content-primary focus:outline-none focus:border-brand-500"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-border">
                <button
                  type="button"
                  onClick={() => setShowGrantModal(false)}
                  className="px-4 py-2 rounded-xl bg-surface-secondary border border-border text-xs font-semibold text-content-secondary hover:text-content-primary"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isGranting}
                  className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition flex items-center gap-1.5 disabled:opacity-50"
                >
                  {isGranting ? (
                    <>
                      <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                      <span>Granting...</span>
                    </>
                  ) : (
                    <span>Confirm Grant</span>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Payment Details Modal */}
      {selectedPayment && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-lg rounded-2xl border border-border bg-surface p-6 shadow-2xl relative space-y-4">
            <div className="flex items-center justify-between border-b border-border pb-3">
              <div className="flex items-center gap-2">
                <Receipt className="w-5 h-5 text-brand-400" />
                <span className="font-bold text-sm text-content-primary">Payment Inspection</span>
              </div>
              <button
                onClick={() => setSelectedPayment(null)}
                className="text-content-muted hover:text-content-primary text-lg"
              >
                &times;
              </button>
            </div>

            <div className="space-y-3 font-mono text-xs">
              <div className="flex justify-between py-1.5 border-b border-border/40">
                <span className="text-content-muted">Payment ID:</span>
                <span className="text-content-primary">{selectedPayment.id}</span>
              </div>
              <div className="flex justify-between py-1.5 border-b border-border/40">
                <span className="text-content-muted">Reference:</span>
                <span className="text-brand-400 font-bold">{selectedPayment.payment_reference || selectedPayment.reference}</span>
              </div>
              <div className="flex justify-between py-1.5 border-b border-border/40">
                <span className="text-content-muted">Customer Email:</span>
                <span className="text-content-primary">{selectedPayment.customer_email}</span>
              </div>
              <div className="flex justify-between py-1.5 border-b border-border/40">
                <span className="text-content-muted">Plan Key:</span>
                <span className="text-content-primary">{selectedPayment.plan_key || selectedPayment.plan_id}</span>
              </div>
              <div className="flex justify-between py-1.5 border-b border-border/40">
                <span className="text-content-muted">Provider:</span>
                <span className="capitalize text-content-primary">{selectedPayment.provider}</span>
              </div>
              <div className="flex justify-between py-1.5 border-b border-border/40">
                <span className="text-content-muted">Amount:</span>
                <span className="font-bold text-profit">
                  ${Number(selectedPayment.amount_usd || 0).toFixed(2)} USD
                  {selectedPayment.amount_kes && ` (~KES ${Number(selectedPayment.amount_kes).toLocaleString()})`}
                </span>
              </div>
              <div className="flex justify-between py-1.5 border-b border-border/40">
                <span className="text-content-muted">Status:</span>
                <span className="font-bold text-emerald-400 uppercase">{selectedPayment.status}</span>
              </div>
              {selectedPayment.metadata && (
                <div className="pt-2">
                  <span className="text-content-muted block mb-1">Metadata Dump:</span>
                  <pre className="p-3 rounded-lg bg-surface-secondary text-[11px] overflow-x-auto text-content-secondary max-h-40">
                    {typeof selectedPayment.metadata === 'string'
                      ? selectedPayment.metadata
                      : JSON.stringify(selectedPayment.metadata, null, 2)}
                  </pre>
                </div>
              )}
            </div>

            <div className="flex justify-between items-center pt-2 border-t border-border">
              {selectedPayment.status === 'pending' && (
                <button
                  onClick={() => handleVerifyReference(selectedPayment.payment_reference)}
                  disabled={isVerifying}
                  className="px-3 py-1.5 rounded-xl bg-amber-500/10 hover:bg-amber-500/20 text-amber-400 border border-amber-500/30 text-xs font-bold transition flex items-center gap-1.5"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${isVerifying ? 'animate-spin' : ''}`} />
                  <span>Verify Status</span>
                </button>
              )}
              <div className="ml-auto">
                <button
                  onClick={() => setSelectedPayment(null)}
                  className="px-4 py-2 rounded-xl bg-surface-secondary hover:bg-surface border border-border text-xs font-semibold text-content-primary"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
