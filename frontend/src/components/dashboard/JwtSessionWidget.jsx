import { useState, useEffect, useMemo } from 'react';
import toast from 'react-hot-toast';
import { KeyRound, RefreshCw, Copy, Check, Clock, ShieldCheck } from 'lucide-react';
import api from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';

const decodeJwtPayload = (token) => {
  if (!token || typeof token !== 'string') return null;
  try {
    const parts = token.split('.');
    if (parts.length < 2) return null;
    const base64 = parts[1].replace(/-/g, '+').replace(/_/g, '/');
    const padded = base64 + '='.repeat((4 - (base64.length % 4)) % 4);
    const json = atob(padded);
    return JSON.parse(json);
  } catch {
    return null;
  }
};

const formatDuration = (sec) => {
  if (sec <= 0) return 'Expired';
  const hrs = Math.floor(sec / 3600);
  const mins = Math.floor((sec % 3600) / 60);
  const secs = sec % 60;
  if (hrs > 0) return `${hrs}h ${mins}m`;
  return `${mins}m ${secs < 10 ? '0' : ''}${secs}s`;
};

const JwtSessionWidget = () => {
  const { fetchProfile } = useAuth();
  const { accentConfig, privacyMode } = useTheme();
  const [token, setToken] = useState(() => localStorage.getItem('accessToken') || '');
  const [nowSec, setNowSec] = useState(() => Math.floor(Date.now() / 1000));
  const [refreshing, setRefreshing] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    const timer = setInterval(() => {
      setNowSec(Math.floor(Date.now() / 1000));
      const latest = localStorage.getItem('accessToken') || '';
      setToken((prev) => (prev !== latest ? latest : prev));
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  const payload = useMemo(() => decodeJwtPayload(token), [token]);
  const iat = payload?.iat || null;
  const exp = payload?.exp || null;
  const sub = payload?.userId || payload?.id || payload?.sub || '—';

  const remainingSec = exp ? Math.max(0, exp - nowSec) : 0;
  const totalSec = exp && iat ? Math.max(1, exp - iat) : 900;
  const pct = exp ? Math.max(0, Math.min(100, Math.round((remainingSec / totalSec) * 100))) : 0;

  const handleRefreshSession = async () => {
    setRefreshing(true);
    try {
      const res = await api.post('/auth/refresh-token', {});
      if (res.data?.accessToken) {
        localStorage.setItem('accessToken', res.data.accessToken);
        setToken(res.data.accessToken);
        toast.success('Access token rotated successfully!');
      } else {
        await fetchProfile();
        toast.success('Session verified!');
      }
    } catch {
      // Fallback gracefully if cross-origin refresh cookie isn't present
      const profile = await fetchProfile();
      if (profile) {
        toast.success('Active session verified with server!');
      } else {
        toast.error('Session verification failed');
      }
    } finally {
      setRefreshing(false);
    }
  };

  const handleCopyTokenId = async () => {
    if (!sub || sub === '—') return;
    try {
      await navigator.clipboard.writeText(String(sub));
      setCopied(true);
      toast.success('Session Subject ID copied');
      setTimeout(() => setCopied(false), 1800);
    } catch {
      toast.error('Unable to copy ID');
    }
  };

  return (
    <div className="bg-white/95 dark:bg-slate-900/95 backdrop-blur-xl rounded-3xl border border-slate-200/80 dark:border-slate-800 p-5 sm:p-6 shadow-sm space-y-4">
      <div className="flex items-start justify-between gap-3">
        <div>
          <div className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-slate-400">
            <KeyRound className="w-3.5 h-3.5" />
            Live JWT Session
          </div>
          <h2 className="text-base font-bold text-slate-900 dark:text-white mt-0.5">
            Token Inspector
          </h2>
        </div>

        <button
          type="button"
          onClick={handleRefreshSession}
          disabled={refreshing}
          className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold border transition cursor-pointer disabled:opacity-50 ${accentConfig.softBg} ${accentConfig.softHover} ${accentConfig.textAccent}`}
        >
          <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin' : ''}`} />
          {refreshing ? 'Refreshing' : 'Rotate Token'}
        </button>
      </div>

      {/* Countdown Progress */}
      <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/70 dark:border-slate-700/70 space-y-2.5">
        <div className="flex items-center justify-between text-xs">
          <span className="inline-flex items-center gap-1.5 font-medium text-slate-600 dark:text-slate-300">
            <Clock className="w-3.5 h-3.5 text-indigo-500" />
            Access Token TTL
          </span>
          <span
            className={`font-mono font-bold ${
              remainingSec <= 60
                ? 'text-rose-500'
                : 'text-emerald-600 dark:text-emerald-400'
            }`}
          >
            {exp ? formatDuration(remainingSec) : 'Active'}
          </span>
        </div>

        <div className="h-2 w-full rounded-full bg-slate-200 dark:bg-slate-700 overflow-hidden">
          <div
            className={`h-full rounded-full transition-all duration-1000 ${
              remainingSec <= 60 ? 'bg-rose-500' : accentConfig.progressBar
            }`}
            style={{ width: `${exp ? pct : 100}%` }}
          />
        </div>

        <div className="grid grid-cols-2 gap-2 pt-1 text-[11px] text-slate-500 dark:text-slate-400">
          <div>
            <span className="block opacity-75">Issued</span>
            <span className="font-medium text-slate-700 dark:text-slate-200">
              {iat ? new Date(iat * 1000).toLocaleTimeString() : '—'}
            </span>
          </div>
          <div className="text-right">
            <span className="block opacity-75">Expires</span>
            <span className="font-medium text-slate-700 dark:text-slate-200">
              {exp ? new Date(exp * 1000).toLocaleTimeString() : '—'}
            </span>
          </div>
        </div>
      </div>

      {/* Token Subject / Status */}
      <div className="flex items-center justify-between gap-2 text-xs p-3 rounded-xl bg-slate-50/70 dark:bg-slate-800/40 border border-slate-200/60 dark:border-slate-700/60">
        <div className="flex items-center gap-2 min-w-0">
          <ShieldCheck className="w-4 h-4 text-emerald-500 shrink-0" />
          <span className="text-slate-500 dark:text-slate-400 shrink-0">User ID:</span>
          <span
            className={`font-mono text-slate-800 dark:text-slate-100 truncate ${
              privacyMode ? 'blur-[3px] hover:blur-none transition' : ''
            }`}
          >
            {privacyMode ? `${String(sub).slice(0, 6)}••••••••` : String(sub)}
          </span>
        </div>
        <button
          type="button"
          onClick={handleCopyTokenId}
          className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer shrink-0"
          title="Copy User ID"
        >
          {copied ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
        </button>
      </div>
    </div>
  );
};

export default JwtSessionWidget;
