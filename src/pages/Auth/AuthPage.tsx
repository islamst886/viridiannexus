import { useState, useEffect, type ChangeEvent, type FormEvent } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useGlobalState } from '../../context/GlobalState';
import { useNavigate, useLocation, Link } from 'react-router-dom';
import {
  Loader2,
  Eye,
  EyeOff,
  ShieldCheck,
  X,
  MailCheck,
  AlertCircle,
  CheckCircle2,
  RefreshCw,
} from 'lucide-react';
import { toast } from 'react-toastify';
import { sanitizeRedirectPath } from '../../utils/urlHelpers';
import { getSessionExpirationMessage } from '../../utils/sessionManager';
import { isValidAuthOtpCode, normalizeAuthOtpCode } from '../../utils/authOtp';

interface AuthFormState {
  name: string;
  email: string;
  phone: string;
  password: string;
  confirmPassword: string;
}

type AuthErrorKey = keyof AuthFormState | 'agreed';
type AuthErrors = Partial<Record<AuthErrorKey, string>>;

interface AuthCallbackState {
  kind: 'error' | 'verified' | null;
  message: string | null;
}

function parseAuthCallbackState(search: string, hash: string): AuthCallbackState {
  const searchParams = new URLSearchParams(search);
  const rawHash = hash.startsWith('#') ? hash.slice(1) : hash;
  const hashParams = new URLSearchParams(rawHash);

  const error = hashParams.get('error') || searchParams.get('error');
  const errorCode = hashParams.get('error_code') || searchParams.get('error_code');
  const errorDescription =
    hashParams.get('error_description') || searchParams.get('error_description');

  if (error || errorCode) {
    const normalizedDesc = (errorDescription || '').replace(/\+/g, ' ').trim();
    const isExpired =
      errorCode === 'otp_expired' ||
      normalizedDesc.toLowerCase().includes('expired') ||
      normalizedDesc.toLowerCase().includes('invalid');
    return {
      kind: 'error',
      message: isExpired
        ? 'Your verification link is invalid or has expired. Enter your email below to receive a fresh confirmation link.'
        : normalizedDesc || 'Email verification could not be completed. Please request a new link.',
    };
  }

  if (searchParams.get('verified') === 'true') {
    return {
      kind: 'verified',
      message: 'Your email address has been verified. You may now sign in.',
    };
  }

  return { kind: null, message: null };
}

