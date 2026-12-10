import { useState, useMemo } from 'react';
import toast from 'react-hot-toast';
import {
  Monitor,
  Smartphone,
  RefreshCw,
  Search,
  Download,
  Copy,
  Check,
  ChevronDown,
  ChevronUp,
  Loader2,
  Shield,
} from 'lucide-react';
import { useTheme } from '../context/ThemeContext';

const getDeviceMeta = (ua = '') => {
  if (!ua || ua === 'Unknown') {
    return { label: 'Unknown Device', isMobile: false };
  }
  const browser = ua.includes('Edg')
    ? 'Edge'
    : ua.includes('Chrome')
    ? 'Chrome'
    : ua.includes('Firefox')
    ? 'Firefox'
    : ua.includes('Safari')
    ? 'Safari'
    : 'Browser';

  const isMobile = /Android|iPhone|iPad|Mobile/i.test(ua);
  const os = ua.includes('Windows')
    ? 'Windows'
    : ua.includes('Android')
    ? 'Android'
    : ua.includes('iPhone') || ua.includes('iPad')
    ? 'iOS'
    : ua.includes('Mac')
    ? 'macOS'
    : ua.includes('Linux')
    ? 'Linux'
    : 'Device';

  return { label: `${browser} on ${os}`, isMobile };
};

const formatRelativeTime = (dateStr) => {
  if (!dateStr) return 'Unknown';
  const diffSec = Math.max(0, Math.floor((Date.now() - new Date(dateStr).getTime()) / 1000));
  if (diffSec < 60) return 'Just now';
  if (diffSec < 3600) return `${Math.floor(diffSec / 60)}m ago`;
  if (diffSec < 86400) return `${Math.floor(diffSec / 3600)}h ago`;
  if (diffSec < 604800) return `${Math.floor(diffSec / 86400)}d ago`;
  return new Date(dateStr).toLocaleDateString();
};

const maskIp = (ip = '') => {
  if (!ip) return '•••.•••.•••.•••';
  if (ip.includes('.')) {
    const parts = ip.split('.');
    return `${parts[0]}.${parts[1] || '••'}.•••.•••`;
  }
  return `${ip.slice(0, 6)}••••`;
};

