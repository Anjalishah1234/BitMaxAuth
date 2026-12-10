import { useState } from 'react';
import toast from 'react-hot-toast';
import {
  Eye,
  EyeOff,
  Check,
  Wand2,
  AlertTriangle,
  CheckCircle2,
  XCircle,
} from 'lucide-react';
import { useTheme } from '../context/ThemeContext';

const PASSWORD_RULES = [
  { id: 'len', label: '8+ chars', test: (p) => p.length >= 8 },
  { id: 'upper', label: 'Uppercase', test: (p) => /[A-Z]/.test(p) },
  { id: 'num', label: 'Number', test: (p) => /[0-9]/.test(p) },
  { id: 'sym', label: 'Symbol', test: (p) => /[^A-Za-z0-9]/.test(p) },
];

const getStrength = (password) => {
  const score = PASSWORD_RULES.reduce((acc, r) => acc + (r.test(password) ? 1 : 0), 0);

  if (score <= 1) return { score: 1, label: 'Weak', color: 'bg-rose-500', text: 'text-rose-500' };
  if (score === 2) return { score: 2, label: 'Fair', color: 'bg-amber-500', text: 'text-amber-500' };
  if (score === 3) return { score: 3, label: 'Good', color: 'bg-sky-500', text: 'text-sky-500' };
  return { score: 4, label: 'Strong', color: 'bg-emerald-500', text: 'text-emerald-500' };
};

const generateStrongPassword = () => {
  const upper = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
  const lower = 'abcdefghijkmnopqrstuvwxyz';
  const nums = '23456789';
  const syms = '!@#$%^&*_-+=';
  const all = upper + lower + nums + syms;

  const pick = (chars) => {
    const arr = new Uint32Array(1);
    window.crypto.getRandomValues(arr);
    return chars[arr[0] % chars.length];
  };

  const required = [pick(upper), pick(lower), pick(nums), pick(syms)];
  const rest = Array.from({ length: 10 }, () => pick(all));
  const combined = [...required, ...rest];

  // Fisher-Yates shuffle
  for (let i = combined.length - 1; i > 0; i--) {
    const arr = new Uint32Array(1);
    window.crypto.getRandomValues(arr);
    const j = arr[0] % (i + 1);
    [combined[i], combined[j]] = [combined[j], combined[i]];
  }

  return combined.join('');
};

const PasswordInput = ({
  id,
  label = 'Password',
  value,
  onChange,
  placeholder = 'Enter your password',
  error,
  showStrength = false,
  allowGenerate = false,
  onGenerate,
  matchWith,
  autoComplete = 'current-password',
}) => {
  const { accentConfig } = useTheme();
  const [show, setShow] = useState(false);
  const [capsLock, setCapsLock] = useState(false);
  const strength = showStrength && value ? getStrength(value) : null;

  const checkCapsLock = (e) => {
    if (typeof e.getModifierState === 'function') {
      setCapsLock(e.getModifierState('CapsLock'));
    }
  };

  const handleGenerate = async () => {
    const generated = generateStrongPassword();
    setShow(true);
    if (onGenerate) {
      onGenerate(generated);
    } else if (onChange) {
      onChange({ target: { value: generated } });
    }
    try {
      await navigator.clipboard.writeText(generated);
      toast.success('Strong password generated & copied!');
    } catch {
      toast.success('Strong password generated!');
    }
  };

  const hasMatchCheck = matchWith !== undefined && value.length > 0;
  const isMatching = hasMatchCheck && value === matchWith;

  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between gap-2">
        <label
          htmlFor={id}
          className="block text-sm font-semibold text-slate-700 dark:text-slate-300"
        >
          {label}
        </label>

        {allowGenerate && (
          <button
            type="button"
            onClick={handleGenerate}
            className={`inline-flex items-center gap-1 text-xs font-semibold px-2 py-0.5 rounded-lg border transition cursor-pointer ${accentConfig.softBg} ${accentConfig.softHover} ${accentConfig.textAccent}`}
            title="Generate a strong random password"
          >
            <Wand2 className="w-3 h-3" />
            Generate
          </button>
        )}
      </div>

      <div className="relative">
        <input
          id={id}
          type={show ? 'text' : 'password'}
          value={value}
          onChange={onChange}
          onKeyDown={checkCapsLock}
          onKeyUp={checkCapsLock}
          onBlur={() => setCapsLock(false)}
          placeholder={placeholder}
          autoComplete={autoComplete}
          className={`w-full px-3.5 py-2.5 pr-20 text-sm border rounded-xl bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 placeholder-slate-400 focus:outline-none focus:ring-3 transition ${
            error
              ? 'border-rose-400 focus:ring-rose-100 dark:focus:ring-rose-950'
              : `border-slate-300 dark:border-slate-700 ${accentConfig.ringFocus}`
          }`}
        />

        <div className="absolute right-2.5 top-1/2 -translate-y-1/2 flex items-center gap-1.5">
          {capsLock && (
            <span
              title="Caps Lock is ON"
              className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-amber-100 dark:bg-amber-950 text-amber-700 dark:text-amber-300 text-[10px] font-bold animate-pop-in"
            >
              <AlertTriangle className="w-3 h-3" />
              CAPS
            </span>
          )}

          <button
            type="button"
            onClick={() => setShow((prev) => !prev)}
            className="p-1 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 transition cursor-pointer"
            aria-label={show ? 'Hide password' : 'Show password'}
          >
            {show ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {/* Live strength bars & interactive rule pills */}
      {strength && (
        <div className="space-y-2 pt-1 animate-fade-slide">
          <div className="flex items-center gap-1.5">
            {[1, 2, 3, 4].map((seg) => (
              <div
                key={seg}
                className={`h-1.5 flex-1 rounded-full transition-all duration-300 ${
                  seg <= strength.score
                    ? strength.color
                    : 'bg-slate-200 dark:bg-slate-700'
                }`}
              />
            ))}
            <span className={`text-xs font-semibold ml-1 ${strength.text}`}>
              {strength.label}
            </span>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {PASSWORD_RULES.map((rule) => {
              const passed = rule.test(value);
              return (
                <span
                  key={rule.id}
                  className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-medium border transition-all duration-200 ${
                    passed
                      ? 'bg-emerald-50 dark:bg-emerald-950/60 border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300'
                      : 'bg-slate-50 dark:bg-slate-800/70 border-slate-200 dark:border-slate-700 text-slate-400 dark:text-slate-500'
                  }`}
                >
                  <Check className={`w-3 h-3 ${passed ? 'opacity-100' : 'opacity-30'}`} />
                  {rule.label}
                </span>
              );
            })}
          </div>
        </div>
      )}

      {/* Live confirm-password match indicator */}
      {hasMatchCheck && (
        <p
          className={`inline-flex items-center gap-1.5 text-xs font-medium animate-fade-slide ${
            isMatching
              ? 'text-emerald-600 dark:text-emerald-400'
              : 'text-amber-600 dark:text-amber-400'
          }`}
        >
          {isMatching ? (
            <>
              <CheckCircle2 className="w-3.5 h-3.5" />
              Passwords match
            </>
          ) : (
            <>
              <XCircle className="w-3.5 h-3.5" />
              Passwords do not match yet
            </>
          )}
        </p>
      )}

      {error && <p className="text-xs text-rose-500 font-medium">{error}</p>}
    </div>
  );
};

export default PasswordInput;
