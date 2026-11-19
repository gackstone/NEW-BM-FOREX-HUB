import React, { useState, useRef, useEffect } from 'react';
import { Loader2, ArrowLeft, RefreshCw, MailCheck, AlertCircle } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

export interface EmailOtpVerificationProps {
  email: string;
  userId?: string;
  onSuccess?: () => void | Promise<void>;
  onBack?: () => void;
  onVerify?: (code: string) => Promise<void>;
  onResend?: () => Promise<void>;
  onBackToRegistration?: () => void;
  isLoading?: boolean;
  externalError?: string | null;
  resendCooldownSeconds?: number;
}

export const EmailOtpVerification: React.FC<EmailOtpVerificationProps> = ({
  email,
  userId,
  onSuccess,
  onBack,
  onVerify,
  onResend,
  onBackToRegistration,
  isLoading = false,
  externalError = null,
  resendCooldownSeconds = 60
}) => {
  const auth = useAuth();
  const [digits, setDigits] = useState<string[]>(['', '', '', '', '', '']);
  const [resendCooldown, setResendCooldown] = useState<number>(resendCooldownSeconds);
  const [isResending, setIsResending] = useState<boolean>(false);
  const [resendMessage, setResendMessage] = useState<string | null>(null);
  const [internalError, setInternalError] = useState<string | null>(null);

  const inputRefs = useRef<Array<HTMLInputElement | null>>([]);

  // Auto-focus first input on mount
  useEffect(() => {
    inputRefs.current[0]?.focus();
  }, []);

  // Real countdown timer
  useEffect(() => {
    if (resendCooldown <= 0) return;
    const interval = setInterval(() => {
      setResendCooldown(prev => {
        if (prev <= 1) {
          clearInterval(interval);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(interval);
  }, [resendCooldown]);

  const handleInputChange = (index: number, value: string) => {
    // Only accept numeric digits
    const cleaned = value.replace(/\D/g, '');
    if (!cleaned) {
      const nextDigits = [...digits];
      nextDigits[index] = '';
      setDigits(nextDigits);
      return;
    }

    const digit = cleaned[cleaned.length - 1]; // Take the latest typed digit
    const nextDigits = [...digits];
    nextDigits[index] = digit;
    setDigits(nextDigits);
    setInternalError(null);

    // Auto-advance to next input
    if (index < 5) {
      inputRefs.current[index + 1]?.focus();
    }
  };

  const handleKeyDown = (index: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Backspace' && !digits[index] && index > 0) {
      // If current field is empty and backspace is pressed, delete previous and move back
      inputRefs.current[index - 1]?.focus();
      const nextDigits = [...digits];
      nextDigits[index - 1] = '';
      setDigits(nextDigits);
    }
  };

  const handlePaste = (e: React.ClipboardEvent<HTMLInputElement>) => {
    e.preventDefault();
    const pasteData = e.clipboardData.getData('text').replace(/\D/g, '');
    if (!pasteData) return;

    const nextDigits = [...digits];
    for (let i = 0; i < Math.min(pasteData.length, 6); i++) {
      nextDigits[i] = pasteData[i];
    }
    setDigits(nextDigits);
    setInternalError(null);

    // Focus last filled or next empty
    const targetIndex = Math.min(pasteData.length, 5);
    inputRefs.current[targetIndex]?.focus();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const fullCode = digits.join('');
    if (fullCode.length !== 6) {
      setInternalError('Please enter all 6 digits of your verification code.');
      return;
    }

    setInternalError(null);
    setResendMessage(null);
    try {
      if (onVerify) {
        await onVerify(fullCode);
      } else if (auth?.verifyOtp) {
        await auth.verifyOtp(email, fullCode);
      }
      if (onSuccess) {
        await onSuccess();
      }
    } catch (err: any) {
      setInternalError(err.message || 'Verification failed. Please check the code and try again.');
    }
  };

  const handleResendClick = async () => {
    if (resendCooldown > 0 || isResending) return;
    setIsResending(true);
    setInternalError(null);
    setResendMessage(null);

    try {
      if (onResend) {
        await onResend();
      } else if (auth?.resendOtp) {
        await auth.resendOtp(email);
      }
      setResendMessage('A fresh 6-digit verification code has been sent to your email.');
      setResendCooldown(60);
      // Clear inputs and refocus first
      setDigits(['', '', '', '', '', '']);
      inputRefs.current[0]?.focus();
    } catch (err: any) {
      setInternalError(err.message || 'Failed to resend verification code. Please wait a moment.');
    } finally {
      setIsResending(false);
    }
  };

  const displayedError = internalError || externalError;
  const isComplete = digits.every(d => d !== '');

  return (
    <div className="w-full space-y-5 animate-in fade-in duration-200">
      {/* Informational Header */}
      <div className="text-center space-y-2">
        <div className="inline-flex items-center justify-center w-12 h-12 rounded-2xl bg-primary/10 text-primary border border-primary/20 mb-1">
          <MailCheck className="w-6 h-6 stroke-[2]" />
        </div>
        <h2 className="text-lg sm:text-xl font-heading font-extrabold text-content-primary tracking-tight">
          Verify your email
        </h2>
        <p className="text-xs text-content-secondary leading-relaxed">
          We sent a 6-digit verification code to <strong className="text-content-primary font-mono">{email}</strong>
        </p>
        <p className="text-[11px] text-content-muted leading-relaxed">
          Check your <strong className="text-primary font-semibold">spam/junk folder</strong> if you don't see it in your inbox.
        </p>
      </div>

      {/* Error Message */}
      {displayedError && (
        <div
          role="alert"
          className="p-3.5 rounded-xl bg-danger/10 border border-danger/30 text-xs text-danger font-medium flex items-center gap-2 animate-in fade-in"
        >
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{displayedError}</span>
        </div>
      )}

      {/* Success Message */}
      {resendMessage && (
        <div
          role="status"
          className="p-3 rounded-xl bg-profit/10 border border-profit/30 text-xs text-profit font-medium animate-in fade-in"
        >
          {resendMessage}
        </div>
      )}

      {/* OTP Input Form */}
      <form onSubmit={handleSubmit} className="space-y-5">
        <div className="flex items-center justify-center gap-2 sm:gap-3 py-1">
          {digits.map((digit, idx) => (
            <input
              key={idx}
              ref={el => { inputRefs.current[idx] = el; }}
              type="text"
              inputMode="numeric"
              pattern="[0-9]"
              maxLength={1}
              autoComplete={idx === 0 ? 'one-time-code' : 'off'}
              value={digit}
              onChange={e => handleInputChange(idx, e.target.value)}
              onKeyDown={e => handleKeyDown(idx, e)}
              onPaste={handlePaste}
              aria-label={`Digit ${idx + 1} of 6`}
              className={`w-11 h-12 sm:w-12 sm:h-14 text-center text-lg sm:text-xl font-mono font-extrabold rounded-xl bg-surface-secondary border transition-all duration-150 focus:outline-none ${
                digit
                  ? 'border-primary text-primary bg-primary/5 shadow-2xs'
                  : 'border-border text-content-primary placeholder-content-muted hover:border-border-strong focus:ring-2 focus:ring-primary/25 focus:border-primary'
              }`}
            />
          ))}
        </div>

        {/* Resend Action with Real Countdown */}
        <div className="text-center text-xs text-content-muted">
          <span>Didn't receive the code? </span>
          <button
            type="button"
            onClick={handleResendClick}
            disabled={resendCooldown > 0 || isResending}
            className={`font-semibold inline-flex items-center gap-1 transition ${
              resendCooldown > 0 || isResending
                ? 'text-content-muted cursor-not-allowed opacity-60'
                : 'text-primary hover:text-primary-hover hover:underline'
            }`}
          >
            {isResending && <RefreshCw className="w-3 h-3 animate-spin shrink-0" />}
            <span>
              {resendCooldown > 0
                ? `Resend code (${resendCooldown}s)`
                : isResending
                ? 'Sending code...'
                : 'Resend code'}
            </span>
          </button>
        </div>

        {/* Submit Button */}
        <button
          type="submit"
          disabled={!isComplete || isLoading}
          className="w-full h-11 sm:h-12 bg-primary hover:bg-primary-hover disabled:opacity-50 text-white font-heading font-extrabold text-xs uppercase tracking-wider rounded-xl transition-all shadow-md active:scale-[0.99] flex items-center justify-center gap-2"
        >
          {isLoading ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin shrink-0" />
              <span>Verifying code...</span>
            </>
          ) : (
            <span>Verify &amp; Continue</span>
          )}
        </button>
      </form>

      {/* Back to registration */}
      <div className="pt-2 text-center border-t border-border-subtle">
        <button
          type="button"
          onClick={() => {
            if (onBack) onBack();
            else if (onBackToRegistration) onBackToRegistration();
          }}
          className="inline-flex items-center gap-1.5 text-xs text-content-secondary hover:text-content-primary transition font-medium"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back to registration</span>
        </button>
      </div>
    </div>
  );
};

export default EmailOtpVerification;
