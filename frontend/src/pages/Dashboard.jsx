import { useState, useEffect, useMemo, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import {
  ShieldCheck,
  Activity,
  Monitor,
  BadgeCheck,
  Edit3,
  KeyRound,
  RefreshCw,
  ArrowRight,
  Clock,
  Smartphone,
  Sparkles,
} from 'lucide-react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import DashboardLayout from '../components/DashboardLayout';
import LoginActivityChart from '../components/dashboard/LoginActivityChart';
import JwtSessionWidget from '../components/dashboard/JwtSessionWidget';
import QuickChecklistWidget from '../components/dashboard/QuickChecklistWidget';
import PasswordSandboxWidget from '../components/dashboard/PasswordSandboxWidget';

const getGreeting = () => {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  return 'Good evening';
};

const getDeviceMeta = (ua = '') => {
  if (!ua || ua === 'Unknown') return { label: 'Unknown Device', isMobile: false };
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
  if (!dateStr) return 'Recently';
  const diffSec = Math.max(0, Math.floor((Date.now() - new Date(dateStr).getTime()) / 1000));
  if (diffSec < 60) return 'Just now';
  if (diffSec < 3600) return `${Math.floor(diffSec / 60)}m ago`;
  if (diffSec < 86400) return `${Math.floor(diffSec / 3600)}h ago`;
  return `${Math.floor(diffSec / 86400)}d ago`;
};

const maskIp = (ip = '') => {
  if (!ip) return '•••.•••.•••';
  if (ip.includes('.')) {
    const parts = ip.split('.');
    return `${parts[0]}.${parts[1] || '••'}.•••.•••`;
  }
  return `${ip.slice(0, 6)}••••`;
};

const Dashboard = () => {
  const { user, fetchProfile } = useAuth();
  const { accentConfig, privacyMode } = useTheme();
  const navigate = useNavigate();

  const userIdKey = user?._id || user?.id || 'default';
  const [now, setNow] = useState(() => new Date());
  const [historyData, setHistoryData] = useState(null);
  const [syncing, setSyncing] = useState(false);

  // Live clock tick
  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  // Hydrate full profile + history if needed right after login
  useEffect(() => {
    if (user && !user.createdAt) {
      fetchProfile();
    }
  }, [user, fetchProfile]);

  const handleSync = useCallback(async () => {
    setSyncing(true);
    try {
      const [, histRes] = await Promise.all([
        fetchProfile(),
        api.get('/user/login-history').catch(() => null),
      ]);
      if (histRes?.data?.loginHistory) {
        setHistoryData(histRes.data.loginHistory);
      }
      toast.success('Dashboard synced with server');
    } finally {
      setSyncing(false);
    }
  }, [fetchProfile]);

  const loginHistory = useMemo(
    () => historyData ?? user?.loginHistory ?? [],
    [historyData, user?.loginHistory]
  );

  const stats = useMemo(() => {
    const total = loginHistory.length;
    const pwdCount = loginHistory.filter((i) => i.method === 'password').length;
    const otpCount = loginHistory.filter((i) => i.method === 'otp').length;
    const uniqueDevices = new Set(loginHistory.map((i) => getDeviceMeta(i.userAgent).label)).size;
    const latestDevice = loginHistory[0]
      ? getDeviceMeta(loginHistory[0].userAgent).label
      : 'Current Browser';

    const reviewedActivity = localStorage.getItem(`reviewedActivity_${userIdKey}`) === 'true';
    const checkupDone = localStorage.getItem(`checkupDone_${userIdKey}`) === 'true';
    const securityScore =
      (user?.isVerified ? 60 : 0) + (reviewedActivity ? 20 : 0) + (checkupDone ? 20 : 0);

    return {
      total,
      pwdCount,
      otpCount,
      uniqueDevices,
      latestDevice,
      securityScore,
    };
  }, [loginHistory, user?.isVerified, userIdKey]);

  const firstName = user?.name?.split(' ')[0] || 'there';

  const extraPaletteActions = useMemo(
    () => [
      {
        id: 'sync-dashboard',
        label: 'Sync Dashboard & Activity',
        category: 'Dashboard',
        icon: RefreshCw,
        onSelect: handleSync,
      },
    ],
    [handleSync]
  );

  return (
    <DashboardLayout
      title="Dashboard"
      subtitle="Real-time account security, analytics & session controls"
      extraActions={extraPaletteActions}
    >
      <div className="space-y-6 animate-fade-slide">
        {/* Hero Welcome Banner */}
        <section className="relative overflow-hidden rounded-3xl bg-white/95 dark:bg-slate-900/95 backdrop-blur-xl border border-slate-200/80 dark:border-slate-800 p-6 sm:p-7 shadow-sm">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-5">
            <div className="space-y-2">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-semibold bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                <Clock className="w-3.5 h-3.5 text-indigo-500" />
                <span>
                  {now.toLocaleDateString(undefined, {
                    weekday: 'short',
                    month: 'short',
                    day: 'numeric',
                  })}{' '}
                  • {now.toLocaleTimeString()}
                </span>
              </div>

              <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white flex items-center gap-2">
                {getGreeting()}, {firstName}
                <Sparkles className="w-5 h-5 text-indigo-500" />
              </h2>

              <p className="text-sm text-slate-500 dark:text-slate-400 max-w-xl">
                Monitor your sign-in analytics, inspect live JWT session health, test passwords,
                and manage your account security from one workspace.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
              <button
                type="button"
                onClick={handleSync}
                disabled={syncing}
                className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 transition cursor-pointer disabled:opacity-50"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${syncing ? 'animate-spin' : ''}`} />
                {syncing ? 'Syncing...' : 'Sync Data'}
              </button>

              <button
                type="button"
                onClick={() => navigate('/profile')}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl border text-xs font-semibold transition cursor-pointer ${accentConfig.softBg} ${accentConfig.softHover} ${accentConfig.textAccent}`}
              >
                <Edit3 className="w-3.5 h-3.5" />
                Edit Profile
              </button>

              <button
                type="button"
                onClick={() => navigate('/profile?tab=security')}
                className={`inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-xs font-semibold text-white bg-gradient-to-r ${accentConfig.gradientBtn} shadow-md transition active:scale-95 cursor-pointer`}
              >
                <KeyRound className="w-3.5 h-3.5" />
                Change Password
              </button>
            </div>
          </div>
        </section>

        {/* 4 Interactive KPI Stat Cards */}
        <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          <button
            type="button"
            onClick={() => navigate('/profile')}
            className="text-left p-5 rounded-3xl bg-white/95 dark:bg-slate-900/95 border border-slate-200/80 dark:border-slate-800 shadow-sm hover:shadow-md hover:-translate-y-0.5 transition cursor-pointer"
          >
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                Security Score
              </span>
              <span className="p-2 rounded-xl bg-emerald-50 dark:bg-emerald-950/70 text-emerald-600 dark:text-emerald-400">
                <ShieldCheck className="w-4 h-4" />
              </span>
            </div>
            <p className="text-2xl font-extrabold text-slate-900 dark:text-white">
              {stats.securityScore}%
            </p>
            <div className="mt-2.5 h-1.5 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
              <div
                className="h-full bg-emerald-500 rounded-full transition-all duration-500"
                style={{ width: `${stats.securityScore}%` }}
              />
            </div>
          </button>

          <button
            type="button"
            onClick={() => navigate('/profile?tab=history')}
            className="text-left p-5 rounded-3xl bg-white/95 dark:bg-slate-900/95 border border-slate-200/80 dark:border-slate-800 shadow-sm hover:shadow-md hover:-translate-y-0.5 transition cursor-pointer"
          >
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                Recorded Logins
              </span>
              <span className={`p-2 rounded-xl ${accentConfig.badgeBg}`}>
                <Activity className="w-4 h-4" />
              </span>
            </div>
            <p className="text-2xl font-extrabold text-slate-900 dark:text-white">{stats.total}</p>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1.5">
              {stats.pwdCount} Password • {stats.otpCount} Email OTP
            </p>
          </button>

          <button
            type="button"
            onClick={() => navigate('/profile?tab=history')}
            className="text-left p-5 rounded-3xl bg-white/95 dark:bg-slate-900/95 border border-slate-200/80 dark:border-slate-800 shadow-sm hover:shadow-md hover:-translate-y-0.5 transition cursor-pointer"
          >
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                Unique Devices
              </span>
              <span className="p-2 rounded-xl bg-sky-50 dark:bg-sky-950/70 text-sky-600 dark:text-sky-400">
                <Monitor className="w-4 h-4" />
              </span>
            </div>
            <p className="text-2xl font-extrabold text-slate-900 dark:text-white">
              {stats.uniqueDevices || 1}
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1.5 truncate">
              Latest: {stats.latestDevice}
            </p>
          </button>

          <button
            type="button"
            onClick={() => navigate('/profile')}
            className="text-left p-5 rounded-3xl bg-white/95 dark:bg-slate-900/95 border border-slate-200/80 dark:border-slate-800 shadow-sm hover:shadow-md hover:-translate-y-0.5 transition cursor-pointer"
          >
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                Account Status
              </span>
              <span className="p-2 rounded-xl bg-emerald-50 dark:bg-emerald-950/70 text-emerald-600 dark:text-emerald-400">
                <BadgeCheck className="w-4 h-4" />
              </span>
            </div>
            <p className="text-2xl font-extrabold text-slate-900 dark:text-white">
              {user?.isVerified ? 'Verified' : 'Pending'}
            </p>
            <p
              className={`text-xs text-slate-500 dark:text-slate-400 mt-1.5 truncate ${
                privacyMode ? 'blur-[3px] hover:blur-none transition' : ''
              }`}
            >
              {user?.email}
            </p>
          </button>
        </section>

        {/* Main Bento Grid */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left Column: Analytics Chart + Recent Sessions Feed */}
          <div className="lg:col-span-7 space-y-6">
            <LoginActivityChart loginHistory={loginHistory} />

            {/* Recent Sessions Live Feed */}
            <div className="bg-white/95 dark:bg-slate-900/95 backdrop-blur-xl rounded-3xl border border-slate-200/80 dark:border-slate-800 p-5 sm:p-6 shadow-sm space-y-4">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <h2 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white">
                    Recent Sign-In Sessions
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Latest authentication events on your account
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => navigate('/profile?tab=history')}
                  className={`inline-flex items-center gap-1 text-xs font-semibold ${accentConfig.textAccent} ${accentConfig.hoverTextAccent} cursor-pointer`}
                >
                  View all
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>

              {loginHistory.length === 0 ? (
                <p className="text-sm text-center text-slate-400 py-8">
                  No sign-in history recorded yet.
                </p>
              ) : (
                <div className="space-y-2.5">
                  {loginHistory.slice(0, 4).map((item, idx) => {
                    const meta = getDeviceMeta(item.userAgent);
                    const Icon = meta.isMobile ? Smartphone : Monitor;
                    return (
                      <div
                        key={item._id || idx}
                        className="flex items-center justify-between gap-3 p-3 rounded-2xl bg-slate-50/90 dark:bg-slate-800/50 border border-slate-200/70 dark:border-slate-700/60"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <div className={`p-2 rounded-xl shrink-0 ${accentConfig.badgeBg}`}>
                            <Icon className="w-4 h-4" />
                          </div>
                          <div className="min-w-0">
                            <div className="flex items-center gap-2">
                              <p className="text-xs sm:text-sm font-semibold text-slate-800 dark:text-slate-100 truncate">
                                {meta.label}
                              </p>
                              {idx === 0 && (
                                <span className="px-1.5 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300">
                                  Latest
                                </span>
                              )}
                            </div>
                            <p className="text-[11px] text-slate-500 dark:text-slate-400">
                              IP: {privacyMode ? maskIp(item.ip) : item.ip} •{' '}
                              {formatRelativeTime(item.loggedInAt)}
                            </p>
                          </div>
                        </div>

                        <span
                          className={`px-2.5 py-1 rounded-full text-[11px] font-semibold capitalize shrink-0 ${accentConfig.badgeBg}`}
                        >
                          {item.method}
                        </span>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          {/* Right Column: JWT Session Inspector, Checklist, Password Lab */}
          <div className="lg:col-span-5 space-y-6">
            <JwtSessionWidget />
            <QuickChecklistWidget userIdKey={userIdKey} />
            <PasswordSandboxWidget
              onGoToChangePassword={() => navigate('/profile?tab=security')}
            />
          </div>
        </section>
      </div>
    </DashboardLayout>
  );
};

export default Dashboard;
