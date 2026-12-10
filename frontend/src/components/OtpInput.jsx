import { useState, useRef, useEffect } from 'react';
import { CheckCircle2, RotateCcw, Clock } from 'lucide-react';
import { useTheme } from '../context/ThemeContext';

const OtpInput = ({
  length = 6,
  value = '',
  onChange,
  onResend,
  resending = false,
  expirySeconds = 300,
  cooldownSeconds = 60,
  hasError = false,
  autoFocus = true,
}) => {
  const { accentConfig } = useTheme();
  const [timeLeft, setTimeLeft] = useState(expirySeconds);
  const [resendCooldown, setResendCooldown] = useState(cooldownSeconds);
  const inputRefs = useRef([]);

  // Derive digits directly from controlled value to avoid redundant state
  const digits = Array.from({ length }, (_, idx) => value[idx] || '');
  const isComplete = value.replace(/\D/g, '').length === length;

  useEffect(() => {
    if (autoFocus) {
      inputRefs.current[0]?.focus();
    }
  }, [autoFocus]);

  // Live expiry countdown
  useEffect(() => {
    if (timeLeft <= 0) return;
    const timer = setInterval(() => setTimeLeft((prev) => Math.max(0, prev - 1)), 1000);
    return () => clearInterval(timer);
  }, [timeLeft]);

  // Resend cooldown timer
  useEffect(() => {
    if (resendCooldown <= 0) return;
    const timer = setInterval(() => setResendCooldown((prev) => Math.max(0, prev - 1)), 1000);
    return () => clearInterval(timer);
  }, [resendCooldown]);

  const formatTime = (sec) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${m}:${s < 10 ? '0' : ''}${s}`;
  };

  const handleChange = (index, val) => {
    const clean = val.replace(/\D/g, '');
    if (!clean && val !== '') return;

    // Handle full-code autofill (e.g. mobile SMS one-time-code)
    if (clean.length >= length) {
      const pasted = clean.slice(0, length);
      onChange(pasted);
      inputRefs.current[length - 1]?.focus();
      return;
    }

    const next = [...digits];
    const current = digits[index];
    const nextDigit =
      clean.length === 2 && current && clean.startsWith(current)
        ? clean[1]
        : clean.length === 2 && current && clean.endsWith(current)
        ? clean[0]
        : clean.slice(-1);
    next[index] = nextDigit;
    onChange(next.join(''));

    if (nextDigit && index < length - 1) {
      inputRefs.current[index + 1]?.focus();
    }
  };

  const handleKeyDown = (index, e) => {
    if (e.key === 'Backspace') {
      if (digits[index]) {
        const next = [...digits];
        next[index] = '';
        onChange(next.join(''));
      } else if (index > 0) {
        const next = [...digits];
        next[index - 1] = '';
        onChange(next.join(''));
        inputRefs.current[index - 1]?.focus();
      }
      e.preventDefault();
    } else if (e.key === 'ArrowLeft' && index > 0) {
      e.preventDefault();
      inputRefs.current[index - 1]?.focus();
    } else if (e.key === 'ArrowRight' && index < length - 1) {
      e.preventDefault();
      inputRefs.current[index + 1]?.focus();
    } else if (e.key === 'Home') {
      e.preventDefault();
      inputRefs.current[0]?.focus();
    } else if (e.key === 'End') {
      e.preventDefault();
      inputRefs.current[length - 1]?.focus();
    }
  };

  const handlePaste = (e) => {
    e.preventDefault();
    const pasted = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, length);
    if (!pasted) return;
    onChange(pasted);
    const focusIndex = Math.min(pasted.length, length - 1);
    inputRefs.current[focusIndex]?.focus();
  };

  const handleClear = () => {
    onChange('');
    inputRefs.current[0]?.focus();
  };

  const handleResendClick = async () => {
    if (resendCooldown > 0 || resending) return;
    await onResend();
    setTimeLeft(expirySeconds);
    setResendCooldown(cooldownSeconds);
    inputRefs.current[0]?.focus();
  };

  const progressPct = Math.max(0, Math.min(100, (timeLeft / expirySeconds) * 100));
  const barColor =
    timeLeft <= 60
      ? 'bg-rose-500'
      : timeLeft <= 120
      ? 'bg-amber-500'
      : accentConfig.progressBar;

  return (
    <div className="space-y-3.5">
      <div className="flex justify-between gap-2" onPaste={handlePaste}>
        {digits.map((digit, idx) => (
          <input
            key={idx}
            ref={(el) => {
              inputRefs.current[idx] = el;
            }}
            type="text"
            inputMode="numeric"
            autoComplete={idx === 0 ? 'one-time-code' : 'off'}
            aria-label={`OTP digit ${idx + 1}`}
            maxLength={length}
            value={digit}
            onChange={(e) => handleChange(idx, e.target.value)}
            onKeyDown={(e) => handleKeyDown(idx, e)}
            onFocus={(e) => e.target.select()}
            className={`w-11 h-12 sm:w-12 sm:h-13 text-center text-lg font-bold rounded-xl border transition-all duration-150 focus:outline-none focus:ring-3 ${
              hasError
                ? 'border-rose-400 dark:border-rose-600 bg-rose-50/50 dark:bg-rose-950/30 text-rose-600 dark:text-rose-300 focus:ring-rose-200 dark:focus:ring-rose-900'
                : digit
                ? 'border-indigo-400 dark:border-indigo-500 bg-indigo-50/40 dark:bg-indigo-950/40 text-slate-900 dark:text-white scale-[1.03] shadow-xs focus:ring-indigo-200 dark:focus:ring-indigo-900'
                : `border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white ${accentConfig.ringFocus}`
            }`}
          />
        ))}
      </div>

      {/* Live Expiry Progress Bar */}
      <div className="h-1.5 w-full bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
        <div
          className={`h-full transition-all duration-1000 ease-linear rounded-full ${barColor}`}
          style={{ width: `${progressPct}%` }}
        />
      </div>

      <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
        <span className="inline-flex items-center gap-1.5">
          {isComplete ? (
            <span className="inline-flex items-center gap-1 text-emerald-600 dark:text-emerald-400 font-semibold animate-pop-in">
              <CheckCircle2 className="w-3.5 h-3.5" />
              Ready to verify
            </span>
          ) : timeLeft > 0 ? (
            <>
              <Clock className="w-3.5 h-3.5 opacity-75" />
              Expires in{' '}
              <strong
                className={
                  timeLeft <= 60
                    ? 'text-rose-500 dark:text-rose-400'
                    : 'text-slate-700 dark:text-slate-200'
                }
              >
                {formatTime(timeLeft)}
              </strong>
            </>
          ) : (
            <span className="text-rose-500 font-semibold">OTP expired — resend below</span>
          )}
        </span>

        <div className="flex items-center gap-3">
          {value.length > 0 && (
            <button
              type="button"
              onClick={handleClear}
              className="inline-flex items-center gap-1 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 transition cursor-pointer"
              title="Clear OTP digits"
            >
              <RotateCcw className="w-3 h-3" />
              Clear
            </button>
          )}

          <button
            type="button"
            onClick={handleResendClick}
            disabled={resendCooldown > 0 || resending}
            className={`font-semibold ${accentConfig.textAccent} ${accentConfig.hoverTextAccent} disabled:text-slate-400 dark:disabled:text-slate-600 disabled:cursor-not-allowed transition cursor-pointer`}
          >
            {resending
              ? 'Sending...'
              : resendCooldown > 0
              ? `Resend in ${resendCooldown}s`
              : 'Resend OTP'}
          </button>
        </div>
      </div>
    </div>
  );
};

export default OtpInput;