export default function AuthPage() {
  const [isLogin, setIsLogin] = useState(true);
  const [showPassword, setShowPassword] = useState(false);
  const {
    signIn,
    signUp,
    verifySignUpCode,
    resetPassword,
    resetPasswordWithCode,
    resendVerificationEmail,
    loading: authLoading,
  } = useAuth();
  const { authUser, userProfile, authLoading: globalLoading } = useGlobalState();
  const navigate = useNavigate();
  const location = useLocation();

  const queryParams = new URLSearchParams(location.search);
  const redirectUrl = sanitizeRedirectPath(queryParams.get('redirect'), '/dashboard');
  const expirationReason = queryParams.get('reason');
  const expirationNotice =
    expirationReason === 'idle' || expirationReason === 'max_age' || expirationReason === 'revoked'
      ? getSessionExpirationMessage(expirationReason, false)
      : null;

  const [callbackState, setCallbackState] = useState<AuthCallbackState>(() =>
    parseAuthCallbackState(location.search, location.hash)
  );
  const [pendingVerificationEmail, setPendingVerificationEmail] = useState<string | null>(null);
  const [signupOtpCode, setSignupOtpCode] = useState('');
  const [isRedirecting, setIsRedirecting] = useState(false);
  const [needsResendForSignIn, setNeedsResendForSignIn] = useState(false);
  const [resendEmailInput, setResendEmailInput] = useState('');
  const [resendingEmail, setResendingEmail] = useState(false);
  const [resendCooldown, setResendCooldown] = useState(0);

  const [form, setForm] = useState<AuthFormState>({
    name: '',
    email: '',
    phone: '',
    password: '',
    confirmPassword: ''
  });
  const [errors, setErrors] = useState<AuthErrors>({});
  const [agreed, setAgreed] = useState(false);
  const [showForgot, setShowForgot] = useState(false);
  const [forgotStep, setForgotStep] = useState<'email' | 'code'>('email');
  const [resetEmail, setResetEmail] = useState('');
  const [resetOtpCode, setResetOtpCode] = useState('');
  const [resetNewPassword, setResetNewPassword] = useState('');
  const [resetConfirmPassword, setResetConfirmPassword] = useState('');
  const [resetCooldown, setResetCooldown] = useState(0);

  // Clean auth error params from the URL hash so page refreshes don't replay stale errors
  useEffect(() => {
    if (
      location.hash &&
      (location.hash.includes('error=') || location.hash.includes('error_code='))
    ) {
      window.history.replaceState(null, '', `${location.pathname}${location.search}`);
    }
  }, [location.hash, location.pathname, location.search]);

  useEffect(() => {
    if (resendCooldown <= 0) return;
    const timer = window.setTimeout(() => {
      setResendCooldown((prev) => Math.max(0, prev - 1));
    }, 1000);
    return () => window.clearTimeout(timer);
  }, [resendCooldown]);

  useEffect(() => {
    if (resetCooldown <= 0) return;
    const timer = window.setTimeout(() => {
      setResetCooldown((prev) => Math.max(0, prev - 1));
    }, 1000);
    return () => window.clearTimeout(timer);
  }, [resetCooldown]);

  // Handle redirect if already logged in (wait until forgot-password completion closes modal)
  useEffect(() => {
    if (!globalLoading && (userProfile || authUser) && !showForgot) {
      if (userProfile?.role === 'admin' || userProfile?.role === 'super_admin') {
        navigate('/admin/dashboard', { replace: true });
      } else {
        navigate(redirectUrl, { replace: true });
      }
    }
  }, [globalLoading, userProfile, authUser, showForgot, navigate, redirectUrl]);

  // Safety net: never leave the user stuck on the post-verification redirecting screen
  useEffect(() => {
    if (!isRedirecting) return;
    const timer = window.setTimeout(() => {
      if (authUser) {
        if (userProfile?.role === 'admin' || userProfile?.role === 'super_admin') {
          navigate('/admin/dashboard', { replace: true });
        } else {
          navigate(redirectUrl, { replace: true });
        }
      } else {
        setIsRedirecting(false);
        setIsLogin(true);
      }
    }, 2500);
    return () => window.clearTimeout(timer);
  }, [isRedirecting, authUser, userProfile, navigate, redirectUrl]);

  const handleChange = (e: ChangeEvent<HTMLInputElement>): void => {
    const name = e.target.name as keyof AuthFormState;
    const { value } = e.target;
    setForm(prev => ({ ...prev, [name]: value }));
    if (errors[name]) setErrors(prev => ({ ...prev, [name]: '' }));
    if (name === 'email') setNeedsResendForSignIn(false);
  };

  const handleResendVerification = async (
    targetEmail: string,
    openOtpScreen = false
  ): Promise<void> => {
    const trimmed = targetEmail.trim();
    if (!trimmed || !/\S+@\S+\.\S+/.test(trimmed)) {
      toast.error('Please enter a valid email address.');
      return;
    }
    if (resendCooldown > 0 || resendingEmail) return;
    setResendingEmail(true);
    try {
      const sent = await resendVerificationEmail(trimmed);
      if (sent) {
        setResendCooldown(60);
        if (openOtpScreen) {
          setPendingVerificationEmail(trimmed);
          setSignupOtpCode('');
          setCallbackState({ kind: null, message: null });
          setNeedsResendForSignIn(false);
        }
      }
    } finally {
      setResendingEmail(false);
    }
  };

  const handleVerifySignupOtp = async (e: FormEvent<HTMLFormElement>): Promise<void> => {
    e.preventDefault();
    if (!pendingVerificationEmail) return;
    const targetEmail = pendingVerificationEmail;
    try {
      const result = await verifySignUpCode(targetEmail, signupOtpCode);
      setPendingVerificationEmail(null);
      setSignupOtpCode('');
      if (result.session) {
        setIsRedirecting(true);
      } else {
        setIsLogin(true);
        setForm((prev) => ({ ...prev, email: targetEmail }));
        setCallbackState({
          kind: 'verified',
          message: 'Your email has been verified! Please sign in with your password.',
        });
      }
    } catch {
      // Friendly error toast already shown in AuthContext
    }
  };

  const validate = (): boolean => {
    const newErrors: AuthErrors = {};
    if (!isLogin) {
      if (!form.name.trim()) newErrors.name = 'Name is required';
      if (!form.phone.trim() || form.phone.trim().length < 10) newErrors.phone = 'Valid phone number is required';
      if (form.password !== form.confirmPassword) newErrors.confirmPassword = 'Passwords do not match';
      if (!agreed) newErrors.agreed = 'You must agree to the Terms & Conditions';
    }
    if (!form.email.trim() || !/\S+@\S+\.\S+/.test(form.email)) newErrors.email = 'Valid email is required';
    if (!form.password || form.password.length < 6) newErrors.password = 'Password must be at least 6 characters';

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: FormEvent<HTMLFormElement>): Promise<void> => {
    e.preventDefault();
    if (!validate()) return;
    setNeedsResendForSignIn(false);

    try {
      if (isLogin) {
        await signIn(form.email, form.password);
        // Navigation is handled by the useEffect above once userProfile resolves
      } else {
        const result = await signUp(form.email, form.password, form.name, form.phone);
        if (result.needsEmailConfirmation) {
          setPendingVerificationEmail(form.email.trim());
          setSignupOtpCode('');
          setResendCooldown(60);
          setCallbackState({ kind: null, message: null });
        }
        // Navigation when session exists is handled by useEffect
      }
    } catch (error: unknown) {
      const msg =
        error && typeof error === 'object' && 'message' in error && typeof error.message === 'string'
          ? error.message.toLowerCase()
          : '';
      if (isLogin && msg.includes('email not confirmed')) {
        setNeedsResendForSignIn(true);
      }
    }
  };

  const closeForgotModal = (): void => {
    setShowForgot(false);
    setForgotStep('email');
    setResetEmail('');
    setResetOtpCode('');
    setResetNewPassword('');
    setResetConfirmPassword('');
  };

  const handleSendResetCode = async (e?: FormEvent<HTMLFormElement>): Promise<void> => {
    e?.preventDefault();
    const trimmed = resetEmail.trim();
    if (!trimmed || !/\S+@\S+\.\S+/.test(trimmed)) {
      toast.error('Please enter a valid email address.');
      return;
    }
    if (forgotStep === 'code' && resetCooldown > 0) return;
    try {
      await resetPassword(trimmed);
      setForgotStep('code');
      setResetCooldown(60);
    } catch {
      // Error handled by context
    }
  };

  const handleCompleteResetWithCode = async (e: FormEvent<HTMLFormElement>): Promise<void> => {
    e.preventDefault();
    if (!isValidAuthOtpCode(resetOtpCode)) {
      toast.error('Please enter the 6-to-8 digit reset code from your email.');
      return;
    }
    if (!resetNewPassword || resetNewPassword.length < 6) {
      toast.error('New password must be at least 6 characters.');
      return;
    }
    if (resetNewPassword !== resetConfirmPassword) {
      toast.error('Passwords do not match.');
      return;
    }
    try {
      const verifiedEmail = resetEmail.trim();
      const result = await resetPasswordWithCode(verifiedEmail, resetOtpCode, resetNewPassword);
      closeForgotModal();
      if (result.session) {
        setIsRedirecting(true);
      } else {
        setIsLogin(true);
        setForm((prev) => ({ ...prev, email: verifiedEmail, password: '' }));
        setCallbackState({
          kind: 'verified',
          message: 'Password updated! Please sign in with your new password.',
        });
      }
    } catch {
      // Error handled by context
    }
  };

  if (globalLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-brand-neutral">
        <Loader2 className="animate-spin text-brand-primary" size={48} />
      </div>
    );
  }

  return (
    <div className="min-h-[calc(100vh-80px)] flex bg-brand-neutral">
      {/* Left side - Image */}
      <div className="hidden lg:flex lg:w-1/2 relative bg-brand-dark">
        <div className="absolute inset-0 bg-cover bg-center" style={{ backgroundImage: "url('https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?auto=format&fit=crop&q=80&w=1200')" }}></div>
        <div className="absolute inset-0 bg-gradient-to-t from-brand-dark via-brand-dark/80 to-transparent"></div>
        <div className="absolute bottom-12 left-12 right-12 text-white">
          <h1 className="text-4xl font-serif font-bold leading-tight mb-4 text-brand-neutral">
            {isLogin
              ? "Welcome Back to Viridian Nexus Development Ltd."
              : "Redefining Elite Living across Bangladesh."}
          </h1>
          <p className="text-lg text-brand-neutral/80 max-w-lg mb-6">
            {isLogin
              ? "Access your exclusive dashboard to monitor your properties, track project progress in real-time, and manage your financial installments."
              : "Join our exclusive community to secure your premium property, manage wishlists, and experience absolute transparency in real estate."}
          </p>
          <div className="flex items-center gap-2 text-sm font-bold text-brand-accent uppercase tracking-wider">
            <ShieldCheck size={18} /> Bank-Grade Security
          </div>
        </div>
      </div>

      {/* Right side - Form */}
      <div className="w-full lg:w-1/2 flex items-start justify-center p-6 py-8 lg:p-12 relative overflow-y-auto max-h-[calc(100vh-80px)]">
        <Link to="/" className="absolute top-6 left-6 lg:hidden flex items-center gap-2">
          <div className="w-8 h-8 bg-brand-primary rounded-sm flex items-center justify-center border border-brand-accent/50">
            <span className="text-brand-accent font-serif font-bold text-lg">V</span>
          </div>
        </Link>

        <div className="max-w-md w-full my-auto pb-12">
          {isRedirecting ? (
            <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-8 text-center">
              <div className="w-16 h-16 rounded-full bg-emerald-50 text-brand-primary flex items-center justify-center mx-auto mb-5">
                <Loader2 size={32} className="animate-spin" />
              </div>
              <h2 className="text-2xl font-serif font-bold text-brand-dark mb-2">
                Email Verified
              </h2>
              <p className="text-sm text-gray-600">
                Opening your dashboard...
              </p>
            </div>
          ) : pendingVerificationEmail ? (
            <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-8 text-center">
              <div className="w-16 h-16 rounded-full bg-brand-primary/10 text-brand-primary flex items-center justify-center mx-auto mb-5">
                <MailCheck size={32} />
              </div>
              <h2 className="text-2xl font-serif font-bold text-brand-dark mb-3">
                Verify Your Email
              </h2>
              <p className="text-sm text-gray-600 leading-relaxed mb-5">
                We sent a one-time verification code to{' '}
                <strong className="text-brand-dark break-all">{pendingVerificationEmail}</strong>.
                Enter the code below to activate your account.
              </p>

              <form onSubmit={handleVerifySignupOtp} className="space-y-4">
                <div>
                  <label
                    htmlFor="signup-otp-input"
                    className="block text-xs font-bold text-brand-primary uppercase tracking-wider mb-2 text-left"
                  >
                    Verification Code *
                  </label>
                  <input
                    id="signup-otp-input"
                    type="text"
                    inputMode="numeric"
                    autoComplete="one-time-code"
                    maxLength={8}
                    value={signupOtpCode}
                    onChange={(e) => setSignupOtpCode(normalizeAuthOtpCode(e.target.value))}
                    placeholder="000000"
                    className="w-full px-4 py-3.5 bg-gray-50 border border-gray-300 rounded-lg text-center font-mono text-2xl font-bold tracking-[0.45em] text-brand-dark focus:outline-none focus:border-brand-primary focus:ring-1 focus:ring-brand-primary"
                    autoFocus
                  />
                </div>

                <button
                  type="submit"
                  disabled={authLoading || !isValidAuthOtpCode(signupOtpCode)}
                  className="w-full py-3.5 px-4 bg-brand-primary text-white rounded-lg font-bold text-sm uppercase tracking-wider hover:bg-brand-dark transition-colors disabled:opacity-60 flex items-center justify-center gap-2"
                >
                  {authLoading ? (
                    <Loader2 size={18} className="animate-spin" />
                  ) : (
                    <span>Verify &amp; Activate Account</span>
                  )}
                </button>
              </form>

              <div className="rounded-lg bg-gray-50 border border-gray-200 px-4 py-3 text-xs text-gray-500 my-5 text-left leading-relaxed">
                Don&apos;t see the email yet? Check your <strong>Spam</strong> or{' '}
                <strong>Promotions</strong> folder, or request a new code below.
              </div>

              <div className="space-y-2.5">
                <button
                  type="button"
                  disabled={resendCooldown > 0 || resendingEmail}
                  onClick={() => void handleResendVerification(pendingVerificationEmail)}
                  className="w-full py-2.5 px-4 bg-gray-100 hover:bg-gray-200 text-brand-dark rounded-lg font-semibold text-xs uppercase tracking-wider transition-colors disabled:opacity-60 flex items-center justify-center gap-2"
                >
                  {resendingEmail ? (
                    <Loader2 size={15} className="animate-spin" />
                  ) : (
                    <RefreshCw size={14} />
                  )}
                  <span>
                    {resendCooldown > 0
                      ? `Resend Code in ${resendCooldown}s`
                      : 'Resend Verification Code'}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setPendingVerificationEmail(null);
                    setSignupOtpCode('');
                    setIsLogin(true);
                    setErrors({});
                  }}
                  className="w-full py-2.5 px-4 border border-gray-300 text-gray-700 rounded-lg font-semibold text-sm hover:bg-gray-50 transition-colors"
                >
                  Back to Sign In
                </button>
              </div>
            </div>
          ) : (
            <>
              <div className="text-center mb-8">
                <h2 className="text-3xl font-serif font-bold text-brand-dark mb-3">
                  {isLogin ? 'Secure Client Portal' : 'Exclusive Membership'}
                </h2>
                <p className="text-sm text-gray-500 leading-relaxed">
                  {isLogin
                    ? 'Access your encrypted portfolio, track property progress, and manage your real estate investments with industry-leading security.'
                    : 'Join Viridian Nexus Development Ltd. Your data is encrypted and stored with bank-grade security standards. Experience real estate management redefined.'}
                </p>
              </div>

              {callbackState.kind === 'error' && callbackState.message && (
                <div className="mb-6 rounded-xl border border-red-200 bg-red-50 p-4 text-xs text-red-900 space-y-3">
                  <div className="flex items-start gap-2.5">
                    <AlertCircle size={18} className="text-red-600 shrink-0 mt-0.5" />
                    <p className="leading-relaxed font-medium">{callbackState.message}</p>
                  </div>
                  <div className="flex gap-2">
                    <input
                      type="email"
                      value={resendEmailInput}
                      onChange={(e) => setResendEmailInput(e.target.value)}
                      placeholder="Enter your signup email"
                      className="flex-1 px-3 py-2 bg-white border border-red-200 rounded-lg text-xs text-gray-800 focus:outline-none focus:border-brand-primary"
                    />
                    <button
                      type="button"
                      disabled={resendCooldown > 0 || resendingEmail || !resendEmailInput.trim()}
                      onClick={() => void handleResendVerification(resendEmailInput, true)}
                      className="px-3 py-2 rounded-lg bg-brand-primary text-white font-bold text-xs hover:bg-brand-dark disabled:opacity-50 shrink-0"
                    >
                      {resendCooldown > 0 ? `${resendCooldown}s` : 'Send Code'}
                    </button>
                  </div>
                </div>
              )}

              {callbackState.kind === 'verified' && callbackState.message && (
                <div className="mb-6 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-medium text-emerald-900 flex items-center gap-2.5">
                  <CheckCircle2 size={18} className="text-emerald-600 shrink-0" />
                  <span>{callbackState.message}</span>
                </div>
              )}

              {expirationNotice && (
                <div className="mb-6 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-xs font-medium text-amber-900">
                  {expirationNotice}
                </div>
              )}

              <form onSubmit={handleSubmit} className="space-y-4">
            {!isLogin && (
              <>
                <div>
                  <label className="block text-xs font-bold text-brand-primary uppercase tracking-wider mb-2">Full Name *</label>
                  <input
                    type="text"
                    name="name"
                    value={form.name}
                    onChange={handleChange}
                    className={`w-full px-4 py-3 bg-white border ${errors.name ? 'border-red-500' : 'border-gray-300'} rounded-lg focus:outline-none focus:border-brand-primary focus:ring-1 focus:ring-brand-primary`}
                    placeholder="John Doe"
                  />
                  {errors.name && <p className="text-red-500 text-xs mt-1">{errors.name}</p>}
                </div>
                <div>
                  <label className="block text-xs font-bold text-brand-primary uppercase tracking-wider mb-2">Phone Number *</label>
                  <input
                    type="tel"
                    name="phone"
                    value={form.phone}
                    onChange={handleChange}
                    className={`w-full px-4 py-3 bg-white border ${errors.phone ? 'border-red-500' : 'border-gray-300'} rounded-lg focus:outline-none focus:border-brand-primary focus:ring-1 focus:ring-brand-primary`}
                    placeholder="+880 1700 000000"
                  />
                  {errors.phone && <p className="text-red-500 text-xs mt-1">{errors.phone}</p>}
                </div>
              </>
            )}

            <div>
              <label className="block text-xs font-bold text-brand-primary uppercase tracking-wider mb-2">Email Address *</label>
              <input
                type="email"
                name="email"
                value={form.email}
                onChange={handleChange}
                className={`w-full px-4 py-3 bg-white border ${errors.email ? 'border-red-500' : 'border-gray-300'} rounded-lg focus:outline-none focus:border-brand-primary focus:ring-1 focus:ring-brand-primary`}
                placeholder="you@example.com"
              />
              {errors.email && <p className="text-red-500 text-xs mt-1">{errors.email}</p>}
            </div>

            <div>
              <div className="flex justify-between items-center mb-2">
                <label className="block text-xs font-bold text-brand-primary uppercase tracking-wider">Password *</label>
                {isLogin && (
                  <button
                    type="button"
                    onClick={() => {
                      setResetEmail(form.email.trim());
                      setForgotStep('email');
                      setShowForgot(true);
                    }}
                    className="text-xs text-brand-primary hover:underline font-semibold"
                  >
                    Forgot Password?
                  </button>
                )}
              </div>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  name="password"
                  value={form.password}
                  onChange={handleChange}
                  className={`w-full px-4 py-3 bg-white border ${errors.password ? 'border-red-500' : 'border-gray-300'} rounded-lg focus:outline-none focus:border-brand-primary focus:ring-1 focus:ring-brand-primary`}
                  placeholder="••••••••"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                >
                  {showPassword ? <EyeOff size={20} /> : <Eye size={20} />}
                </button>
              </div>
              {errors.password && <p className="text-red-500 text-xs mt-1">{errors.password}</p>}
            </div>

            {!isLogin && (
              <div>
                <label className="block text-xs font-bold text-brand-primary uppercase tracking-wider mb-2">Confirm Password *</label>
                <div className="relative">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    name="confirmPassword"
                    value={form.confirmPassword}
                    onChange={handleChange}
                    className={`w-full px-4 py-3 bg-white border ${errors.confirmPassword ? 'border-red-500' : 'border-gray-300'} rounded-lg focus:outline-none focus:border-brand-primary focus:ring-1 focus:ring-brand-primary`}
                    placeholder="••••••••"
                  />
                </div>
                {errors.confirmPassword && <p className="text-red-500 text-xs mt-1">{errors.confirmPassword}</p>}
              </div>
            )}

            {!isLogin && (
              <div className="flex items-start gap-2 mt-4">
                <input
                  type="checkbox"
                  id="agreed"
                  checked={agreed}
                  onChange={(e) => setAgreed(e.target.checked)}
                  className="mt-1"
                />
                <label htmlFor="agreed" className="text-sm text-gray-600">
                  I agree to the <Link to="/legal" target="_blank" rel="noopener noreferrer" className="text-brand-primary hover:underline">Terms & Conditions</Link> and Privacy Policy.
                </label>
              </div>
            )}
            {!isLogin && errors.agreed && <p className="text-red-500 text-xs mt-1">{errors.agreed}</p>}

                <button
                  type="submit"
                  disabled={authLoading}
                  className="w-full py-4 mt-6 bg-brand-primary text-white rounded-lg font-bold uppercase tracking-wider hover:bg-brand-dark transition-colors disabled:opacity-70 flex items-center justify-center gap-2"
                >
                  {authLoading ? <Loader2 size={20} className="animate-spin" /> : (isLogin ? 'Sign In' : 'Create Account')}
                </button>
              </form>

              {isLogin && needsResendForSignIn && form.email.trim() && (
                <div className="mt-4 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-900 flex items-center justify-between gap-3">
                  <span>Email not verified yet?</span>
                  <div className="flex items-center gap-3 shrink-0">
                    <button
                      type="button"
                      onClick={() => {
                        setPendingVerificationEmail(form.email.trim());
                        setSignupOtpCode('');
                        setNeedsResendForSignIn(false);
                      }}
                      className="font-bold text-gray-700 hover:underline"
                    >
                      Enter code
                    </button>
                    <button
                      type="button"
                      disabled={resendCooldown > 0 || resendingEmail}
                      onClick={() => void handleResendVerification(form.email, true)}
                      className="font-bold text-brand-primary hover:underline disabled:opacity-50"
                    >
                      {resendCooldown > 0 ? `Wait ${resendCooldown}s` : 'Resend code'}
                    </button>
                  </div>
                </div>
              )}

              <div className="mt-8 text-center text-sm text-gray-600">
                {isLogin ? (
                  <p>Don&apos;t have an account? <button onClick={() => { setIsLogin(false); setErrors({}); setNeedsResendForSignIn(false); }} className="text-brand-primary font-bold hover:underline">Register here</button></p>
                ) : (
                  <p>Already have an account? <button onClick={() => { setIsLogin(true); setErrors({}); }} className="text-brand-primary font-bold hover:underline">Sign in</button></p>
                )}
              </div>
            </>
          )}
        </div>
      </div>

      {/* Forgot Password Modal (OTP Verification Flow) */}
      {showForgot && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl p-8 max-w-sm w-full shadow-2xl relative">
            <button
              type="button"
              onClick={closeForgotModal}
              className="absolute top-4 right-4 text-gray-400 hover:text-gray-600"
            >
              <X size={24} />
            </button>
            <ShieldCheck size={48} className="text-brand-primary mx-auto mb-4" />
            <h3 className="text-2xl font-serif font-bold text-center text-brand-dark mb-2">
              Reset Password
            </h3>
            {forgotStep === 'email' ? (
              <>
                <p className="text-gray-500 text-center text-sm mb-6">
                  Enter your account email and we&apos;ll send you a verification code to reset your
                  password.
                </p>
                <form onSubmit={handleSendResetCode}>
                  <input
                    type="email"
                    value={resetEmail}
                    onChange={(e) => setResetEmail(e.target.value)}
                    className="w-full px-4 py-3 bg-white border border-gray-300 rounded-lg mb-4 focus:outline-none focus:border-brand-primary"
                    placeholder="Email address"
                  />
                  <button
                    type="submit"
                    disabled={authLoading}
                    className="w-full py-3 bg-brand-primary text-white rounded-lg font-bold hover:bg-brand-dark transition-colors flex items-center justify-center disabled:opacity-70"
                  >
                    {authLoading ? (
                      <Loader2 size={20} className="animate-spin" />
                    ) : (
                      'Send Verification Code'
                    )}
                  </button>
                </form>
              </>
            ) : (
              <>
                <p className="text-gray-500 text-center text-xs leading-relaxed mb-5">
                  Enter the code sent to <strong className="text-brand-dark">{resetEmail}</strong>{' '}
                  along with your new password.
                </p>
                <form onSubmit={handleCompleteResetWithCode} className="space-y-3">
                  <div>
                    <label className="block text-[11px] font-bold text-brand-primary uppercase tracking-wider mb-1">
                      Reset Code *
                    </label>
                    <input
                      type="text"
                      inputMode="numeric"
                      autoComplete="one-time-code"
                      maxLength={8}
                      value={resetOtpCode}
                      onChange={(e) => setResetOtpCode(normalizeAuthOtpCode(e.target.value))}
                      className="w-full px-4 py-2.5 bg-gray-50 border border-gray-300 rounded-lg text-center font-mono text-xl font-bold tracking-[0.4em] text-brand-dark focus:outline-none focus:border-brand-primary"
                      placeholder="000000"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-brand-primary uppercase tracking-wider mb-1">
                      New Password *
                    </label>
                    <input
                      type="password"
                      value={resetNewPassword}
                      onChange={(e) => setResetNewPassword(e.target.value)}
                      className="w-full px-4 py-2.5 bg-white border border-gray-300 rounded-lg text-sm focus:outline-none focus:border-brand-primary"
                      placeholder="Minimum 6 characters"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-brand-primary uppercase tracking-wider mb-1">
                      Confirm New Password *
                    </label>
                    <input
                      type="password"
                      value={resetConfirmPassword}
                      onChange={(e) => setResetConfirmPassword(e.target.value)}
                      className="w-full px-4 py-2.5 bg-white border border-gray-300 rounded-lg text-sm focus:outline-none focus:border-brand-primary"
                      placeholder="Re-enter password"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={authLoading || !isValidAuthOtpCode(resetOtpCode)}
                    className="w-full py-3 mt-1 bg-brand-primary text-white rounded-lg font-bold hover:bg-brand-dark transition-colors flex items-center justify-center disabled:opacity-70"
                  >
                    {authLoading ? (
                      <Loader2 size={20} className="animate-spin" />
                    ) : (
                      'Verify & Update Password'
                    )}
                  </button>
                </form>
                <div className="mt-4 flex items-center justify-between text-xs">
                  <button
                    type="button"
                    disabled={resetCooldown > 0 || authLoading}
                    onClick={() => void handleSendResetCode()}
                    className="font-semibold text-brand-primary hover:underline disabled:opacity-50"
                  >
                    {resetCooldown > 0 ? `Resend in ${resetCooldown}s` : 'Resend Code'}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setForgotStep('email');
                      setResetOtpCode('');
                    }}
                    className="text-gray-500 hover:underline"
                  >
                    Use different email
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
