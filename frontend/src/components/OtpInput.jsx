import { useState, useRef, useEffect } from 'react';

const OtpInput = ({
  length = 6,
  value = '',
  onChange,
  onResend,
  resending = false,
  expirySeconds = 300,
  cooldownSeconds = 60,
}) => {
  const [digits, setDigits] = useState(Array(length).fill(''));
  const [timeLeft, setTimeLeft] = useState(expirySeconds);
  const [resendCooldown, setResendCooldown] = useState(cooldownSeconds);
  const inputRefs = useRef([]);

  useEffect(() => {
    const arr = value.split('').slice(0, length);
    setDigits([...arr, ...Array(length - arr.length).fill('')]);
  }, [value, length]);

  // Live expiry countdown
  useEffect(() => {
    if (timeLeft <= 0) return;
    const timer = setInterval(() => setTimeLeft((prev) => prev - 1), 1000);
    return () => clearInterval(timer);
  }, [timeLeft]);

  // Resend cooldown timer
  useEffect(() => {
    if (resendCooldown <= 0) return;
    const timer = setInterval(() => setResendCooldown((prev) => prev - 1), 1000);
    return () => clearInterval(timer);
  }, [resendCooldown]);

  const formatTime = (sec) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${m}:${s < 10 ? '0' : ''}${s}`;
  };

  const handleChange = (index, val) => {
    if (!/^\d*$/.test(val)) return;
    const next = [...digits];
    next[index] = val.slice(-1);
    setDigits(next);
    onChange(next.join(''));

    if (val && index < length - 1) {
      inputRefs.current[index + 1]?.focus();
    }
  };

  const handleKeyDown = (index, e) => {
    if (e.key === 'Backspace' && !digits[index] && index > 0) {
      inputRefs.current[index - 1]?.focus();
    }
  };

  const handlePaste = (e) => {
    e.preventDefault();
    const pasted = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, length);
    if (!pasted) return;
    const next = pasted.split('');
    const filled = [...next, ...Array(length - next.length).fill('')];
    setDigits(filled);
    onChange(filled.join(''));
    const focusIndex = Math.min(pasted.length, length - 1);
    inputRefs.current[focusIndex]?.focus();
  };

  const handleResendClick = async () => {
    if (resendCooldown > 0 || resending) return;
    await onResend();
    setTimeLeft(expirySeconds);
    setResendCooldown(cooldownSeconds);
  };

  return (
    <div className="space-y-4">
      <div className="flex justify-between gap-2" onPaste={handlePaste}>
        {digits.map((digit, idx) => (
          <input
            key={idx}
            ref={(el) => (inputRefs.current[idx] = el)}
            type="text"
            inputMode="numeric"
            maxLength={1}
            value={digit}
            onChange={(e) => handleChange(idx, e.target.value)}
            onKeyDown={(e) => handleKeyDown(idx, e)}
            className="w-11 h-12 sm:w-12 sm:h-13 text-center text-lg font-semibold border border-slate-300 dark:border-slate-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
          />
        ))}
      </div>

      <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
        <span>
          {timeLeft > 0 ? (
            <>Expires in <strong className="text-slate-700 dark:text-slate-200">{formatTime(timeLeft)}</strong></>
          ) : (
            <span className="text-red-500 font-medium">OTP expired</span>
          )}
        </span>

        <button
          type="button"
          onClick={handleResendClick}
          disabled={resendCooldown > 0 || resending}
          className="font-medium text-indigo-600 dark:text-indigo-400 hover:text-indigo-700 disabled:text-slate-400 dark:disabled:text-slate-600 disabled:cursor-not-allowed transition"
        >
          {resending
            ? 'Sending...'
            : resendCooldown > 0
            ? `Resend in ${resendCooldown}s`
            : 'Resend OTP'}
        </button>
      </div>
    </div>
  );
};

export default OtpInput;
