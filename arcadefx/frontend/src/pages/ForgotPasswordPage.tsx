import React, { useState, useEffect } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { supabase } from '../lib/supabase';
import { getAuthRedirectUrl } from '../config/siteUrl';
import { Mail, CheckCircle2, ArrowLeft, Loader2, RefreshCw, KeyRound } from 'lucide-react';
import { AuthLayout } from '../components/auth/AuthLayout';

const RESEND_COOLDOWN_SECONDS = 60;

function mapResetRequestError(err: any): { message: string; isRateLimit: boolean } {
  const code = String(err?.code || '').toLowerCase();
  const status = Number(err?.status || 0);
  const raw = String(err?.message || '').toLowerCase();

  if (
    status === 429 ||
    code === 'over_email_send_rate_limit' ||
    code === 'over_request_rate_limit' ||
    raw.includes('rate limit') ||
    raw.includes('too many requests') ||
    raw.includes('for security purposes')
  ) {
    return {
      isRateLimit: true,
      message:
        'Too many password reset requests. Please wait at least 60 seconds before requesting another email.',
    };
  }

  if (code === 'captcha_failed' || raw.includes('captcha')) {
    return {
      isRateLimit: false,
      message: 'Security verification failed. Please refresh the page and try again.',
    };
  }

  return {
    isRateLimit: false,
    message:
      'We could not process your recovery request right now. Please check your connection and try again.',
  };
}

