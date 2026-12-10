import { useState, useEffect } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import toast from 'react-hot-toast';
import {
  Mail,
  Lock,
  KeyRound,
  Loader2,
  CheckCircle2,
  X,
  Clock,
  ArrowRight,
  ShieldAlert,
} from 'lucide-react';

import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import AuthCard from '../components/AuthCard';
import PasswordInput from '../components/PasswordInput';
import OtpInput from '../components/OtpInput';

const validateEmail = (val) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val.trim());

const parseRetrySeconds = (status, message = '') => {
  const minMatch = message.match(/(\d+)\s*minute/i);
  if (minMatch) return parseInt(minMatch[1], 10) * 60;
  const secMatch = message.match(/(\d+)\s*second/i);
  if (secMatch) return parseInt(secMatch[1], 10);
  if (status === 423) return 15 * 60;
  if (status === 429) return 60;
  return 0;
};

const Login = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const { loginSuccess } = useAuth();
  const { accentConfig } = useTheme();

  const [tab, setTab] = useState('password');
  const [rememberEmail, setRememberEmail] = useState(
    () => localStorage.getItem('rememberEmailPref') !== 'false'
  );
  const [email, setEmail] = useState(
    () => location.state?.email || localStorage.getItem('rememberedEmail') || ''
  );
  const [password, setPassword] = useState('');
  const [otp, setOtp] = useState('');
  const [otpSent, setOtpSent] = useState(false);
  const [otpError, setOtpError] = useState(false);
  const [loading, setLoading] = useState(false);
  const [resending, setResending] = useState(false);
  const [errors, setErrors] = useState({});
  const [shakeKey, setShakeKey] = useState(0);
  const [cooldownInfo, setCooldownInfo] = useState({ seconds: 0, reason: '' });

  // Countdown tick for rate limit / lockout banner
  useEffect(() => {
    if (cooldownInfo.seconds <= 0) return;
    const timer = setInterval(() => {
      setCooldownInfo((prev) =>
        prev.seconds <= 1
          ? { seconds: 0, reason: '' }
          : { ...prev, seconds: prev.seconds - 1 }
      );
    }, 1000);
    return () => clearInterval(timer);
  }, [cooldownInfo.seconds]);

  const persistEmailIfNeeded = (val) => {
    if (rememberEmail && validateEmail(val)) {
      localStorage.setItem('rememberedEmail', val.trim());
    }
  };

  const toggleRememberEmail = () => {
    const next = !rememberEmail;
    setRememberEmail(next);
    localStorage.setItem('rememberEmailPref', String(next));
    if (!next) {
      localStorage.removeItem('rememberedEmail');
    } else if (validateEmail(email)) {
      localStorage.setItem('rememberedEmail', email.trim());
    }
  };

  const handleCooldownResponse = (err) => {
    const status = err.response?.status;
    const msg = err.response?.data?.message || '';
    if (status === 423 || status === 429) {
      const secs = parseRetrySeconds(status, msg);
      if (secs > 0) {
        setCooldownInfo({ seconds: secs, reason: msg });
      }
    }
  };

  const handlePasswordLogin = async (e) => {
    e.preventDefault();

    const newErrors = {};
    if (!validateEmail(email)) newErrors.email = 'Please enter a valid email';
    if (!password) newErrors.password = 'Password is required';
    setErrors(newErrors);

    if (Object.keys(newErrors).length > 0) {
      setShakeKey((k) => k + 1);
      return;
    }

    setLoading(true);
    try {
      const res = await api.post('/auth/login-password', { email, password });
      persistEmailIfNeeded(email);
      loginSuccess(res.data.accessToken, res.data.user);
      toast.success(`Welcome back, ${res.data.user?.name?.split(' ')[0] || 'User'}!`);
      navigate('/dashboard');
    } catch (err) {
      setShakeKey((k) => k + 1);
      handleCooldownResponse(err);
      toast.error(err.response?.data?.message || 'Login failed');
    } finally {
      setLoading(false);
    }
  };

  const handleSendLoginOtp = async (e) => {
    e.preventDefault();

    if (!validateEmail(email)) {
      setErrors({ email: 'Please enter a valid email' });
      setShakeKey((k) => k + 1);
      return;
    }

    setErrors({});
    setLoading(true);

    try {
      await api.post('/auth/login-otp', { email });
      persistEmailIfNeeded(email);
      setOtpSent(true);
      setOtpError(false);
      toast.success('OTP sent to your email');
    } catch (err) {
      setShakeKey((k) => k + 1);
      handleCooldownResponse(err);
      toast.error(err.response?.data?.message || 'Could not send OTP');
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyLoginOtp = async (e) => {
    e.preventDefault();

    if (otp.length !== 6) {
      setOtpError(true);
      setShakeKey((k) => k + 1);
      toast.error('Please enter the 6-digit OTP');
      return;
    }

    setLoading(true);
    setOtpError(false);

    try {
      const res = await api.post('/auth/verify-login-otp', { email, otp });
      persistEmailIfNeeded(email);
      loginSuccess(res.data.accessToken, res.data.user);
      toast.success('Login successful!');
      navigate('/dashboard');
    } catch (err) {
      setOtpError(true);
      setShakeKey((k) => k + 1);
      handleCooldownResponse(err);
      toast.error(err.response?.data?.message || 'Invalid OTP');
    } finally {
      setLoading(false);
    }
  };

  const handleResendOtp = async () => {
    setResending(true);
    try {
      await api.post('/auth/resend-otp', { email, purpose: 'login' });
      setOtpError(false);
      toast.success('New OTP sent!');
    } catch (err) {
      handleCooldownResponse(err);
      toast.error(err.response?.data?.message || 'Failed to resend OTP');
    } finally {
      setResending(false);
    }
  };

  const switchTab = (selectedTab) => {
    setTab(selectedTab);
    setOtpSent(false);
    setOtp('');
    setOtpError(false);
    setErrors({});
  };

  const formatCountdown = (sec) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${m}:${s < 10 ? '0' : ''}${s}`;
  };

  const emailValid = validateEmail(email);

  const inputClass = (hasError) =>
    `w-full pl-11 pr-10 py-3 text-sm sm:text-base rounded-xl border bg-white dark:bg-slate-800 text-slate-900 dark:text-white placeholder-slate-400 outline-none transition-all duration-200 focus:ring-3 ${
      hasError
        ? 'border-rose-400 focus:ring-rose-100 dark:focus:ring-rose-950'
        : `border-slate-200 dark:border-slate-700 ${accentConfig.ringFocus}`
    }`;

  const submitButtonClass = `w-full py-3.5 px-4 bg-gradient-to-r ${accentConfig.gradientBtn} active:scale-[0.98] text-white text-sm sm:text-base font-semibold rounded-xl shadow-lg transition-all duration-200 flex items-center justify-center gap-2 disabled:opacity-60 disabled:cursor-not-allowed cursor-pointer`;

  return (
    <AuthCard
      title="Welcome Back"
      subtitle="Sign in to your account to continue"
      shakeKey={shakeKey}
    >
      {/* Login method tabs */}
      <div className="grid grid-cols-2 gap-1.5 p-1.5 bg-slate-100 dark:bg-slate-800 rounded-2xl mb-6">
        <button
          type="button"
          onClick={() => switchTab('password')}
          className={`flex items-center justify-center gap-2 py-2.5 rounded-xl text-sm font-semibold transition-all duration-200 cursor-pointer ${
            tab === 'password'
              ? `bg-white dark:bg-slate-700 ${accentConfig.textAccent} shadow-sm`
              : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-white'
          }`}
        >
          <Lock className="w-4 h-4" />
          Password
        </button>

        <button
          type="button"
          onClick={() => switchTab('otp')}
          className={`flex items-center justify-center gap-2 py-2.5 rounded-xl text-sm font-semibold transition-all duration-200 cursor-pointer ${
            tab === 'otp'
              ? `bg-white dark:bg-slate-700 ${accentConfig.textAccent} shadow-sm`
              : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-white'
          }`}
        >
          <KeyRound className="w-4 h-4" />
          Email OTP
        </button>
      </div>

      {/* Live Rate Limit / Lockout Countdown Banner */}
      {cooldownInfo.seconds > 0 && (
        <div className="animate-fade-slide mb-5 p-3.5 rounded-2xl border border-amber-200 dark:border-amber-800/80 bg-amber-50/90 dark:bg-amber-950/40 text-amber-800 dark:text-amber-200 text-xs space-y-2">
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-start gap-2">
              <ShieldAlert className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
              <p className="font-medium leading-relaxed">{cooldownInfo.reason}</p>
            </div>
            <span className="inline-flex items-center gap-1 font-mono font-bold px-2 py-0.5 rounded-lg bg-amber-100 dark:bg-amber-900/70 shrink-0">
              <Clock className="w-3 h-3" />
              {formatCountdown(cooldownInfo.seconds)}
            </span>
          </div>

          {tab === 'password' && (
            <button
              type="button"
              onClick={() => switchTab('otp')}
              className="inline-flex items-center gap-1 font-semibold underline underline-offset-2 hover:opacity-80 cursor-pointer"
            >
              Try passwordless Email OTP instead
              <ArrowRight className="w-3 h-3" />
            </button>
          )}
        </div>
      )}

      {/* Password login */}
      {tab === 'password' && (
        <form onSubmit={handlePasswordLogin} className="space-y-4 animate-fade-slide">
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label
                htmlFor="login-email"
                className="block text-sm font-semibold text-slate-700 dark:text-slate-300"
              >
                Email Address
              </label>
              {email && (
                <button
                  type="button"
                  onClick={() => {
                    setEmail('');
                    localStorage.removeItem('rememberedEmail');
                  }}
                  className="text-xs text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 inline-flex items-center gap-0.5 cursor-pointer"
                >
                  <X className="w-3 h-3" /> Clear
                </button>
              )}
            </div>

            <div className="relative">
              <Mail className="w-4 h-4 text-slate-400 absolute left-4 top-1/2 -translate-y-1/2" />
              <input
                id="login-email"
                type="email"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  if (errors.email) setErrors((prev) => ({ ...prev, email: '' }));
                }}
                placeholder="you@example.com"
                autoComplete="email"
                className={inputClass(errors.email)}
              />
              {emailValid && (
                <CheckCircle2 className="w-4 h-4 text-emerald-500 absolute right-3.5 top-1/2 -translate-y-1/2 animate-pop-in" />
              )}
            </div>

            {errors.email && (
              <p className="text-xs text-rose-500 font-medium">{errors.email}</p>
            )}
          </div>

          <PasswordInput
            id="login-password"
            value={password}
            onChange={(e) => {
              setPassword(e.target.value);
              if (errors.password) setErrors((prev) => ({ ...prev, password: '' }));
            }}
            error={errors.password}
          />

          <div className="flex items-center justify-between gap-2 pt-0.5">
            <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-600 dark:text-slate-400 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={rememberEmail}
                onChange={toggleRememberEmail}
                className="w-3.5 h-3.5 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 cursor-pointer"
              />
              Remember email
            </label>

            <Link
              to="/forgot-password"
              state={{ email: emailValid ? email : undefined }}
              className={`text-sm font-semibold ${accentConfig.textAccent} ${accentConfig.hoverTextAccent} transition-colors`}
            >
              Forgot Password?
            </Link>
          </div>

          <button type="submit" disabled={loading} className={submitButtonClass}>
            {loading ? (
              <>
                <Loader2 className="w-5 h-5 animate-spin" />
                Signing in...
              </>
            ) : (
              'Sign In'
            )}
          </button>
        </form>
      )}

      {/* Send login OTP */}
      {tab === 'otp' && !otpSent && (
        <form onSubmit={handleSendLoginOtp} className="space-y-5 animate-fade-slide">
          <div className="space-y-1.5">
            <label
              htmlFor="otp-email"
              className="block text-sm font-semibold text-slate-700 dark:text-slate-300"
            >
              Email Address
            </label>

            <div className="relative">
              <Mail className="w-4 h-4 text-slate-400 absolute left-4 top-1/2 -translate-y-1/2" />
              <input
                id="otp-email"
                type="email"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  if (errors.email) setErrors((prev) => ({ ...prev, email: '' }));
                }}
                placeholder="you@example.com"
                autoComplete="email"
                className={inputClass(errors.email)}
              />
              {emailValid && (
                <CheckCircle2 className="w-4 h-4 text-emerald-500 absolute right-3.5 top-1/2 -translate-y-1/2 animate-pop-in" />
              )}
            </div>

            {errors.email && (
              <p className="text-xs text-rose-500 font-medium">{errors.email}</p>
            )}
          </div>

          <button type="submit" disabled={loading} className={submitButtonClass}>
            {loading ? (
              <>
                <Loader2 className="w-5 h-5 animate-spin" />
                Sending OTP...
              </>
            ) : (
              'Send Login OTP'
            )}
          </button>
        </form>
      )}

      {/* Verify login OTP */}
      {tab === 'otp' && otpSent && (
        <form onSubmit={handleVerifyLoginOtp} className="space-y-5 animate-fade-slide">
          <div className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200/80 dark:border-slate-700/80 text-center">
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Enter the 6-digit OTP sent to
            </p>
            <strong className="block text-sm mt-0.5 text-slate-900 dark:text-white break-all">
              {email}
            </strong>
          </div>

          <OtpInput
            value={otp}
            onChange={(val) => {
              setOtp(val);
              if (otpError) setOtpError(false);
            }}
            onResend={handleResendOtp}
            resending={resending}
            hasError={otpError}
          />

          <button type="submit" disabled={loading} className={submitButtonClass}>
            {loading ? (
              <>
                <Loader2 className="w-5 h-5 animate-spin" />
                Verifying...
              </>
            ) : (
              'Verify & Sign In'
            )}
          </button>

          <button
            type="button"
            onClick={() => {
              setOtpSent(false);
              setOtp('');
              setOtpError(false);
            }}
            className={`w-full text-sm font-medium text-slate-500 ${accentConfig.hoverTextAccent} transition-colors cursor-pointer`}
          >
            Change email address
          </button>
        </form>
      )}

      {/* Registration link */}
      <div className="mt-7 pt-5 border-t border-slate-100 dark:border-slate-800">
        <p className="text-center text-sm text-slate-600 dark:text-slate-400">
          Don't have an account?{' '}
          <Link
            to="/register"
            className={`font-bold ${accentConfig.textAccent} ${accentConfig.hoverTextAccent} transition-colors`}
          >
            Create account
          </Link>
        </p>
      </div>
    </AuthCard>
  );
};

export default Login;
