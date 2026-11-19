import React, { useState } from 'react';
import { api } from '../../services/api';
import { X, ShieldCheck, CheckCircle2, AlertCircle, Smartphone, CreditCard, Wallet, ArrowRight, ExternalLink, RefreshCw } from 'lucide-react';
import { BinanceUsdtCheckoutModal } from './BinanceUsdtCheckoutModal';

export interface UnifiedCheckoutModalProps {
  isOpen: boolean;
  onClose: () => void;
  plan: {
    code: string;
    name: string;
    priceUsd: number;
    priceKes?: number;
    description?: string;
    billingType?: string;
  } | null;
  onSuccess?: () => void;
}

export const UnifiedCheckoutModal: React.FC<UnifiedCheckoutModalProps> = ({
  isOpen,
  onClose,
  plan,
  onSuccess
}) => {
  const [paymentMethod, setPaymentMethod] = useState<'mpesa' | 'card' | 'crypto'>('mpesa');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [tradingviewUsername, setTradingviewUsername] = useState('');
  const [isInitiating, setIsInitiating] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [showCryptoModal, setShowCryptoModal] = useState(false);

  if (!isOpen || !plan) return null;

  const priceKes = plan.priceKes || Math.round(plan.priceUsd * 129);

  const handleCheckout = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (paymentMethod === 'crypto') {
      setShowCryptoModal(true);
      return;
    }

    try {
      setIsInitiating(true);
      const res = await (api as any).request('/billing/checkout', {
        method: 'POST',
        body: JSON.stringify({
          planCode: plan.code,
          paymentMethod,
          phone: phoneNumber || undefined,
          tradingviewUsername: tradingviewUsername || undefined,
          returnUrl: `${window.location.origin}/pricing?status=success&plan=${plan.code}`
        })
      });

      if (res.checkoutUrl) {
        // Redirect to Kora Pay hosted checkout page
        window.location.href = res.checkoutUrl;
      } else {
        throw new Error(res.message || 'No checkout redirect URL received.');
      }
    } catch (err: any) {
      setErrorMsg(err.message || 'Unable to initiate checkout. Please try another method.');
    } finally {
      setIsInitiating(false);
    }
  };

  return (
    <>
      <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
        <div className="bg-surface border border-border rounded-2xl max-w-lg w-full p-6 shadow-2xl space-y-5 animate-in fade-in zoom-in-95 my-8">
          {/* Header */}
          <div className="flex items-center justify-between border-b border-border pb-4">
            <div>
              <span className="text-[10px] font-mono uppercase tracking-wider text-primary font-bold">
                Secure Checkout · BM Forex Hub
              </span>
              <h2 className="text-lg font-extrabold text-content-primary tracking-tight mt-0.5">
                {plan.name}
              </h2>
            </div>
            <button
              onClick={onClose}
              className="p-1.5 rounded-lg text-content-muted hover:text-content-primary hover:bg-surface-secondary transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Pricing Summary */}
          <div className="p-4 rounded-xl bg-surface-secondary/70 border border-border flex items-center justify-between">
            <div>
              <span className="text-xs text-content-muted block">Total Investment / Due</span>
              <span className="text-xl font-extrabold text-content-primary font-mono tracking-tight">
                ${plan.priceUsd.toLocaleString()} USD
              </span>
            </div>
            <div className="text-right">
              <span className="text-xs text-content-muted block">Local Currency (KES)</span>
              <span className="text-base font-bold text-primary font-mono">
                ~ {priceKes.toLocaleString()} KES
              </span>
            </div>
          </div>

          {errorMsg && (
            <div className="p-3 rounded-xl bg-red-500/10 border border-red-500/30 text-xs text-red-400 flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          {/* Payment Method Selector */}
          <form onSubmit={handleCheckout} className="space-y-4">
            <div className="space-y-2">
              <label className="text-xs font-bold text-content-primary block uppercase tracking-wider">
                Select Payment Method
              </label>

              {/* 1. Mobile Money */}
              <label
                className={`flex items-center justify-between p-3.5 rounded-xl border cursor-pointer transition-all ${
                  paymentMethod === 'mpesa'
                    ? 'border-primary bg-primary/10 shadow-xs'
                    : 'border-border bg-surface-secondary/40 hover:bg-surface-secondary'
                }`}
              >
                <div className="flex items-center gap-3">
                  <div className="p-2 rounded-lg bg-emerald-500/15 text-emerald-400">
                    <Smartphone className="w-4 h-4" />
                  </div>
                  <div>
                    <div className="text-xs font-bold text-content-primary">Mobile Money (M-Pesa / Airtel)</div>
                    <div className="text-[11px] text-content-muted">Instant prompt on your mobile device</div>
                  </div>
                </div>
                <input
                  type="radio"
                  name="paymentMethod"
                  value="mpesa"
                  checked={paymentMethod === 'mpesa'}
                  onChange={() => setPaymentMethod('mpesa')}
                  className="accent-primary"
                />
              </label>

              {/* 2. Credit / Debit Card */}
              <label
                className={`flex items-center justify-between p-3.5 rounded-xl border cursor-pointer transition-all ${
                  paymentMethod === 'card'
                    ? 'border-primary bg-primary/10 shadow-xs'
                    : 'border-border bg-surface-secondary/40 hover:bg-surface-secondary'
                }`}
              >
                <div className="flex items-center gap-3">
                  <div className="p-2 rounded-lg bg-blue-500/15 text-blue-400">
                    <CreditCard className="w-4 h-4" />
                  </div>
                  <div>
                    <div className="text-xs font-bold text-content-primary">Credit or Debit Card</div>
                    <div className="text-[11px] text-content-muted">Visa, Mastercard, Verve via 3D Secure</div>
                  </div>
                </div>
                <input
                  type="radio"
                  name="paymentMethod"
                  value="card"
                  checked={paymentMethod === 'card'}
                  onChange={() => setPaymentMethod('card')}
                  className="accent-primary"
                />
              </label>

              {/* 3. Binance USDT (TRC20) */}
              <label
                className={`flex items-center justify-between p-3.5 rounded-xl border cursor-pointer transition-all ${
                  paymentMethod === 'crypto'
                    ? 'border-primary bg-primary/10 shadow-xs'
                    : 'border-border bg-surface-secondary/40 hover:bg-surface-secondary'
                }`}
              >
                <div className="flex items-center gap-3">
                  <div className="p-2 rounded-lg bg-amber-500/15 text-amber-400">
                    <Wallet className="w-4 h-4" />
                  </div>
                  <div>
                    <div className="text-xs font-bold text-content-primary">Binance USDT (TRC20)</div>
                    <div className="text-[11px] text-content-muted">Direct blockchain transfer with instant TXID verify</div>
                  </div>
                </div>
                <input
                  type="radio"
                  name="paymentMethod"
                  value="crypto"
                  checked={paymentMethod === 'crypto'}
                  onChange={() => setPaymentMethod('crypto')}
                  className="accent-primary"
                />
              </label>
            </div>

            {/* Optional Phone field for M-Pesa */}
            {paymentMethod === 'mpesa' && (
              <div className="space-y-1">
                <label className="text-[11px] font-semibold text-content-secondary">
                  Phone Number (Optional - can also enter on gateway)
                </label>
                <input
                  type="tel"
                  placeholder="e.g. +254712345678"
                  value={phoneNumber}
                  onChange={e => setPhoneNumber(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-surface-secondary border border-border text-xs text-content-primary placeholder-content-muted focus:outline-none focus:border-primary"
                />
              </div>
            )}

            {/* TradingView Username if indicator plan */}
            {plan.code.includes('indicator') && (
              <div className="space-y-1">
                <label className="text-[11px] font-semibold text-content-secondary">
                  TradingView Username (for invite-only indicator access)
                </label>
                <input
                  type="text"
                  placeholder="e.g. tradingview_pro"
                  value={tradingviewUsername}
                  onChange={e => setTradingviewUsername(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-surface-secondary border border-border text-xs text-content-primary placeholder-content-muted focus:outline-none focus:border-primary"
                />
              </div>
            )}

            {/* Submit Action */}
            <div className="pt-2">
              <button
                type="submit"
                disabled={isInitiating}
                className="w-full py-3.5 px-4 rounded-xl bg-primary hover:bg-primary-hover disabled:opacity-50 text-white text-xs font-bold flex items-center justify-center gap-2 shadow-sm transition-all"
              >
                {isInitiating ? (
                  <>
                    <RefreshCw className="w-4 h-4 animate-spin" />
                    <span>Connecting Payment Gateway...</span>
                  </>
                ) : (
                  <>
                    <span>Proceed to Secure Payment</span>
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>
            </div>

            <div className="flex items-center justify-center gap-2 text-[10px] text-content-muted">
              <ShieldCheck className="w-3.5 h-3.5 text-profit" />
              <span>256-bit encrypted checkout. Zero card numbers stored locally.</span>
            </div>
          </form>
        </div>
      </div>

      {/* Binance USDT Modal Integration */}
      <BinanceUsdtCheckoutModal
        isOpen={showCryptoModal}
        onClose={() => setShowCryptoModal(false)}
        planCode={plan.code}
        planName={plan.name}
        priceUsd={plan.priceUsd}
        interval={plan.billingType === 'one_time' ? undefined : 'month'}
        onSuccess={() => {
          setShowCryptoModal(false);
          onClose();
          if (onSuccess) onSuccess();
        }}
      />
    </>
  );
};

export default UnifiedCheckoutModal;
