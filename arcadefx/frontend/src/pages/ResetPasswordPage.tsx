import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { supabase } from '../lib/supabase';
import {
  parseAuthCallbackParams,
  mapRecoveryError,
  validateNewPassword,
} from '../lib/passwordReset';
import {
  Lock,
  Eye,
  EyeOff,
  CheckCircle2,
  ArrowRight,
  ArrowLeft,
  AlertTriangle,
  RefreshCw,
  Loader2,
} from 'lucide-react';
import { AuthLayout } from '../components/auth/AuthLayout';

type ResetPageState = 'verifying' | 'ready' | 'invalid' | 'success';

export const ResetPasswordPage: React.FC = () => {
  const navigate = useNavigate();
  const [pageState, setPageState] = useState<ResetPageState>('verifying');
  const [invalidReason, setInvalidReason] = useState<string>('');
  const [password, setPassword] = useState<string>('');
  const [confirmPassword, setConfirmPassword] = useState<string>('');
  const [showPassword, setShowPassword] = useState<boolean>(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState<boolean>(false);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    // Listen for Supabase PASSWORD_RECOVERY or SIGNED_IN event (e.g., implicit hash flow)
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      if (!active) return;
      if ((event === 'PASSWORD_RECOVERY' || event === 'SIGNED_IN') && session) {
        setPageState(prev => (prev === 'verifying' ? 'ready' : prev));
      }
    });

    const clearUrlSecrets = () => {
      try {
        if (window.location.search || window.location.hash) {
          window.history.replaceState({}, document.title, window.location.pathname);
        }
      } catch {
        // Ignore history errors in restricted environments
      }
    };

    const initializeRecoverySession = async () => {
      const parsed = parseAuthCallbackParams(window.location.search, window.location.hash);

      // 1. Explicit error returned by Supabase in query or hash
      if (parsed.kind === 'error') {
        clearUrlSecrets();
        if (active) {
          setInvalidReason(mapRecoveryError(parsed.errorCode || parsed.error, parsed.errorDescription));
          setPageState('invalid');
        }
        return;
      }

      // 2. Prefetch-safe token_hash flow (?token_hash=...&type=recovery)
      if (parsed.kind === 'token_hash' && parsed.tokenHash) {
        try {
          const { error: verifyErr } = await supabase.auth.verifyOtp({
            token_hash: parsed.tokenHash,
            type: 'recovery',
          });
          clearUrlSecrets();
          if (verifyErr) {
            if (active) {
              setInvalidReason(mapRecoveryError((verifyErr as any).code, verifyErr.message));
              setPageState('invalid');
            }
            return;
          }
          if (active) setPageState('ready');
          return;
        } catch (err: any) {
          clearUrlSecrets();
          if (active) {
            setInvalidReason(mapRecoveryError(err?.code, err?.message));
            setPageState('invalid');
          }
          return;
        }
      }

      // 3. PKCE ?code=... flow
      if (parsed.kind === 'pkce_code' && parsed.code) {
        try {
          const { error: exchangeErr } = await supabase.auth.exchangeCodeForSession(parsed.code);
          clearUrlSecrets();
          if (exchangeErr) {
            if (active) {
              setInvalidReason(mapRecoveryError((exchangeErr as any).code, exchangeErr.message));
              setPageState('invalid');
            }
            return;
          }
          if (active) setPageState('ready');
          return;
        } catch (err: any) {
          clearUrlSecrets();
          if (active) {
            setInvalidReason(mapRecoveryError(err?.code, err?.message));
            setPageState('invalid');
          }
          return;
        }
      }

      // 4. Legacy hash-fragment flow (#access_token=...&refresh_token=...&type=recovery)
      if (parsed.kind === 'hash_tokens' && parsed.accessToken) {
        try {
          if (parsed.refreshToken) {
            const { error: sessionErr } = await supabase.auth.setSession({
              access_token: parsed.accessToken,
              refresh_token: parsed.refreshToken,
            });
            clearUrlSecrets();
            if (sessionErr) {
              if (active) {
                setInvalidReason(mapRecoveryError((sessionErr as any).code, sessionErr.message));
                setPageState('invalid');
              }
              return;
            }
            if (active) setPageState('ready');
            return;
          }
        } catch (err: any) {
          clearUrlSecrets();
          if (active) {
            setInvalidReason(mapRecoveryError(err?.code, err?.message));
            setPageState('invalid');
          }
          return;
        }
      }

      // 5. Already-verified session (e.g., redirected from /auth/confirm?verified=1 or auto-detected by GoTrue)
      try {
        const {
          data: { session },
        } = await supabase.auth.getSession();
        clearUrlSecrets();
        if (session) {
          if (active) setPageState('ready');
          return;
        }
      } catch {
        // Fall through to invalid state
      }

      if (active) {
        setInvalidReason(
          'This password reset link is missing, has expired, or has already been used. Please request a new recovery link.'
        );
        setPageState('invalid');
      }
    };

    initializeRecoverySession();

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, []);

  // Auto-redirect to login shortly after password update succeeds
  useEffect(() => {
    if (pageState !== 'success') return;
    const timer = window.setTimeout(() => {
      navigate('/login?reset=success', { replace: true });
    }, 3000);
    return () => window.clearTimeout(timer);
  }, [pageState, navigate]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const validationErr = validateNewPassword(password, confirmPassword);
    if (validationErr) {
      setError(validationErr);
      return;
    }

    setError(null);
    setIsLoading(true);
    try {
      const { error: updateError } = await supabase.auth.updateUser({
        password,
      });

      if (updateError) {
        throw updateError;
      }

      // Revoke other active sessions for security, then clear the temporary recovery session
      // so the user signs in cleanly with their new password.
      try {
        await supabase.auth.signOut({ scope: 'others' });
      } catch {
        // Non-fatal if scope 'others' is unsupported on older auth sessions
      }
      try {
        await supabase.auth.signOut({ scope: 'local' });
      } catch {
        // Non-fatal
      }

      setPageState('success');
    } catch (err: any) {
      const friendly = mapRecoveryError(err?.code, err?.message);
      setError(friendly);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <AuthLayout
      title={pageState === 'invalid' ? 'RESET LINK EXPIRED' : 'SET NEW PASSWORD'}
      subtitle={
        pageState === 'verifying'
          ? 'Verifying your secure recovery session...'
          : pageState === 'invalid'
            ? 'Your recovery link can no longer be used'
            : 'Choose a secure password for your trading account'
      }
      metaTitle="Set New Password — BM Forex Hub Trading OS"
      metaDescription="Update your BM Forex Hub trading account password."
      canonicalPath="/reset-password"
    >
      {/* State 1: Verifying token */}
      {pageState === 'verifying' && (
        <div className="py-8 flex flex-col items-center justify-center text-center space-y-4">
          <Loader2 className="w-8 h-8 text-primary animate-spin" />
          <p className="text-xs text-content-secondary font-medium">
            Validating your password recovery link...
          </p>
        </div>
      )}

      {/* State 2: Invalid or Expired Link */}
      {pageState === 'invalid' && (
        <div className="space-y-5 animate-in fade-in duration-300">
          <div
            role="alert"
            className="p-4 rounded-xl bg-danger/10 border border-danger/30 text-xs text-content-primary space-y-2"
          >
            <div className="flex items-center space-x-2 font-bold text-danger">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>Recovery Link Invalid or Expired</span>
            </div>
            <p className="text-[12px] leading-relaxed text-content-secondary">
              {invalidReason}
            </p>
          </div>

          <div className="space-y-3 pt-1">
            <Link
              to="/forgot-password"
              className="btn-primary w-full h-11 rounded-xl text-white text-xs font-bold shadow-none flex items-center justify-center gap-2 cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Request a New Reset Link</span>
            </Link>

            <Link
              to="/login"
              className="btn-secondary w-full h-11 rounded-xl text-xs font-semibold shadow-none flex items-center justify-center gap-2 cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Back to Log In</span>
            </Link>
          </div>
        </div>
      )}

      {/* State 3: Success */}
      {pageState === 'success' && (
        <div className="space-y-5 animate-in fade-in duration-300">
          <div className="p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/25 text-xs text-content-primary space-y-2">
            <div className="flex items-center space-x-2 font-bold text-emerald-600 dark:text-emerald-400">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>Password Updated Successfully</span>
            </div>
            <p className="text-[12px] leading-relaxed text-content-secondary">
              Your account password has been updated and other sessions have been signed out. Redirecting you to Log In...
            </p>
          </div>

          <button
            type="button"
            onClick={() => navigate('/login?reset=success', { replace: true })}
            className="btn-primary w-full h-11 rounded-xl text-white text-xs font-bold shadow-none flex items-center justify-center gap-2 cursor-pointer"
          >
            <span>Proceed to Log In</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* State 4: Ready — Set New Password Form */}
      {pageState === 'ready' && (
        <>
          {error && (
            <div
              role="alert"
              className="mb-4 p-3.5 rounded-xl bg-danger/10 border border-danger/30 text-xs text-danger font-medium animate-in fade-in duration-200"
            >
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {/* New Password Input */}
            <div className="space-y-1.5">
              <label className="text-[11px] font-semibold text-content-secondary uppercase tracking-wider block">
                New Password
              </label>
              <div className="relative flex items-center">
                <Lock className="w-4 h-4 text-content-muted absolute left-3.5 pointer-events-none" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  minLength={8}
                  autoComplete="new-password"
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                  placeholder="min 8 characters"
                  className="w-full h-11 sm:h-12 bg-surface-secondary border border-border text-content-primary placeholder:text-content-muted rounded-xl pl-10 pr-11 text-xs font-medium focus:outline-none focus:ring-2 focus:ring-primary/25 focus:border-primary transition-all shadow-2xs"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3.5 p-1 text-content-muted hover:text-content-primary transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary rounded-lg"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {/* Confirm Password Input */}
            <div className="space-y-1.5">
              <label className="text-[11px] font-semibold text-content-secondary uppercase tracking-wider block">
                Confirm Password
              </label>
              <div className="relative flex items-center">
                <Lock className="w-4 h-4 text-content-muted absolute left-3.5 pointer-events-none" />
                <input
                  type={showConfirmPassword ? 'text' : 'password'}
                  required
                  minLength={8}
                  autoComplete="new-password"
                  value={confirmPassword}
                  onChange={e => setConfirmPassword(e.target.value)}
                  placeholder="re-enter new password"
                  className="w-full h-11 sm:h-12 bg-surface-secondary border border-border text-content-primary placeholder:text-content-muted rounded-xl pl-10 pr-11 text-xs font-medium focus:outline-none focus:ring-2 focus:ring-primary/25 focus:border-primary transition-all shadow-2xs"
                />
                <button
                  type="button"
                  onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                  className="absolute right-3.5 p-1 text-content-muted hover:text-content-primary transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary rounded-lg"
                  aria-label={showConfirmPassword ? 'Hide password' : 'Show password'}
                >
                  {showConfirmPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {/* Primary Submit Button */}
            <div className="pt-2">
              <button
                type="submit"
                disabled={isLoading}
                className="btn-primary w-full h-11 sm:h-12 rounded-xl text-white font-extrabold text-xs uppercase tracking-wider shadow-none disabled:opacity-50 transition-colors flex items-center justify-center gap-2 cursor-pointer"
              >
                {isLoading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Updating Password...</span>
                  </>
                ) : (
                  <span>Update Password</span>
                )}
              </button>
            </div>
          </form>
        </>
      )}
    </AuthLayout>
  );
};

export default ResetPasswordPage;
