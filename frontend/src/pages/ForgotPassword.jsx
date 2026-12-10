import { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import toast from 'react-hot-toast';
import { Mail, Loader2, ArrowLeft, CheckCircle2 } from 'lucide-react';
import api from '../services/api';
import { useTheme } from '../context/ThemeContext';
import AuthCard from '../components/AuthCard';
import OtpInput from '../components/OtpInput';
import PasswordInput from '../components/PasswordInput';

const ForgotPassword = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const { accentConfig } = useTheme();

  const [step, setStep] = useState(1); // 1: Email, 2: OTP + New Password
  const [email, setEmail] = useState(
    () => location.state?.email || localStorage.getItem('rememberedEmail') || ''
  );
  const [otp, setOtp] = useState('');
  const [otpError, setOtpError] = useState(false);
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [resending, setResending] = useState(false);
  const [shakeKey, setShakeKey] = useState(0);

  const isEmailValid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());

  const handleSendOtp = async (e) => {
    e.preventDefault();
    if (!isEmailValid) {
      setShakeKey((k) => k + 1);
      toast.error('Please enter a valid email');
      return;
    }

    setLoading(true);
    try {
      await api.post('/auth/forgot-password', { email });
      toast.success('Reset OTP sent to your email');
      setOtp('');
      setOtpError(false);
      setStep(2);
    } catch (err) {
      setShakeKey((k) => k + 1);
      toast.error(err.response?.data?.message || 'Failed to send reset OTP');
    } finally {
      setLoading(false);
    }
  };

  const handleResetPassword = async (e) => {
    e.preventDefault();
    if (otp.length !== 6) {
      setOtpError(true);
      setShakeKey((k) => k + 1);
      toast.error('Please enter the 6-digit OTP');
      return;
    }
    if (newPassword.length < 8) {
      setShakeKey((k) => k + 1);
      toast.error('Password must be at least 8 characters');
      return;
    }
    if (newPassword !== confirmPassword) {
      setShakeKey((k) => k + 1);
      toast.error('Passwords do not match');
      return;
    }

    setLoading(true);
    setOtpError(false);
    try {
      await api.post('/auth/reset-password', { email, otp, newPassword });
      localStorage.setItem('rememberedEmail', email.trim());
      toast.success('Password reset successful! Please sign in.');
      navigate('/login', { state: { email: email.trim() } });
    } catch (err) {
      setOtpError(true);
      setShakeKey((k) => k + 1);
      toast.error(err.response?.data?.message || 'Password reset failed');
    } finally {
      setLoading(false);
    }
  };

  const handleResend = async () => {
    setResending(true);
    try {
      await api.post('/auth/resend-otp', { email, purpose: 'reset-password' });
      setOtpError(false);
      toast.success('New OTP sent!');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to resend OTP');
    } finally {
      setResending(false);
    }
  };

  const submitBtnClass = `w-full py-3 px-4 bg-gradient-to-r ${accentConfig.gradientBtn} active:scale-[0.98] text-white text-sm font-semibold rounded-xl shadow-md transition-all flex items-center justify-center gap-2 disabled:opacity-60 cursor-pointer`;

  return (
    <AuthCard
      title="Reset Password"
      subtitle={
        step === 1
          ? 'Enter your email to receive a reset OTP'
          : 'Enter the OTP and set your new password'
      }
      shakeKey={shakeKey}
    >
      {/* Interactive 2-step indicator */}
      <div className="flex items-center justify-center gap-2 mb-6">
        <span
          className={`px-3 py-1 rounded-full text-xs font-semibold transition ${
            step === 1
              ? `${accentConfig.badgeBg}`
              : 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400'
          }`}
        >
          1. Request OTP
        </span>
        <div className="w-8 h-0.5 bg-slate-200 dark:bg-slate-700" />
        <span
          className={`px-3 py-1 rounded-full text-xs font-semibold transition ${
            step === 2
              ? `${accentConfig.badgeBg}`
              : 'bg-slate-100 dark:bg-slate-800 text-slate-400'
          }`}
        >
          2. New Password
        </span>
      </div>

      {step === 1 ? (
        <form onSubmit={handleSendOtp} className="space-y-4 animate-fade-slide">
          <div className="space-y-1.5">
            <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300">
              Email Address
            </label>
            <div className="relative">
              <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className={`w-full pl-10 pr-9 py-2.5 text-sm border border-slate-300 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 placeholder-slate-400 focus:outline-none focus:ring-3 ${accentConfig.ringFocus}`}
              />
              {isEmailValid && (
                <CheckCircle2 className="w-4 h-4 text-emerald-500 absolute right-3 top-1/2 -translate-y-1/2 animate-pop-in" />
              )}
            </div>
          </div>

          <button type="submit" disabled={loading} className={submitBtnClass}>
            {loading && <Loader2 className="w-4 h-4 animate-spin" />}
            {loading ? 'Sending OTP...' : 'Send Reset OTP'}
          </button>
        </form>
      ) : (
        <form onSubmit={handleResetPassword} className="space-y-4 animate-fade-slide">
          <div className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200/80 dark:border-slate-700/80 text-center">
            <p className="text-xs text-slate-500 dark:text-slate-400">Resetting password for</p>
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
            onResend={handleResend}
            resending={resending}
            hasError={otpError}
          />

          <PasswordInput
            id="reset-new-password"
            label="New Password"
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            placeholder="Minimum 8 characters"
            showStrength
            allowGenerate
            onGenerate={(pwd) => {
              setNewPassword(pwd);
              setConfirmPassword(pwd);
            }}
            autoComplete="new-password"
          />

          <PasswordInput
            id="reset-confirm-password"
            label="Confirm New Password"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            placeholder="Re-enter new password"
            matchWith={newPassword}
            autoComplete="new-password"
          />

          <button type="submit" disabled={loading} className={submitBtnClass}>
            {loading && <Loader2 className="w-4 h-4 animate-spin" />}
            {loading ? 'Resetting...' : 'Reset Password'}
          </button>

          <button
            type="button"
            onClick={() => {
              setStep(1);
              setOtp('');
              setOtpError(false);
            }}
            className={`w-full text-xs font-medium text-slate-500 ${accentConfig.hoverTextAccent} transition cursor-pointer`}
          >
            Use a different email
          </button>
        </form>
      )}

      <div className="mt-6 text-center">
        <Link
          to="/login"
          className={`inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 dark:text-slate-400 ${accentConfig.hoverTextAccent}`}
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Sign In
        </Link>
      </div>
    </AuthCard>
  );
};

export default ForgotPassword;
