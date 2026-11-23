import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import type { EmailOtpType } from '@supabase/supabase-js';
import { supabase } from '../lib/supabase';
import {
  parseAuthCallbackParams,
  sanitizeNextPath,
  mapRecoveryError,
} from '../lib/passwordReset';
import { Loader2, AlertTriangle, ArrowLeft, RefreshCw } from 'lucide-react';
import { AuthLayout } from '../components/auth/AuthLayout';

const ALLOWED_OTP_TYPES: ReadonlySet<string> = new Set([
  'recovery',
  'signup',
  'invite',
  'magiclink',
  'email_change',
  'email',
]);

export const AuthConfirmPage: React.FC = () => {
  const navigate = useNavigate();
  const [status, setStatus] = useState<'verifying' | 'error'>('verifying');
  const [errorMessage, setErrorMessage] = useState<string>('');
  const [isRecoveryFlow, setIsRecoveryFlow] = useState<boolean>(true);

  useEffect(() => {
    let active = true;

    const confirm = async () => {
      const parsed = parseAuthCallbackParams(window.location.search, window.location.hash);
      const isRecovery = !parsed.type || parsed.type === 'recovery';
      if (active) setIsRecoveryFlow(isRecovery);

      const defaultNext = isRecovery ? '/reset-password?verified=1' : '/dashboard';
      const targetNext = sanitizeNextPath(parsed.next, defaultNext);

      if (parsed.kind === 'error') {
        if (active) {
          setErrorMessage(mapRecoveryError(parsed.errorCode || parsed.error, parsed.errorDescription));
          setStatus('error');
        }
        return;
      }

      try {
        if (parsed.kind === 'token_hash' && parsed.tokenHash) {
          const otpType = (
            parsed.type && ALLOWED_OTP_TYPES.has(parsed.type) ? parsed.type : 'recovery'
          ) as EmailOtpType;

          const { error } = await supabase.auth.verifyOtp({
            token_hash: parsed.tokenHash,
            type: otpType,
          });

          if (error) {
            if (active) {
              setErrorMessage(mapRecoveryError((error as any).code, error.message));
              setStatus('error');
            }
            return;
          }

          if (active) {
            const finalDest =
              otpType === 'recovery' && !targetNext.includes('verified=1')
                ? `${targetNext}${targetNext.includes('?') ? '&' : '?'}verified=1`
                : targetNext;
            navigate(finalDest, { replace: true });
          }
          return;
        }

        if (parsed.kind === 'pkce_code' && parsed.code) {
          const { error } = await supabase.auth.exchangeCodeForSession(parsed.code);
          if (error) {
            if (active) {
              setErrorMessage(mapRecoveryError((error as any).code, error.message));
              setStatus('error');
            }
            return;
          }
          if (active) {
            const finalDest =
              isRecovery && !targetNext.includes('verified=1')
                ? `${targetNext}${targetNext.includes('?') ? '&' : '?'}verified=1`
                : targetNext;
            navigate(finalDest, { replace: true });
          }
          return;
        }

        if (parsed.kind === 'hash_tokens' && parsed.accessToken && parsed.refreshToken) {
          const { error } = await supabase.auth.setSession({
            access_token: parsed.accessToken,
            refresh_token: parsed.refreshToken,
          });
          if (error) {
            if (active) {
              setErrorMessage(mapRecoveryError((error as any).code, error.message));
              setStatus('error');
            }
            return;
          }
          if (active) {
            navigate(targetNext, { replace: true });
          }
          return;
        }

        if (active) {
          setErrorMessage(
            'This verification link is missing required security parameters or has expired. Please request a new link.'
          );
          setStatus('error');
        }
      } catch (err: any) {
        if (active) {
          setErrorMessage(mapRecoveryError(err?.code, err?.message));
          setStatus('error');
        }
      }
    };

    confirm();

    return () => {
      active = false;
    };
  }, [navigate]);

  return (
    <AuthLayout
      title={status === 'verifying' ? 'VERIFYING LINK' : 'LINK EXPIRED'}
      subtitle={
        status === 'verifying'
          ? 'Validating your secure BM Forex Hub authentication link...'
          : 'We could not verify this authentication link'
      }
      metaTitle="Verify Link — BM Forex Hub Trading OS"
      metaDescription="Verify your BM Forex Hub authentication or password recovery link."
      canonicalPath="/auth/confirm"
    >
      {status === 'verifying' ? (
        <div className="py-8 flex flex-col items-center justify-center text-center space-y-4">
          <Loader2 className="w-8 h-8 text-primary animate-spin" />
          <p className="text-xs text-content-secondary font-medium">
            Confirming your secure token. You will be redirected automatically...
          </p>
        </div>
      ) : (
        <div className="space-y-5 animate-in fade-in duration-300">
          <div
            role="alert"
            className="p-4 rounded-xl bg-danger/10 border border-danger/30 text-xs text-content-primary space-y-2"
          >
            <div className="flex items-center space-x-2 font-bold text-danger">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>Link Invalid or Expired</span>
            </div>
            <p className="text-[12px] leading-relaxed text-content-secondary">
              {errorMessage}
            </p>
          </div>

          <div className="space-y-3 pt-1">
            {isRecoveryFlow && (
              <Link
                to="/forgot-password"
                className="btn-primary w-full h-11 rounded-xl text-white text-xs font-bold shadow-none flex items-center justify-center gap-2 cursor-pointer"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>Request a New Reset Link</span>
              </Link>
            )}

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
    </AuthLayout>
  );
};

export default AuthConfirmPage;
