import { useState } from 'react';
import { Eye, EyeOff } from 'lucide-react';

const getStrength = (password) => {
  let score = 0;
  if (password.length >= 8) score++;
  if (/[A-Z]/.test(password)) score++;
  if (/[0-9]/.test(password)) score++;
  if (/[^A-Za-z0-9]/.test(password)) score++;

  if (score <= 1) return { label: 'Weak', color: 'bg-red-500', width: 'w-1/4' };
  if (score === 2) return { label: 'Fair', color: 'bg-amber-500', width: 'w-2/4' };
  if (score === 3) return { label: 'Good', color: 'bg-blue-500', width: 'w-3/4' };
  return { label: 'Strong', color: 'bg-emerald-500', width: 'w-full' };
};

const PasswordInput = ({
  label = 'Password',
  value,
  onChange,
  placeholder = 'Enter your password',
  error,
  showStrength = false,
}) => {
  const [show, setShow] = useState(false);
  const strength = showStrength && value ? getStrength(value) : null;

  return (
    <div className="space-y-1.5">
      <label className="block text-sm font-medium text-slate-700 dark:text-slate-300">{label}</label>
      <div className="relative">
        <input
          type={show ? 'text' : 'password'}
          value={value}
          onChange={onChange}
          placeholder={placeholder}
          className={`w-full px-3.5 py-2.5 pr-10 text-sm border rounded-xl bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 placeholder-slate-400 focus:outline-none focus:ring-2 transition ${
            error
              ? 'border-red-400 focus:ring-red-200 dark:focus:ring-red-900'
              : 'border-slate-300 dark:border-slate-700 focus:ring-indigo-200 dark:focus:ring-indigo-900 focus:border-indigo-500'
          }`}
        />
        <button
          type="button"
          onClick={() => setShow((prev) => !prev)}
          className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
          aria-label="Toggle password visibility"
        >
          {show ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
        </button>
      </div>

      {strength && (
        <div className="space-y-1 pt-1">
          <div className="h-1.5 w-full bg-slate-200 dark:bg-slate-700 rounded-full overflow-hidden">
            <div className={`h-full ${strength.color} ${strength.width} transition-all duration-300`} />
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Strength: <span className="font-medium text-slate-700 dark:text-slate-200">{strength.label}</span>
          </p>
        </div>
      )}

      {error && <p className="text-xs text-red-500">{error}</p>}
    </div>
  );
};

export default PasswordInput;
