import React, { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Lock, Mail, Eye, EyeOff, Loader2, User, Phone, CheckCircle2 } from 'lucide-react';
import { trackEvent } from '../services/analytics';
import { AuthLayout } from '../components/auth/AuthLayout';
import { CountrySelector } from '../components/auth/CountrySelector';
import { EmailOtpVerification } from '../components/auth/EmailOtpVerification';
import { Country, COUNTRIES, formatE164 } from '../data/countries';

export const RegisterPage: React.FC = () => {
  const { register, signInWithOAuth } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const initialEmail = searchParams.get('email') || '';
  const initialStep = searchParams.get('step') === 'verify' && initialEmail ? 'verify' : 'register';

  // Step state
  const [step, setStep] = useState<'register' | 'verify'>(initialStep);

  // Form Fields
  const [firstName, setFirstName] = useState<string>('');
  const [lastName, setLastName] = useState<string>('');
  const [email, setEmail] = useState<string>(initialEmail);
  const [selectedCountry, setSelectedCountry] = useState<Country>(() => {
    // Default to Kenya (+254) or first country
    return COUNTRIES.find(c => c.code === 'KE') || COUNTRIES[0];
  });
  const [phone, setPhone] = useState<string>('');
  const [password, setPassword] = useState<string>('');
  const [confirmPassword, setConfirmPassword] = useState<string>('');
  const [showPassword, setShowPassword] = useState<boolean>(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState<boolean>(false);
  const [agreedToTerms, setAgreedToTerms] = useState<boolean>(false);
  const [isAgeConfirmed, setIsAgeConfirmed] = useState<boolean>(false);

  // Status
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [registeredUserId, setRegisteredUserId] = useState<string | undefined>(undefined);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!firstName.trim()) {
      setError('Please enter your first name.');
      return;
    }

    if (!lastName.trim()) {
      setError('Please enter your last name.');
      return;
    }

    if (!email.trim() || !email.includes('@')) {
      setError('Please provide a valid email address.');
      return;
    }

    if (!phone.trim()) {
      setError('Please enter your phone number.');
      return;
    }

    if (password.length < 8) {
      setError('Password must be at least 8 characters long.');
      return;
    }

    if (password !== confirmPassword) {
      setError('Passwords do not match. Please re-enter.');
      return;
    }

    if (!isAgeConfirmed) {
      setError('You must confirm that you are at least 18 years of age.');
      return;
    }

    if (!agreedToTerms) {
      setError('You must accept the Terms & Conditions and Privacy Policy.');
      return;
    }

    setIsLoading(true);
    try {
      const normalizedPhone = formatE164(phone, selectedCountry.dialCode);

      const res = await register({
        email: email.trim().toLowerCase(),
        password,
        firstName: firstName.trim(),
        lastName: lastName.trim(),
        phone: normalizedPhone,
        countryCode: selectedCountry.code,
        timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC',
        currency: 'USD',
      });

      trackEvent('register');

      if (res?.user?.id) {
        setRegisteredUserId(res.user.id);
      }

      // Transition to OTP verification step
      setStep('verify');
    } catch (err: any) {
      setError(err.message || 'Registration failed. Please check your details and try again.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleOAuth = async (provider: 'google') => {
    try {
      if (signInWithOAuth) {
        await signInWithOAuth(provider);
      } else {
        alert(`Social sign-up with Google is being initiated.`);
      }
    } catch (err: any) {
      setError(err.message || 'Failed to initialize Google authentication.');
    }
  };

  return (
    <AuthLayout
      title={step === 'verify' ? 'VERIFY YOUR EMAIL' : 'CREATE ACCOUNT'}
      subtitle={
        step === 'verify'
          ? 'Enter the 6-digit confirmation code sent to your inbox'
          : 'BM FOREX HUB SIGNAL TERMINAL'
      }
      metaTitle="Create Account | BM Forex Hub Signal Terminal"
      metaDescription="Register for BM Forex Hub Signal Terminal. Access real-time institutional FX signals, MT5 automated bot synchronization, and advanced market analytics."
      canonicalPath="/register"
    >
      {step === 'verify' ? (
        <EmailOtpVerification
          email={email}
          userId={registeredUserId}
          onSuccess={() => {
            // After successful email OTP verification, route to mandatory KYC onboarding
            navigate('/kyc?onboarding=true');
          }}
          onBack={() => setStep('register')}
        />
      ) : (
        <>
          {/* Error Message */}
          {error && (
            <div
              role="alert"
              className="mb-4 p-3.5 rounded-xl bg-danger/10 border border-danger/30 text-xs text-danger font-medium animate-in fade-in duration-200"
            >
              {error}
            </div>
          )}

          {/* Form */}
          <form onSubmit={handleSubmit} className="space-y-3.5" noValidate>
            {/* First Name & Last Name */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <label className="text-[11px] font-semibold text-content-secondary uppercase tracking-wider block">
                  First Name
                </label>
                <div className="relative flex items-center">
                  <User className="w-4 h-4 text-content-muted absolute left-3.5 pointer-events-none" />
                  <input
                    type="text"
                    required
                    autoComplete="given-name"
                    value={firstName}
                    onChange={e => setFirstName(e.target.value)}
                    placeholder="John"
                    maxLength={50}
                    className="w-full h-11 bg-surface-secondary border border-border text-content-primary placeholder:text-content-muted rounded-xl pl-10 pr-3 text-xs font-medium focus:outline-none focus:ring-2 focus:ring-primary/25 focus:border-primary transition-all shadow-2xs"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-[11px] font-semibold text-content-secondary uppercase tracking-wider block">
                  Last Name
                </label>
                <div className="relative flex items-center">
                  <User className="w-4 h-4 text-content-muted absolute left-3.5 pointer-events-none" />
                  <input
                    type="text"
                    required
                    autoComplete="family-name"
                    value={lastName}
                    onChange={e => setLastName(e.target.value)}
                    placeholder="Doe"
                    maxLength={50}
                    className="w-full h-11 bg-surface-secondary border border-border text-content-primary placeholder:text-content-muted rounded-xl pl-10 pr-3 text-xs font-medium focus:outline-none focus:ring-2 focus:ring-primary/25 focus:border-primary transition-all shadow-2xs"
                  />
                </div>
              </div>
            </div>

            {/* Email Input */}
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
                  className="w-full h-11 bg-surface-secondary border border-border text-content-primary placeholder:text-content-muted rounded-xl pl-10 pr-4 text-xs font-medium focus:outline-none focus:ring-2 focus:ring-primary/25 focus:border-primary transition-all shadow-2xs"
                />
              </div>
            </div>

            {/* Country Selector & Phone Number */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <label className="text-[11px] font-semibold text-content-secondary uppercase tracking-wider block">
                  Country
                </label>
                <CountrySelector
                  selected={selectedCountry}
                  onSelect={setSelectedCountry}
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-[11px] font-semibold text-content-secondary uppercase tracking-wider block">
                  Phone Number
                </label>
                <div className="relative flex items-center">
                  <span className="absolute left-3 text-xs font-mono font-bold text-primary pointer-events-none select-none">
                    {selectedCountry.dialCode}
                  </span>
                  <input
                    type="tel"
                    required
                    autoComplete="tel-national"
                    value={phone}
                    onChange={e => setPhone(e.target.value.replace(/[^0-9]/g, ''))}
                    placeholder="712345678"
                    className="w-full h-11 bg-surface-secondary border border-border text-content-primary placeholder:text-content-muted rounded-xl pl-16 pr-3 text-xs font-mono font-medium focus:outline-none focus:ring-2 focus:ring-primary/25 focus:border-primary transition-all shadow-2xs"
                  />
                </div>
              </div>
            </div>

            {/* Password & Confirm Password */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <label className="text-[11px] font-semibold text-content-secondary uppercase tracking-wider block">
                  Password
                </label>
                <div className="relative flex items-center">
                  <Lock className="w-4 h-4 text-content-muted absolute left-3.5 pointer-events-none" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    autoComplete="new-password"
                    value={password}
                    onChange={e => setPassword(e.target.value)}
                    placeholder="Min. 8 chars"
                    minLength={8}
                    className="w-full h-11 bg-surface-secondary border border-border text-content-primary placeholder:text-content-muted rounded-xl pl-10 pr-9 text-xs font-medium focus:outline-none focus:ring-2 focus:ring-primary/25 focus:border-primary transition-all shadow-2xs"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-2.5 p-1 text-content-muted hover:text-content-primary transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary rounded-lg"
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                  >
                    {showPassword ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                  </button>
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-[11px] font-semibold text-content-secondary uppercase tracking-wider block">
                  Confirm Password
                </label>
                <div className="relative flex items-center">
                  <Lock className="w-4 h-4 text-content-muted absolute left-3.5 pointer-events-none" />
                  <input
                    type={showConfirmPassword ? 'text' : 'password'}
                    required
                    autoComplete="new-password"
                    value={confirmPassword}
                    onChange={e => setConfirmPassword(e.target.value)}
                    placeholder="Re-enter password"
                    minLength={8}
                    className="w-full h-11 bg-surface-secondary border border-border text-content-primary placeholder:text-content-muted rounded-xl pl-10 pr-9 text-xs font-medium focus:outline-none focus:ring-2 focus:ring-primary/25 focus:border-primary transition-all shadow-2xs"
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                    className="absolute right-2.5 p-1 text-content-muted hover:text-content-primary transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary rounded-lg"
                    aria-label={showConfirmPassword ? 'Hide password' : 'Show password'}
                  >
                    {showConfirmPassword ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                  </button>
                </div>
              </div>
            </div>

            {/* Age Gate Checkbox */}
            <div className="pt-0.5">
              <label className="flex items-start gap-2.5 select-none cursor-pointer text-xs text-content-secondary">
                <input
                  type="checkbox"
                  required
                  checked={isAgeConfirmed}
                  onChange={e => setIsAgeConfirmed(e.target.checked)}
                  className="w-4 h-4 mt-0.5 rounded text-primary bg-surface-secondary border border-border focus:ring-2 focus:ring-primary/30 accent-primary cursor-pointer shrink-0"
                />
                <span className="text-[11px] text-content-secondary leading-normal">
                  I confirm that I am at least <strong className="text-content-primary">18 years of age</strong> and not a resident of any restricted or sanctioned country.
                </span>
              </label>
            </div>

            {/* Terms of Service & Privacy Policy Checkbox */}
            <div>
              <label className="flex items-start gap-2.5 select-none cursor-pointer text-xs text-content-secondary">
                <input
                  type="checkbox"
                  required
                  checked={agreedToTerms}
                  onChange={e => setAgreedToTerms(e.target.checked)}
                  className="w-4 h-4 mt-0.5 rounded text-primary bg-surface-secondary border border-border focus:ring-2 focus:ring-primary/30 accent-primary cursor-pointer shrink-0"
                />
                <span className="text-[11px] text-content-muted leading-normal">
                  I agree to the{' '}
                  <a
                    href="https://bmforexhub.exchange/terms.php"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-primary hover:text-primary-hover underline font-semibold transition"
                  >
                    Terms &amp; Conditions
                  </a>
                  {' '}and{' '}
                  <a
                    href="https://bmforexhub.exchange/privacy.php"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-primary hover:text-primary-hover underline font-semibold transition"
                  >
                    Privacy Policy
                  </a>
                  .
                </span>
              </label>
            </div>

            {/* Primary Submit Button */}
            <div className="pt-2">
              <button
                type="submit"
                disabled={isLoading}
                className="w-full h-11 rounded-xl bg-primary hover:bg-primary-hover active:scale-[0.99] text-white font-extrabold text-xs uppercase tracking-wider shadow-sm disabled:opacity-50 transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 flex items-center justify-center gap-2 cursor-pointer"
              >
                {isLoading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Creating Account...</span>
                  </>
                ) : (
                  <span>Create Account</span>
                )}
              </button>
            </div>
          </form>

          {/* Social OAuth Divider & Google Button */}
          <div className="pt-4 border-t border-border mt-4">
            <div className="text-center mb-3">
              <span className="text-[10px] font-semibold text-content-muted uppercase tracking-wider">
                Or continue with
              </span>
            </div>
            <div>
              <button
                type="button"
                onClick={() => handleOAuth('google')}
                className="w-full h-11 rounded-xl bg-surface-secondary border border-border shadow-xs hover:bg-surface flex items-center justify-center gap-2.5 text-content-primary text-xs font-semibold hover:border-primary/40 active:scale-[0.99] transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary cursor-pointer"
                aria-label="Continue with Google"
              >
                <svg className="w-4 h-4" viewBox="0 0 24 24">
                  <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
                  <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
                  <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z" />
                  <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z" />
                </svg>
                <span>Continue with Google</span>
              </button>
            </div>
          </div>

          {/* Switch to Sign In */}
          <div className="pt-4 text-center text-xs text-content-secondary font-medium">
            Already have an account?{' '}
            <Link to="/login" className="text-primary hover:text-primary-hover hover:underline font-bold transition">
              Sign in
            </Link>
          </div>
        </>
      )}
    </AuthLayout>
  );
};

export default RegisterPage;
