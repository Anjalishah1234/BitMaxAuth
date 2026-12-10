import { useState } from 'react';
import { Sparkles, Copy, Check } from 'lucide-react';
import toast from 'react-hot-toast';
import PasswordInput from '../PasswordInput';
import { useTheme } from '../../context/ThemeContext';

const PasswordSandboxWidget = ({ onGoToChangePassword }) => {
  const { accentConfig } = useTheme();
  const [samplePwd, setSamplePwd] = useState('');
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    if (!samplePwd) return;
    try {
      await navigator.clipboard.writeText(samplePwd);
      setCopied(true);
      toast.success('Password copied to clipboard');
      setTimeout(() => setCopied(false), 1800);
    } catch {
      toast.error('Failed to copy password');
    }
  };

  return (
    <div className="bg-white/95 dark:bg-slate-900/95 backdrop-blur-xl rounded-3xl border border-slate-200/80 dark:border-slate-800 p-5 sm:p-6 shadow-sm space-y-4">
      <div className="flex items-start justify-between gap-2">
        <div>
          <div className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-slate-400">
            <Sparkles className="w-3.5 h-3.5" />
            Security Lab
          </div>
          <h2 className="text-base font-bold text-slate-900 dark:text-white mt-0.5">
            Password Strength Tester
          </h2>
        </div>

        {samplePwd && (
          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl text-xs font-semibold border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 transition cursor-pointer"
          >
            {copied ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
            {copied ? 'Copied' : 'Copy'}
          </button>
        )}
      </div>

      <PasswordInput
        id="dashboard-pwd-lab"
        label="Test or Generate a Password"
        value={samplePwd}
        onChange={(e) => setSamplePwd(e.target.value)}
        onGenerate={(pwd) => setSamplePwd(pwd)}
        placeholder="Type any password or click Generate..."
        showStrength
        allowGenerate
        autoComplete="off"
      />

      <button
        type="button"
        onClick={onGoToChangePassword}
        className={`w-full py-2 px-3 rounded-xl text-xs font-semibold border transition cursor-pointer ${accentConfig.softBg} ${accentConfig.softHover} ${accentConfig.textAccent}`}
      >
        Apply to Account Password →
      </button>
    </div>
  );
};

export default PasswordSandboxWidget;