export const ForgotPasswordPage: React.FC = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [email, setEmail] = useState<string>(() => (searchParams.get('email') || '').trim());
  const [otpCode, setOtpCode] = useState<string>('');
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [isVerifyingCode, setIsVerifyingCode] = useState<boolean>(false);
  const [isSubmitted, setIsSubmitted] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [cooldown, setCooldown] = useState<number>(0);

  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = window.setInterval(() => {
      setCooldown(prev => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [cooldown]);

  const dispatchRecoveryEmail = async (targetEmail: string) => {
    const cleanEmail = targetEmail.trim().toLowerCase();
    if (!cleanEmail) return;

    setError(null);
    setIsLoading(true);
    try {
      const redirectUrl = getAuthRedirectUrl('/reset-password');
      const { error: resetError } = await supabase.auth.resetPasswordForEmail(cleanEmail, {
        redirectTo: redirectUrl,
      });

      if (resetError) {
        const mapped = mapResetRequestError(resetError);
        if (mapped.isRateLimit) {
          setCooldown(RESEND_COOLDOWN_SECONDS);
        }
        setError(mapped.message);
        return;
      }

      setIsSubmitted(true);
      setCooldown(RESEND_COOLDOWN_SECONDS);
    } catch (err: any) {
      const mapped = mapResetRequestError(err);
      if (mapped.isRateLimit) {
        setCooldown(RESEND_COOLDOWN_SECONDS);
      }
      setError(mapped.message);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || isLoading || cooldown > 0) return;
    await dispatchRecoveryEmail(email);
  };

  const handleResend = async () => {
    if (!email || isLoading || cooldown > 0) return;
    await dispatchRecoveryEmail(email);
  };

  const handleVerifyCode = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanEmail = email.trim().toLowerCase();
    const cleanCode = otpCode.replace(/\s+/g, '').trim();
    if (!cleanEmail || !/^\d{6}$/.test(cleanCode)) {
      setError('Please enter the valid 6-digit verification code sent to your email.');
      return;
    }

    setError(null);
    setIsVerifyingCode(true);
    try {
      const { data, error: verifyErr } = await supabase.auth.verifyOtp({
        email: cleanEmail,
        token: cleanCode,
        type: 'recovery',
      });

      if (verifyErr || !data?.session) {
        const msg = String(verifyErr?.message || '').toLowerCase();
        if (msg.includes('expired')) {
          setError('This verification code has expired. Please request a new recovery email.');
        } else {
          setError('Invalid verification code. Please check the 6-digit code and try again.');
        }
        return;
      }

      navigate('/reset-password?verified=1', { replace: true });
    } catch {
      setError('Could not verify the code right now. Please try again or request a new email.');
    } finally {
      setIsVerifyingCode(false);
    }
  };

  return (
    <AuthLayout
      title="RESET PASSWORD"
      subtitle="Enter your email to receive recovery instructions"
      metaTitle="Forgot Password — BM Forex Hub Trading OS"
      metaDescription="Reset your BM Forex Hub trading account password to regain access to your automated MT5 trade journals and performance metrics."
      canonicalPath="/forgot-password"
    >
      {/* Error Message */}
      {error && (
        <div
          role="alert"
          className="mb-4 p-3.5 rounded-xl bg-danger/10 border border-danger/30 text-xs text-danger font-medium animate-in fade-in duration-200"
        >
          {error}
        </div>
      )}

      {/* Neutral Confirmation Card + 6-Digit Recovery Code Verification */}
      {isSubmitted ? (
        <div className="space-y-5 animate-in fade-in duration-300">
          <div className="p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/25 text-xs text-content-primary space-y-2">
            <div className="flex items-center space-x-2 font-bold text-emerald-600 dark:text-emerald-400">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>Check Your Inbox</span>
            </div>
            <p className="text-[12px] leading-relaxed text-content-secondary">
              If an account exists for <strong className="text-content-primary">{email.trim()}</strong>, we have sent a 6-digit recovery code and reset link. Enter the code below or click the link in your email.
            </p>
          </div>

          {/* 6-Digit Recovery Code Form */}
          <form onSubmit={handleVerifyCode} className="space-y-3">
            <div className="space-y-1.5">
              <label className="text-[11px] font-semibold text-content-secondary uppercase tracking-wider block">
                6-Digit Verification Code
              </label>
              <div className="relative flex items-center">
                <KeyRound className="w-4 h-4 text-content-muted absolute left-3.5 pointer-events-none" />
                <input
                  type="text"
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  maxLength={6}
                  value={otpCode}
                  onChange={e => setOtpCode(e.target.value.replace(/[^0-9]/g, '').slice(0, 6))}
                  placeholder="000000"
                  className="w-full h-11 sm:h-12 bg-surface-secondary border border-border text-content-primary placeholder:text-content-muted rounded-xl pl-10 pr-4 text-sm font-mono tracking-[0.25em] font-bold focus:outline-none focus:ring-2 focus:ring-primary/25 focus:border-primary transition-all shadow-2xs"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={isVerifyingCode || otpCode.length !== 6}
              className="btn-primary w-full h-11 rounded-xl text-white text-xs font-extrabold uppercase tracking-wider shadow-none disabled:opacity-50 flex items-center justify-center gap-2 cursor-pointer"
            >
              {isVerifyingCode ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Verifying Code...</span>
                </>
              ) : (
                <span>Verify Recovery Code</span>
              )}
            </button>
          </form>

          <div className="space-y-2.5 pt-2 border-t border-border">
            <button
              type="button"
              onClick={handleResend}
              disabled={cooldown > 0 || isLoading}
              className="btn-secondary w-full h-11 rounded-xl text-xs font-semibold shadow-none disabled:opacity-50 flex items-center justify-center gap-2 cursor-pointer"
            >
              {isLoading ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  <span>Sending...</span>
                </>
              ) : cooldown > 0 ? (
                <span>Resend email in {cooldown}s</span>
              ) : (
                <>
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>Resend Recovery Email</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() => {
                setIsSubmitted(false);
                setError(null);
                setOtpCode('');
                setEmail('');
              }}
              className="w-full h-9 rounded-xl text-xs font-semibold text-content-muted hover:text-content-primary transition cursor-pointer"
            >
              Try a different email address
            </button>

            <Link
              to="/login"
              className="w-full h-10 rounded-xl text-xs font-bold text-primary hover:text-primary-hover flex items-center justify-center gap-1.5 transition"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Back to Log In</span>
            </Link>
          </div>
        </div>
      ) : (
        <>
          {/* Form */}
          <form onSubmit={handleSubmit} className="space-y-4">
            {/* E-mail Input */}
            <div className="space-y-1.5">
              <label className="text-[11px] font-semibold text-content-secondary uppercase tracking-wider block">
                Email Address
              </label>
              <div className="relative flex items-center">
                <Mail className="w-4 h-4 text-content-muted absolute left-3.5 pointer-events-none" />
                <input
                  type="email"
                  required
                  autoComplete="email"
                  value={email}
                  onChange={e => setEmail(e.target.value)}
                  placeholder="name@example.com"
                  className="w-full h-11 sm:h-12 bg-surface-secondary border border-border text-content-primary placeholder:text-content-muted rounded-xl pl-10 pr-4 text-xs font-medium focus:outline-none focus:ring-2 focus:ring-primary/25 focus:border-primary transition-all shadow-2xs"
                />
              </div>
            </div>

            {/* Primary Submit Button */}
            <div className="pt-2">
              <button
                type="submit"
                disabled={isLoading || cooldown > 0}
                className="btn-primary w-full h-11 sm:h-12 rounded-xl text-white font-extrabold text-xs uppercase tracking-wider shadow-none disabled:opacity-50 transition-colors flex items-center justify-center gap-2 cursor-pointer"
              >
                {isLoading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Sending Instructions...</span>
                  </>
                ) : cooldown > 0 ? (
                  <span>Please wait {cooldown}s</span>
                ) : (
                  <span>Send Recovery Code</span>
                )}
              </button>
            </div>
          </form>

          {/* Switch back to Log In */}
          <div className="pt-6 text-xs text-content-secondary font-medium flex items-center justify-between border-t border-border mt-5">
            <Link
              to="/login"
              className="inline-flex items-center gap-1.5 text-primary hover:text-primary-hover hover:underline font-bold transition"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Back to Log In</span>
            </Link>

            <Link
              to="/register"
              className="text-content-muted hover:text-content-primary transition"
            >
              Need an account?
            </Link>
          </div>
        </>
      )}
    </AuthLayout>
  );
};

export default ForgotPasswordPage;