const ProfileActivityTab = ({
  loginHistory = [],
  loading,
  privacyMode,
  onRefresh,
}) => {
  const { accentConfig } = useTheme();
  const [methodFilter, setMethodFilter] = useState('all'); // 'all' | 'password' | 'otp'
  const [query, setQuery] = useState('');
  const [expandedIdx, setExpandedIdx] = useState(null);
  const [copiedKey, setCopiedKey] = useState('');

  const stats = useMemo(() => {
    const total = loginHistory.length;
    const passwordCount = loginHistory.filter((i) => i.method === 'password').length;
    const otpCount = loginHistory.filter((i) => i.method === 'otp').length;
    const uniqueDevices = new Set(loginHistory.map((i) => getDeviceMeta(i.userAgent).label)).size;
    const pwdPct = total > 0 ? Math.round((passwordCount / total) * 100) : 0;
    return { total, passwordCount, otpCount, uniqueDevices, pwdPct };
  }, [loginHistory]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return loginHistory.filter((item) => {
      if (methodFilter !== 'all' && item.method !== methodFilter) return false;
      if (!q) return true;
      const meta = getDeviceMeta(item.userAgent);
      return (
        meta.label.toLowerCase().includes(q) ||
        (item.ip || '').toLowerCase().includes(q) ||
        (item.method || '').toLowerCase().includes(q)
      );
    });
  }, [loginHistory, methodFilter, query]);

  const handleCopyIp = async (ip, idx) => {
    try {
      await navigator.clipboard.writeText(ip || '');
      setCopiedKey(`ip-${idx}`);
      toast.success('IP address copied');
      setTimeout(() => setCopiedKey(''), 1800);
    } catch {
      toast.error('Unable to copy IP');
    }
  };

  const handleExportJson = () => {
    const blob = new Blob([JSON.stringify(loginHistory, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `bitmax-login-history-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success('Activity log exported as JSON');
  };

  return (
    <div className="space-y-4 animate-fade-slide">
      {/* Analytics Summary Cards */}
      <div className="grid grid-cols-3 gap-2.5">
        <div className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/70 dark:border-slate-700/70">
          <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
            Recent Logins
          </p>
          <p className="text-lg font-bold text-slate-900 dark:text-white mt-0.5">{stats.total}</p>
        </div>
        <div className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/70 dark:border-slate-700/70">
          <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
            Unique Devices
          </p>
          <p className="text-lg font-bold text-slate-900 dark:text-white mt-0.5">
            {stats.uniqueDevices}
          </p>
        </div>
        <div className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/70 dark:border-slate-700/70">
          <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
            Password / OTP
          </p>
          <p className="text-lg font-bold text-slate-900 dark:text-white mt-0.5">
            {stats.passwordCount} / {stats.otpCount}
          </p>
        </div>
      </div>

      {/* Method breakdown bar */}
      {stats.total > 0 && (
        <div className="space-y-1">
          <div className="flex justify-between text-[11px] text-slate-500 dark:text-slate-400 font-medium">
            <span>Password ({stats.pwdPct}%)</span>
            <span>Email OTP ({100 - stats.pwdPct}%)</span>
          </div>
          <div className="h-2 w-full rounded-full bg-violet-200 dark:bg-violet-950 overflow-hidden flex">
            <div
              className={`h-full transition-all duration-500 ${accentConfig.progressBar}`}
              style={{ width: `${stats.pwdPct}%` }}
            />
          </div>
        </div>
      )}

      {/* Search, Filter & Actions Toolbar */}
      <div className="flex flex-col sm:flex-row gap-2 sm:items-center justify-between">
        <div className="relative flex-1">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search browser, OS, or IP..."
            className={`w-full pl-8 pr-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 placeholder-slate-400 focus:outline-none focus:ring-2 ${accentConfig.ringFocus}`}
          />
        </div>

        <div className="flex items-center gap-1.5 flex-wrap">
          {['all', 'password', 'otp'].map((filter) => (
            <button
              key={filter}
              type="button"
              onClick={() => setMethodFilter(filter)}
              className={`px-2.5 py-1.5 rounded-xl text-xs font-semibold capitalize transition cursor-pointer ${
                methodFilter === filter
                  ? `${accentConfig.solidBtn} text-white shadow-xs`
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-700'
              }`}
            >
              {filter === 'otp' ? 'Email OTP' : filter}
            </button>
          ))}

          <button
            type="button"
            onClick={onRefresh}
            disabled={loading}
            title="Refresh login history"
            className="p-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 transition cursor-pointer disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          </button>

          {loginHistory.length > 0 && (
            <button
              type="button"
              onClick={handleExportJson}
              title="Export activity log as JSON"
              className="p-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 transition cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Activity List */}
      {loading && loginHistory.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-8 gap-2 text-slate-400">
          <Loader2 className="w-6 h-6 animate-spin text-indigo-500" />
          <p className="text-xs">Loading login activity...</p>
        </div>
      ) : filtered.length === 0 ? (
        <div className="text-center py-8 px-4 rounded-2xl bg-slate-50 dark:bg-slate-800/40 border border-dashed border-slate-200 dark:border-slate-700">
          <Shield className="w-6 h-6 text-slate-400 mx-auto mb-2" />
          <p className="text-sm font-medium text-slate-600 dark:text-slate-300">
            {loginHistory.length === 0
              ? 'No login activity recorded yet.'
              : 'No logins match your filter.'}
          </p>
        </div>
      ) : (
        <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
          {filtered.map((item, idx) => {
            const meta = getDeviceMeta(item.userAgent);
            const Icon = meta.isMobile ? Smartphone : Monitor;
            const isExpanded = expandedIdx === idx;
            const isLatest = idx === 0 && methodFilter === 'all' && !query.trim();

            return (
              <div
                key={item._id || idx}
                className="rounded-xl bg-slate-50/90 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700/70 transition hover:border-slate-300 dark:hover:border-slate-600 overflow-hidden"
              >
                <button
                  type="button"
                  onClick={() => setExpandedIdx(isExpanded ? null : idx)}
                  className="w-full flex items-start justify-between gap-3 p-3 text-left cursor-pointer"
                >
                  <div className="flex items-start gap-2.5 min-w-0">
                    <div className={`p-2 rounded-lg shrink-0 ${accentConfig.badgeBg}`}>
                      <Icon className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <p className="text-xs font-semibold text-slate-800 dark:text-slate-100">
                          {meta.label}
                        </p>
                        {isLatest && (
                          <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300">
                            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                            Latest
                          </span>
                        )}
                      </div>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                        IP: {privacyMode ? maskIp(item.ip) : item.ip} •{' '}
                        {formatRelativeTime(item.loggedInAt)}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <span
                      className={`px-2 py-0.5 rounded-full text-[11px] font-semibold capitalize ${accentConfig.badgeBg}`}
                    >
                      {item.method}
                    </span>
                    {isExpanded ? (
                      <ChevronUp className="w-3.5 h-3.5 text-slate-400" />
                    ) : (
                      <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
                    )}
                  </div>
                </button>

                {isExpanded && (
                  <div className="animate-fade-slide px-3 pb-3 pt-2 border-t border-slate-200/60 dark:border-slate-700/60 text-[11px] space-y-1.5 bg-white/60 dark:bg-slate-900/40">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-slate-500 dark:text-slate-400">Exact Timestamp:</span>
                      <span className="font-mono text-slate-700 dark:text-slate-200">
                        {new Date(item.loggedInAt).toLocaleString()}
                      </span>
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-slate-500 dark:text-slate-400">IP Address:</span>
                      <button
                        type="button"
                        onClick={() => handleCopyIp(item.ip, idx)}
                        className="inline-flex items-center gap-1 font-mono text-slate-700 dark:text-slate-200 hover:underline cursor-pointer"
                      >
                        {privacyMode ? maskIp(item.ip) : item.ip}
                        {copiedKey === `ip-${idx}` ? (
                          <Check className="w-3 h-3 text-emerald-500" />
                        ) : (
                          <Copy className="w-3 h-3 opacity-60" />
                        )}
                      </button>
                    </div>
                    <div>
                      <span className="text-slate-500 dark:text-slate-400 block">User Agent:</span>
                      <p className="font-mono text-[10px] text-slate-600 dark:text-slate-300 break-all mt-0.5 bg-slate-100 dark:bg-slate-800 p-1.5 rounded-lg">
                        {item.userAgent || 'Unknown'}
                      </p>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default ProfileActivityTab;
