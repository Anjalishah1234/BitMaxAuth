import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import {
  User,
  Mail,
  Phone,
  Loader2,
  CheckCircle2,
  ArrowLeft,
  PartyPopper,
  ArrowRight,
} from 'lucide-react';
import api from '../services/api';
import { useTheme } from '../context/ThemeContext';
import AuthCard from '../components/AuthCard';
import OtpInput from '../components/OtpInput';
import PasswordInput from '../components/PasswordInput';

const STEP_LABELS = ['Details', 'Verify', 'Password'];

const Register = () => {
  const { accentConfig } = useTheme();
  const navigate = useNavigate();

  const [step, setStep] = useState(1); // 1: Details, 2: OTP, 3: Set Password
  const [completed, setCompleted] = useState(false);
  const [redirectSecs, setRedirectSecs] = useState(3);

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [otp, setOtp] = useState('');
  const [otpError, setOtpError] = useState(false);
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [resending, setResending] = useState(false);
  const [errors, setErrors] = useState({});
  const [shakeKey, setShakeKey] = useState(0);

  const isNameValid = name.trim().length >= 2;
  const isEmailValid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
  const isPhoneValid = /^\+?[\d\s-]{8,15}$/.test(phone.trim());

  useEffect(() => {
    if (!completed) return;
    if (redirectSecs <= 0) {
      navigate('/login', { state: { email: email.trim() } });
      return;
    }
    const timer = setTimeout(() => setRedirectSecs((s) => s - 1), 1000);
    return () => clearTimeout(timer);
  }, [completed, redirectSecs, navigate, email]);

  const handleRegisterSubmit = async (e) => {
    e.preventDefault();
    const newErrors = {};
    if (!isNameValid) newErrors.name = 'Full name must be at least 2 characters';
    if (!isEmailValid) newErrors.email = 'Valid email is required';
    if (!isPhoneValid) newErrors.phone = 'Valid phone number (8-15 digits) is required';
    setErrors(newErrors);

    if (Object.keys(newErrors).length > 0) {
      setShakeKey((k) => k + 1);
      return;
    }

    setLoading(true);
    try {
      await api.post('/auth/register', { name, email, phone });
      toast.success('OTP sent to your email!');
      setOtp('');
      setOtpError(false);
      setStep(2);
    } catch (err) {
      setShakeKey((k) => k + 1);
      toast.error(err.response?.data?.message || 'Registration failed');
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtp = async (e) => {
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
      await api.post('/auth/verify-otp', { email, otp, purpose: 'register' });
      toast.success('Email verified! Now set your password.');
      setStep(3);
    } catch (err) {
      setOtpError(true);
      setShakeKey((k) => k + 1);
      toast.error(err.response?.data?.message || 'OTP verification failed');
    } finally {
      setLoading(false);
    }
  };

  const handleResendOtp = async () => {
    setResending(true);
    try {
      await api.post('/auth/resend-otp', { email, purpose: 'register' });
      setOtpError(false);
      toast.success('New OTP sent to your email!');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to resend OTP');
    } finally {
      setResending(false);
    }
  };

  const handleSetPassword = async (e) => {
    e.preventDefault();
    const newErrors = {};
    if (password.length < 8) newErrors.password = 'Password must be at least 8 characters';
    if (password !== confirmPassword) newErrors.confirmPassword = 'Passwords do not match';
    setErrors(newErrors);

    if (Object.keys(newErrors).length > 0) {
      setShakeKey((k) => k + 1);
      return;
    }

    setLoading(true);
    try {
      await api.post('/auth/set-password', { email, password });
      localStorage.setItem('rememberedEmail', email.trim());
      toast.success('Account created & verified!');
      setCompleted(true);
    } catch (err) {
      setShakeKey((k) => k + 1);
      toast.error(err.response?.data?.message || 'Failed to set password');
    } finally {
      setLoading(false);
    }
  };

  const submitBtnClass = `w-full py-3 px-4 bg-gradient-to-r ${accentConfig.gradientBtn} active:scale-[0.98] text-white text-sm font-semibold rounded-xl shadow-md transition-all flex items-center justify-center gap-2 disabled:opacity-60 cursor-pointer`;

  return (
    <AuthCard
      title={completed ? 'You Are All Set!' : 'Create Account'}
      subtitle={
        completed
          ? 'Your account has been verified and secured'
          : step === 1
          ? 'Step 1 of 3: Enter your details'
          : step === 2
          ? 'Step 2 of 3: Verify your email'
          : 'Step 3 of 3: Set a strong password'
      }
      shakeKey={shakeKey}
    >
      {/* Interactive Stepper */}
      {!completed && (
        <div className="mb-7">
          <div className="flex items-center justify-between px-2">
            {[1, 2, 3].map((s) => (
              <div key={s} className="flex items-center flex-1 last:flex-none">
                <div className="flex flex-col items-center gap-1">
                  <div
                    className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold transition-all duration-300 ${
                      step > s
                        ? 'bg-emerald-500 text-white shadow-sm'
                        : step === s
                        ? `${accentConfig.solidBtn} text-white ring-4 ring-indigo-100 dark:ring-indigo-950`
                        : 'bg-slate-200 dark:bg-slate-700 text-slate-500 dark:text-slate-400'
                    }`}
                  >
                    {step > s ? <CheckCircle2 className="w-4 h-4" /> : s}
                  </div>
                  <span
                    className={`text-[11px] font-semibold ${
                      step >= s
                        ? 'text-slate-700 dark:text-slate-200'
                        : 'text-slate-400 dark:text-slate-500'
                    }`}
                  >
                    {STEP_LABELS[s - 1]}
                  </span>
                </div>
                {s < 3 && (
                  <div className="flex-1 h-1 mx-2 mb-4 rounded-full bg-slate-200 dark:bg-slate-700 overflow-hidden">
                    <div
                      className={`h-full transition-all duration-500 ${
                        step > s ? 'w-full bg-emerald-500' : 'w-0'
                      }`}
                    />
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {completed ? (
        <div className="text-center space-y-5 animate-pop-in">
          <div className="mx-auto w-16 h-16 rounded-2xl bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 flex items-center justify-center text-emerald-600 dark:text-emerald-400">
            <PartyPopper className="w-8 h-8" />
          </div>

          <div className="space-y-1">
            <p className="text-sm font-medium text-slate-700 dark:text-slate-200">
              Account verified for <strong className="break-all">{email}</strong>
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Redirecting to Sign In in <strong>{redirectSecs}s</strong>...
            </p>
          </div>

          <button
            type="button"
            onClick={() => navigate('/login', { state: { email: email.trim() } })}
            className={submitBtnClass}
          >
            Go to Sign In Now
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      ) : (
        <>
          {step === 1 && (
            <form onSubmit={handleRegisterSubmit} className="space-y-4 animate-fade-slide">
              <div className="space-y-1.5">
                <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300">
                  Full Name
                </label>
                <div className="relative">
                  <User className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => {
                      setName(e.target.value);
                      if (errors.name) setErrors((prev) => ({ ...prev, name: '' }));
                    }}
                    placeholder="John Doe"
                    className={`w-full pl-10 pr-9 py-2.5 text-sm border rounded-xl bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 placeholder-slate-400 focus:outline-none focus:ring-3 transition ${
                      errors.name
                        ? 'border-rose-400 focus:ring-rose-100 dark:focus:ring-rose-950'
                        : `border-slate-300 dark:border-slate-700 ${accentConfig.ringFocus}`
                    }`}
                  />
                  {isNameValid && (
                    <CheckCircle2 className="w-4 h-4 text-emerald-500 absolute right-3 top-1/2 -translate-y-1/2 animate-pop-in" />
                  )}
                </div>
                {errors.name && <p className="text-xs text-rose-500 font-medium">{errors.name}</p>}
              </div>

              <div className="space-y-1.5">
                <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300">
                  Email Address
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => {
                      setEmail(e.target.value);
                      if (errors.email) setErrors((prev) => ({ ...prev, email: '' }));
                    }}
                    placeholder="you@example.com"
                    className={`w-full pl-10 pr-9 py-2.5 text-sm border rounded-xl bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 placeholder-slate-400 focus:outline-none focus:ring-3 transition ${
                      errors.email
                        ? 'border-rose-400 focus:ring-rose-100 dark:focus:ring-rose-950'
                        : `border-slate-300 dark:border-slate-700 ${accentConfig.ringFocus}`
                    }`}
                  />
                  {isEmailValid && (
                    <CheckCircle2 className="w-4 h-4 text-emerald-500 absolute right-3 top-1/2 -translate-y-1/2 animate-pop-in" />
                  )}
                </div>
                {errors.email && <p className="text-xs text-rose-500 font-medium">{errors.email}</p>}
              </div>

              <div className="space-y-1.5">
                <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300">
                  Phone Number
                </label>
                <div className="relative">
                  <Phone className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="tel"
                    value={phone}
                    onChange={(e) => {
                      setPhone(e.target.value);
                      if (errors.phone) setErrors((prev) => ({ ...prev, phone: '' }));
                    }}
                    placeholder="+91 9876543210"
                    className={`w-full pl-10 pr-9 py-2.5 text-sm border rounded-xl bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 placeholder-slate-400 focus:outline-none focus:ring-3 transition ${
                      errors.phone
                        ? 'border-rose-400 focus:ring-rose-100 dark:focus:ring-rose-950'
                        : `border-slate-300 dark:border-slate-700 ${accentConfig.ringFocus}`
                    }`}
                  />
                  {isPhoneValid && (
                    <CheckCircle2 className="w-4 h-4 text-emerald-500 absolute right-3 top-1/2 -translate-y-1/2 animate-pop-in" />
                  )}
                </div>
                {errors.phone && <p className="text-xs text-rose-500 font-medium">{errors.phone}</p>}
              </div>

              <button type="submit" disabled={loading} className={submitBtnClass}>
                {loading && <Loader2 className="w-4 h-4 animate-spin" />}
                {loading ? 'Sending OTP...' : 'Continue & Send OTP'}
              </button>
            </form>
          )}

          {step === 2 && (
            <form onSubmit={handleVerifyOtp} className="space-y-5 animate-fade-slide">
              <div className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200/80 dark:border-slate-700/80 text-center">
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  We sent a 6-digit verification code to
                </p>
                <strong className="text-sm text-slate-800 dark:text-slate-100 break-all">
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

              <button type="submit" disabled={loading} className={submitBtnClass}>
                {loading && <Loader2 className="w-4 h-4 animate-spin" />}
                {loading ? 'Verifying...' : 'Verify Email OTP'}
              </button>

              <button
                type="button"
                onClick={() => {
                  setStep(1);
                  setOtp('');
                  setOtpError(false);
                }}
                className={`w-full inline-flex items-center justify-center gap-1.5 text-xs font-medium text-slate-500 ${accentConfig.hoverTextAccent} transition cursor-pointer`}
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                Edit details or change email
              </button>
            </form>
          )}

          {step === 3 && (
            <form onSubmit={handleSetPassword} className="space-y-4 animate-fade-slide">
              <PasswordInput
                id="reg-password"
                label="Create Password"
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  if (errors.password) setErrors((prev) => ({ ...prev, password: '' }));
                }}
                error={errors.password}
                showStrength
                allowGenerate
                onGenerate={(pwd) => {
                  setPassword(pwd);
                  setConfirmPassword(pwd);
                  setErrors({});
                }}
                autoComplete="new-password"
              />

              <PasswordInput
                id="reg-confirm-password"
                label="Confirm Password"
                value={confirmPassword}
                onChange={(e) => {
                  setConfirmPassword(e.target.value);
                  if (errors.confirmPassword)
                    setErrors((prev) => ({ ...prev, confirmPassword: '' }));
                }}
                placeholder="Re-enter your password"
                error={errors.confirmPassword}
                matchWith={password}
                autoComplete="new-password"
              />

              <button type="submit" disabled={loading} className={submitBtnClass}>
                {loading && <Loader2 className="w-4 h-4 animate-spin" />}
                {loading ? 'Saving...' : 'Complete Registration'}
              </button>
            </form>
          )}

          <p className="text-center text-sm text-slate-600 dark:text-slate-400 mt-6">
            Already have an account?{' '}
            <Link
              to="/login"
              className={`font-semibold ${accentConfig.textAccent} ${accentConfig.hoverTextAccent}`}
            >
              Sign in
            </Link>
          </p>
        </>
      )}
    </AuthCard>
  );
};

export default Register;
