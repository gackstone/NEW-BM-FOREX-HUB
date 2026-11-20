import React, { useState, useEffect } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { api } from '../services/api';
import {
  Check,
  Zap,
  TrendingUp,
  Shield,
  Layers,
  Award,
  Video,
  LineChart,
  HelpCircle,
  ArrowRight,
  ShieldCheck,
  CheckCircle2,
  XCircle,
  CreditCard,
  RefreshCw
} from 'lucide-react';
import { UnifiedCheckoutModal } from '../components/payments/UnifiedCheckoutModal';
import { PublicNavbar } from '../components/public/PublicNavbar';
import { PublicFooter } from '../components/public/PublicFooter';

export const PricingPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const [plans, setPlans] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [currencyMode, setCurrencyMode] = useState<'USD' | 'KES'>('USD');
  const [activeCategory, setActiveCategory] = useState<string>('all');
  const [selectedPlanForCheckout, setSelectedPlanForCheckout] = useState<any | null>(null);

  const statusParam = searchParams.get('status');

  const loadPlans = async () => {
    try {
      setIsLoading(true);
      const res = await (api as any).request('/billing/plans');
      setPlans(res.plans || []);
    } catch (err) {
      console.warn('Failed to fetch public plans:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadPlans();
  }, []);

  const filteredPlans = plans.filter(p => {
    if (activeCategory === 'all') return true;
    return p.category === activeCategory;
  });

  return (
    <div className="min-h-screen bg-canvas text-content-primary flex flex-col justify-between">
      <div>
        <PublicNavbar />

        {/* Status Notification Banner */}
        {statusParam === 'success' && (
          <div className="max-w-4xl mx-auto px-4 mt-6">
            <div className="p-4 rounded-xl bg-profit-tint border border-profit-border text-profit flex items-center justify-between shadow-sm">
              <div className="flex items-center gap-2 text-xs font-bold">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>Payment successfully verified! Your subscription and entitlements are now active.</span>
              </div>
              <Link
                to="/dashboard"
                className="px-3 py-1.5 rounded-lg bg-profit text-white text-xs font-bold hover:bg-emerald-600 transition-colors shrink-0"
              >
                Go to Dashboard
              </Link>
            </div>
          </div>
        )}

        {statusParam === 'cancelled' && (
          <div className="max-w-4xl mx-auto px-4 mt-6">
            <div className="p-4 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-400 flex items-center gap-2 text-xs font-semibold">
              <XCircle className="w-4 h-4 shrink-0" />
              <span>Checkout was cancelled. Select a plan below whenever you are ready to complete your subscription.</span>
            </div>
          </div>
        )}

        {/* Hero Header */}
        <section className="py-14 text-center px-4 max-w-4xl mx-auto space-y-4">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-primary/10 text-primary text-xs font-extrabold border border-primary/20">
            <CreditCard className="w-3.5 h-3.5" />
            <span>Official Commercial Catalog · BM Forex Hub</span>
          </div>

          <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight text-content-primary">
            Institutional Execution, Signals &amp; Mentorship
          </h1>

          <p className="text-sm sm:text-base text-content-secondary max-w-2xl mx-auto leading-relaxed">
            Transparent pricing for quantitative bot licenses, automated SMC copy trading, Pine Script suites, and direct mentorship.
          </p>

          {/* Currency Toggle */}
          <div className="pt-4 flex items-center justify-center gap-3">
            <span className="text-xs font-bold text-content-muted uppercase tracking-wider">Display Currency:</span>
            <div className="inline-flex rounded-xl bg-surface-secondary border border-border p-1">
              <button
                type="button"
                onClick={() => setCurrencyMode('USD')}
                className={`px-3 py-1 rounded-lg text-xs font-bold transition-colors select-none shadow-none cursor-pointer ${
                  currencyMode === 'USD'
                    ? 'bg-primary text-white'
                    : 'text-content-secondary hover:text-content-primary'
                }`}
              >
                USD ($)
              </button>
              <button
                type="button"
                onClick={() => setCurrencyMode('KES')}
                className={`px-3 py-1 rounded-lg text-xs font-bold transition-colors select-none shadow-none cursor-pointer ${
                  currencyMode === 'KES'
                    ? 'bg-primary text-white'
                    : 'text-content-secondary hover:text-content-primary'
                }`}
              >
                KES (Shillings)
              </button>
            </div>
          </div>
        </section>

        {/* Category Filter Tabs */}
        <div className="max-w-7xl mx-auto px-4 mb-8">
          <div className="flex items-center justify-center gap-2 overflow-x-auto scrollbar-none pb-2">
            {[
              { id: 'all', label: 'All Products' },
              { id: 'bot', label: 'Bot Licenses', icon: Zap },
              { id: 'copytrading', label: 'Copy Trading', icon: Layers },
              { id: 'signals', label: 'Trading Signals', icon: TrendingUp },
              { id: 'indicators', label: 'TradingView Indicators', icon: LineChart },
              { id: 'classes', label: 'Mentorship Classes', icon: Video },
              { id: 'elites', label: 'BM Elites Capital', icon: Award }
            ].map(tab => (
              <button
                key={tab.id}
                onClick={() => setActiveCategory(tab.id)}
                className={`px-3.5 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition-colors border select-none cursor-pointer shadow-none ${
                  activeCategory === tab.id
                    ? 'bg-primary text-white border-primary'
                    : 'bg-surface-secondary text-content-secondary hover:text-content-primary hover:bg-surface border-border'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {/* Plans Grid */}
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-20">
          {isLoading ? (
            <div className="py-20 text-center text-xs font-mono text-content-muted">
              <RefreshCw className="w-5 h-5 animate-spin mx-auto mb-2 text-primary" />
              <span>Loading commercial products and live exchange rates...</span>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 items-stretch">
              {filteredPlans.map(plan => {
                const isPopular = plan.code === 'copytrading' || plan.code === 'pro' || plan.code === 'indicator_quantum_edge';
                const formattedPrice =
                  currencyMode === 'USD'
                    ? `$${plan.priceUsd.toLocaleString()}`
                    : `${(plan.priceKes || Math.round(plan.priceUsd * 129)).toLocaleString()} KES`;

                return (
                  <div
                    key={plan.code}
                    className={`rounded-2xl bg-surface border transition-all duration-200 p-6 sm:p-7 flex flex-col justify-between relative hover:-translate-y-1 ${
                      isPopular
                        ? 'border-primary shadow-sm hover:shadow-md'
                        : 'border-border hover:border-primary/50'
                    }`}
                  >
                    {isPopular && (
                      <div className="absolute -top-3 left-1/2 -translate-x-1/2">
                        <span className="px-3 py-0.5 rounded-md bg-primary text-white text-[10px] font-bold uppercase tracking-wider shadow-none border border-primary">
                          Popular Choice
                        </span>
                      </div>
                    )}

                    <div className="space-y-4">
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-primary">
                          {plan.category.toUpperCase()}
                        </span>
                        <span className="text-[10px] font-bold text-content-muted uppercase">
                          {plan.billingType === 'one_time' ? 'Lifetime Access' : 'Monthly Recurring'}
                        </span>
                      </div>

                      <div>
                        <h3 className="text-xl font-extrabold text-content-primary tracking-tight">
                          {plan.name}
                        </h3>
                        <p className="text-xs text-content-secondary mt-1.5 leading-relaxed min-h-[36px]">
                          {plan.description}
                        </p>
                      </div>

                      <div className="pt-3 border-t border-border">
                        <div className="text-3xl sm:text-4xl font-extrabold text-content-primary font-mono tracking-tight">
                          {formattedPrice}
                        </div>
                        <div className="text-[11px] font-bold text-content-muted mt-1">
                          {plan.billingType === 'one_time'
                            ? 'one-time payment · no hidden renewals'
                            : 'billed monthly · cancel anytime'}
                        </div>
                      </div>

                      {/* Feature Bullet Points */}
                      <ul className="space-y-2 pt-2 text-xs text-content-secondary">
                        <li className="flex items-center gap-2">
                          <Check className="w-3.5 h-3.5 text-profit shrink-0" />
                          <span>Instant service entitlement &amp; account sync</span>
                        </li>
                        <li className="flex items-center gap-2">
                          <Check className="w-3.5 h-3.5 text-profit shrink-0" />
                          <span>Supports M-Pesa, Card &amp; Binance USDT</span>
                        </li>
                        <li className="flex items-center gap-2">
                          <Check className="w-3.5 h-3.5 text-profit shrink-0" />
                          <span>Direct technical support &amp; onboarding</span>
                        </li>
                      </ul>
                    </div>

                    <div className="pt-6">
                      <button
                        type="button"
                        onClick={() => setSelectedPlanForCheckout(plan)}
                        className={`w-full py-3 px-4 rounded-xl text-xs font-bold flex items-center justify-center gap-2 transition-colors select-none shadow-none cursor-pointer ${
                          isPopular
                            ? 'btn-primary'
                            : 'btn-secondary'
                        }`}
                      >
                        <span>Select {plan.name}</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* Security & Guarantee Trust Bar */}
        <section className="bg-surface-secondary/40 border-y border-border py-12 px-4">
          <div className="max-w-6xl mx-auto grid grid-cols-1 sm:grid-cols-3 gap-6 text-center">
            <div className="flex flex-col items-center space-y-2">
              <div className="w-10 h-10 rounded-xl bg-profit/15 text-profit flex items-center justify-center font-bold">
                <ShieldCheck className="w-5 h-5" />
              </div>
              <h4 className="text-sm font-bold text-content-primary">Bank-Grade 256-Bit Encryption</h4>
              <p className="text-xs text-content-secondary max-w-xs">
                All checkout sessions run through 3D Secure and HMAC SHA-256 verified gateways.
              </p>
            </div>

            <div className="flex flex-col items-center space-y-2">
              <div className="w-10 h-10 rounded-xl bg-primary/15 text-primary flex items-center justify-center font-bold">
                <Zap className="w-5 h-5" />
              </div>
              <h4 className="text-sm font-bold text-content-primary">Instant Automated Delivery</h4>
              <p className="text-xs text-content-secondary max-w-xs">
                Your MT5 bridge instance, Pine script, or copy trading account activates the second payment confirms.
              </p>
            </div>

            <div className="flex flex-col items-center space-y-2">
              <div className="w-10 h-10 rounded-xl bg-amber-500/15 text-amber-400 flex items-center justify-center font-bold">
                <CheckCircle2 className="w-5 h-5" />
              </div>
              <h4 className="text-sm font-bold text-content-primary">Multiple Payment Rails</h4>
              <p className="text-xs text-content-secondary max-w-xs">
                Pay seamlessly with M-Pesa Mobile Money, Visa/Mastercard, or Binance USDT (TRC20).
              </p>
            </div>
          </div>
        </section>
      </div>

      <PublicFooter />

      {/* Unified Checkout Modal */}
      <UnifiedCheckoutModal
        isOpen={Boolean(selectedPlanForCheckout)}
        onClose={() => setSelectedPlanForCheckout(null)}
        plan={selectedPlanForCheckout}
        onSuccess={() => {
          setSelectedPlanForCheckout(null);
          loadPlans();
        }}
      />
    </div>
  );
};

export default PricingPage;
