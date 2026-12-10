import { useState, useEffect, useCallback, useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import {
  BadgeCheck,
  Mail,
  Phone,
  User,
  Edit3,
  KeyRound,
  History,
  Loader2,
  SlidersHorizontal,
  Copy,
  Check,
  Calendar,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Sun,
  Moon,
  Download,
} from 'lucide-react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { ACCENT_PRESETS, AVATAR_STYLES } from '../utils/themePresets';
import DashboardLayout from '../components/DashboardLayout';
import PasswordInput from '../components/PasswordInput';
import SecurityScoreCard from '../components/SecurityScoreCard';
import ProfileActivityTab from '../components/ProfileActivityTab';

const VALID_TABS = ['profile', 'security', 'history', 'preferences'];

const maskText = (val = '', visiblePrefix = 2) => {
  if (!val) return '••••';
  return `${val.slice(0, visiblePrefix)}${'•'.repeat(Math.min(8, Math.max(4, val.length - visiblePrefix)))}`;
};

const Profile = () => {
  const { user, setUser, fetchProfile } = useAuth();
  const { theme, setTheme, accent, setAccent, accentConfig, privacyMode, togglePrivacyMode } =
    useTheme();
  const [searchParams, setSearchParams] = useSearchParams();

  const userIdKey = user?._id || user?.id || 'default';
  const paramTab = searchParams.get('tab');
  const activeTab = VALID_TABS.includes(paramTab) ? paramTab : 'profile';

  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(user?.name || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [savingProfile, setSavingProfile] = useState(false);

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [changingPassword, setChangingPassword] = useState(false);

  const [historyData, setHistoryData] = useState(null);
  const [loadingHistory, setLoadingHistory] = useState(false);

  const [copiedField, setCopiedField] = useState('');
  const [rememberEmailPref, setRememberEmailPref] = useState(
    () => localStorage.getItem('rememberEmailPref') !== 'false'
  );

  const [avatarStyleId, setAvatarStyleId] = useState(
    () => localStorage.getItem(`avatarStyle_${userIdKey}`) || 'indigo'
  );
  const [avatarPickerOpen, setAvatarPickerOpen] = useState(false);

  const [reviewedActivity, setReviewedActivity] = useState(
    () => localStorage.getItem(`reviewedActivity_${userIdKey}`) === 'true'
  );
  const [checkupDone, setCheckupDone] = useState(
    () => localStorage.getItem(`checkupDone_${userIdKey}`) === 'true'
  );

  const [syncingSession, setSyncingSession] = useState(false);

  const loginHistory = useMemo(
    () => historyData ?? user?.loginHistory ?? [],
    [historyData, user?.loginHistory]
  );

  useEffect(() => {
    if (user && !user.createdAt) {
      fetchProfile();
    }
  }, [user, fetchProfile]);

  const fetchHistory = useCallback(async () => {
    setLoadingHistory(true);
    try {
      const res = await api.get('/user/login-history');
      setHistoryData(res.data.loginHistory || []);
    } catch {
      // fallback to user.loginHistory
    } finally {
      setLoadingHistory(false);
    }
  }, []);

  // Automatically hydrate login history when opening the Activity tab
  useEffect(() => {
    if (activeTab !== 'history') return;
    localStorage.setItem(`reviewedActivity_${userIdKey}`, 'true');
    let active = true;
    Promise.resolve().then(() => {
      if (active) {
        setReviewedActivity(true);
        setLoadingHistory(true);
      }
    });
    api
      .get('/user/login-history')
      .then((res) => {
        if (active) setHistoryData(res.data.loginHistory || []);
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoadingHistory(false);
      });
    return () => {
      active = false;
    };
  }, [activeTab, userIdKey]);

  const switchTab = useCallback(
    (tabId) => {
      setSearchParams(tabId === 'profile' ? {} : { tab: tabId }, { replace: true });
    },
    [setSearchParams]
  );

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape' && editing) {
        setEditing(false);
        setName(user?.name || '');
        setPhone(user?.phone || '');
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [editing, user?.name, user?.phone]);

  const handleToggleRememberEmail = () => {
    const next = !rememberEmailPref;
    setRememberEmailPref(next);
    localStorage.setItem('rememberEmailPref', String(next));
    if (!next) {
      localStorage.removeItem('rememberedEmail');
    } else if (user?.email) {
      localStorage.setItem('rememberedEmail', user.email);
    }
    toast.success(next ? 'Email will be remembered on login' : 'Remembered email cleared');
  };

  const handleSelectAvatar = (styleId) => {
    setAvatarStyleId(styleId);
    localStorage.setItem(`avatarStyle_${userIdKey}`, styleId);
    setAvatarPickerOpen(false);
    toast.success('Avatar style updated');
  };

  const handleCopy = useCallback(async (label, value, fieldKey) => {
    if (!value) return;
    try {
      await navigator.clipboard.writeText(value);
      setCopiedField(fieldKey);
      toast.success(`${label} copied!`);
      setTimeout(() => setCopiedField(''), 1800);
    } catch {
      toast.error(`Failed to copy ${label}`);
    }
  }, []);

  const startEditing = useCallback(() => {
    setName(user?.name || '');
    setPhone(user?.phone || '');
    setEditing(true);
  }, [user?.name, user?.phone]);

  const handleUpdateProfile = async (e) => {
    e.preventDefault();
    if (!name.trim() || !/^\+?[\d\s-]{8,15}$/.test(phone.trim())) {
      toast.error('Please enter a valid name and phone number');
      return;
    }

    setSavingProfile(true);
    try {
      const res = await api.put('/user/profile', { name, phone });
      setUser(res.data.user);
      setEditing(false);
      toast.success('Profile updated!');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not update profile');
    } finally {
      setSavingProfile(false);
    }
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    if (!currentPassword || newPassword.length < 8) {
      toast.error('New password must be at least 8 characters');
      return;
    }
    if (newPassword !== confirmPassword) {
      toast.error('Passwords do not match');
      return;
    }

    setChangingPassword(true);
    try {
      await api.put('/user/change-password', { currentPassword, newPassword });
      toast.success('Password changed successfully!');
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not change password');
    } finally {
      setChangingPassword(false);
    }
  };

  const handleSyncSession = async () => {
    setSyncingSession(true);
    await Promise.all([fetchProfile(), fetchHistory()]);
    setSyncingSession(false);
    toast.success('Account data synced with server');
  };

  const handleExportActivity = useCallback(() => {
    const blob = new Blob([JSON.stringify(loginHistory, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `bitmax-login-history-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success('Activity log exported');
  }, [loginHistory]);

  const activeAvatar =
    AVATAR_STYLES.find((s) => s.id === avatarStyleId) || AVATAR_STYLES[0];
  const displayName = editing ? name || user?.name || 'User' : user?.name || 'User';
  const hasUnsavedChanges =
    editing && (name.trim() !== (user?.name || '') || phone.trim() !== (user?.phone || ''));

  const extraPaletteActions = useMemo(
    () => [
      {
        id: 'edit-profile',
        label: 'Edit Profile Details',
        category: 'Account',
        icon: Edit3,
        onSelect: () => {
          switchTab('profile');
          startEditing();
        },
      },
      {
        id: 'copy-phone',
        label: 'Copy Phone Number',
        category: 'Clipboard',
        icon: Phone,
        onSelect: () => handleCopy('Phone', user?.phone, 'phone'),
      },
      {
        id: 'export-activity',
        label: 'Export Login Activity (JSON)',
        category: 'Security',
        icon: Download,
        onSelect: handleExportActivity,
      },
    ],
    [switchTab, startEditing, handleCopy, user?.phone, handleExportActivity]
  );

  const memberSince = user?.createdAt
    ? new Date(user.createdAt).toLocaleDateString(undefined, {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
      })
    : 'Recently joined';

  return (
    <DashboardLayout
      title="Account & Settings"
      subtitle="Manage profile details, password security, activity logs & appearance"
      extraActions={extraPaletteActions}
    >
      <div className="max-w-3xl mx-auto bg-white/95 dark:bg-slate-900/95 backdrop-blur-xl rounded-3xl shadow-sm border border-slate-200/80 dark:border-slate-800 p-6 sm:p-8 transition-colors animate-fade-slide">
        {/* Profile Header with Interactive Avatar Customizer */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
          <div className="flex items-center gap-4">
            <div className="relative">
              <button
                type="button"
                onClick={() => setAvatarPickerOpen((prev) => !prev)}
                title="Customize avatar color"
                className={`w-14 h-14 rounded-2xl bg-gradient-to-br ${activeAvatar.classes} flex items-center justify-center font-bold text-xl shadow-md transition-transform hover:scale-105 active:scale-95 cursor-pointer`}
              >
                {displayName.charAt(0).toUpperCase()}
              </button>
              <span
                className="absolute -bottom-1 -right-1 w-5 h-5 rounded-full bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 flex items-center justify-center shadow-xs pointer-events-none"
                aria-hidden="true"
              >
                <Sparkles className="w-2.5 h-2.5 text-indigo-500" />
              </span>

              {avatarPickerOpen && (
                <div className="animate-pop-in absolute left-0 top-16 z-30 w-48 rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 shadow-xl p-3">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-2">
                    Avatar Style
                  </p>
                  <div className="grid grid-cols-3 gap-2">
                    {AVATAR_STYLES.map((style) => (
                      <button
                        key={style.id}
                        type="button"
                        onClick={() => handleSelectAvatar(style.id)}
                        title={style.label}
                        className={`h-8 rounded-xl bg-gradient-to-br ${style.classes} text-xs font-bold flex items-center justify-center cursor-pointer transition-transform hover:scale-105 ${
                          avatarStyleId === style.id
                            ? 'ring-2 ring-offset-2 ring-indigo-500 dark:ring-offset-slate-900'
                            : ''
                        }`}
                      >
                        {displayName.charAt(0).toUpperCase()}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <div>
              <h2 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white leading-tight">
                {user?.name}
              </h2>
              <div className="flex flex-wrap items-center gap-2 mt-1.5">
                <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/60 px-2.5 py-0.5 rounded-full border border-emerald-200 dark:border-emerald-800">
                  <BadgeCheck className="w-3.5 h-3.5" />
                  {user?.isVerified ? 'Verified Account' : 'Unverified'}
                </span>
                <span className="inline-flex items-center gap-1 text-xs text-slate-500 dark:text-slate-400">
                  <Calendar className="w-3.5 h-3.5" />
                  Joined {memberSince}
                </span>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={handleSyncSession}
            disabled={syncingSession}
            className="self-start sm:self-center inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/70 hover:bg-slate-100 dark:hover:bg-slate-800 text-xs font-semibold text-slate-600 dark:text-slate-300 transition cursor-pointer disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${syncingSession ? 'animate-spin' : ''}`} />
            Sync
          </button>
        </div>

        {/* Interactive 4-Tab Navigation */}
        <div className="grid grid-cols-4 gap-1 p-1.5 bg-slate-100 dark:bg-slate-800 rounded-2xl mb-6">
          <button
            type="button"
            onClick={() => switchTab('profile')}
            className={`flex items-center justify-center gap-1.5 py-2.5 text-xs sm:text-sm font-semibold rounded-xl transition cursor-pointer ${
              activeTab === 'profile'
                ? `bg-white dark:bg-slate-700 ${accentConfig.textAccent} shadow-sm`
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <User className="w-4 h-4" />
            <span className="hidden sm:inline">Profile</span>
          </button>
          <button
            type="button"
            onClick={() => switchTab('security')}
            className={`flex items-center justify-center gap-1.5 py-2.5 text-xs sm:text-sm font-semibold rounded-xl transition cursor-pointer ${
              activeTab === 'security'
                ? `bg-white dark:bg-slate-700 ${accentConfig.textAccent} shadow-sm`
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <KeyRound className="w-4 h-4" />
            <span className="hidden sm:inline">Security</span>
          </button>
          <button
            type="button"
            onClick={() => switchTab('history')}
            className={`flex items-center justify-center gap-1.5 py-2.5 text-xs sm:text-sm font-semibold rounded-xl transition cursor-pointer ${
              activeTab === 'history'
                ? `bg-white dark:bg-slate-700 ${accentConfig.textAccent} shadow-sm`
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <History className="w-4 h-4" />
            <span className="hidden sm:inline">Activity</span>
            {loginHistory.length > 0 && (
              <span className={`px-1.5 py-0.5 rounded-full text-[10px] font-bold ${accentConfig.badgeBg}`}>
                {loginHistory.length}
              </span>
            )}
          </button>
          <button
            type="button"
            onClick={() => switchTab('preferences')}
            className={`flex items-center justify-center gap-1.5 py-2.5 text-xs sm:text-sm font-semibold rounded-xl transition cursor-pointer ${
              activeTab === 'preferences'
                ? `bg-white dark:bg-slate-700 ${accentConfig.textAccent} shadow-sm`
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <SlidersHorizontal className="w-4 h-4" />
            <span className="hidden sm:inline">Prefs</span>
          </button>
        </div>

        {/* Tab 1: Profile Overview & Interactive Edit */}
        {activeTab === 'profile' && (
          <div className="space-y-5 animate-fade-slide">
            <SecurityScoreCard
              user={user}
              reviewedActivity={reviewedActivity}
              checkupDone={checkupDone}
              onToggleCheckup={() => {
                setCheckupDone((prev) => {
                  const next = !prev;
                  localStorage.setItem(`checkupDone_${userIdKey}`, String(next));
                  if (next) toast.success('Security checkup confirmed!');
                  return next;
                });
              }}
              onNavigateTab={switchTab}
            />

            {!editing ? (
              <>
                <div className="space-y-2.5 bg-slate-50/90 dark:bg-slate-800/50 rounded-2xl p-4 border border-slate-200/80 dark:border-slate-700/70">
                  <div className="flex items-center justify-between gap-3 text-sm py-1">
                    <div className="flex items-center gap-3 min-w-0">
                      <User className="w-4 h-4 text-slate-400 shrink-0" />
                      <span className="text-slate-500 dark:text-slate-400 w-16 shrink-0">
                        Name
                      </span>
                      <span className="font-semibold text-slate-800 dark:text-slate-100 truncate">
                        {user?.name}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-3 text-sm py-1 border-t border-slate-200/50 dark:border-slate-700/50 pt-2.5">
                    <div className="flex items-center gap-3 min-w-0">
                      <Mail className="w-4 h-4 text-slate-400 shrink-0" />
                      <span className="text-slate-500 dark:text-slate-400 w-16 shrink-0">
                        Email
                      </span>
                      <span
                        className={`font-semibold text-slate-800 dark:text-slate-100 break-all transition ${
                          privacyMode ? 'blur-[3px] hover:blur-none' : ''
                        }`}
                      >
                        {privacyMode ? maskText(user?.email, 3) : user?.email}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleCopy('Email', user?.email, 'email')}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-200/60 dark:hover:bg-slate-700/60 transition shrink-0 cursor-pointer"
                      title="Copy email"
                    >
                      {copiedField === 'email' ? (
                        <Check className="w-3.5 h-3.5 text-emerald-500" />
                      ) : (
                        <Copy className="w-3.5 h-3.5" />
                      )}
                    </button>
                  </div>

                  <div className="flex items-center justify-between gap-3 text-sm py-1 border-t border-slate-200/50 dark:border-slate-700/50 pt-2.5">
                    <div className="flex items-center gap-3 min-w-0">
                      <Phone className="w-4 h-4 text-slate-400 shrink-0" />
                      <span className="text-slate-500 dark:text-slate-400 w-16 shrink-0">
                        Phone
                      </span>
                      <span
                        className={`font-semibold text-slate-800 dark:text-slate-100 transition ${
                          privacyMode ? 'blur-[3px] hover:blur-none' : ''
                        }`}
                      >
                        {privacyMode ? maskText(user?.phone, 3) : user?.phone}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleCopy('Phone', user?.phone, 'phone')}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-200/60 dark:hover:bg-slate-700/60 transition shrink-0 cursor-pointer"
                      title="Copy phone"
                    >
                      {copiedField === 'phone' ? (
                        <Check className="w-3.5 h-3.5 text-emerald-500" />
                      ) : (
                        <Copy className="w-3.5 h-3.5" />
                      )}
                    </button>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={startEditing}
                  className={`w-full py-2.5 px-4 ${accentConfig.softBg} ${accentConfig.softHover} ${accentConfig.textAccent} text-sm font-semibold rounded-xl border transition flex items-center justify-center gap-2 cursor-pointer`}
                >
                  <Edit3 className="w-4 h-4" />
                  Edit Profile
                </button>
              </>
            ) : (
              <form
                onSubmit={handleUpdateProfile}
                className="space-y-4 p-4 rounded-2xl bg-slate-50/90 dark:bg-slate-800/50 border border-slate-200/80 dark:border-slate-700/70 animate-fade-slide"
              >
                <div className="flex items-center justify-between">
                  <p className="text-xs font-bold uppercase tracking-wider text-slate-400">
                    Editing Profile
                  </p>
                  {hasUnsavedChanges && (
                    <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-amber-100 dark:bg-amber-950 text-amber-700 dark:text-amber-300 animate-pop-in">
                      Unsaved changes
                    </span>
                  )}
                </div>

                <div className="space-y-1.5">
                  <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300">
                    Full Name
                  </label>
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className={`w-full px-3.5 py-2.5 text-sm border border-slate-300 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-3 ${accentConfig.ringFocus}`}
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300">
                    Phone Number
                  </label>
                  <input
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className={`w-full px-3.5 py-2.5 text-sm border border-slate-300 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-3 ${accentConfig.ringFocus}`}
                  />
                </div>

                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setEditing(false);
                      setName(user?.name || '');
                      setPhone(user?.phone || '');
                    }}
                    className="flex-1 py-2.5 px-4 bg-slate-200/70 hover:bg-slate-200 dark:bg-slate-700 dark:hover:bg-slate-600 text-slate-700 dark:text-slate-200 text-sm font-semibold rounded-xl transition cursor-pointer"
                  >
                    Cancel (Esc)
                  </button>
                  <button
                    type="submit"
                    disabled={savingProfile}
                    className={`flex-1 py-2.5 px-4 bg-gradient-to-r ${accentConfig.gradientBtn} text-white text-sm font-semibold rounded-xl shadow-sm transition flex items-center justify-center gap-2 disabled:opacity-60 cursor-pointer`}
                  >
                    {savingProfile && <Loader2 className="w-4 h-4 animate-spin" />}
                    Save Changes
                  </button>
                </div>
              </form>
            )}
          </div>
        )}

        {/* Tab 2: Security & Password */}
        {activeTab === 'security' && (
          <div className="space-y-5 animate-fade-slide">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/70 dark:border-slate-700/70 flex items-center gap-3">
                <div className="p-2 rounded-xl bg-emerald-100 dark:bg-emerald-950 text-emerald-600 dark:text-emerald-400">
                  <ShieldCheck className="w-4 h-4" />
                </div>
                <div>
                  <p className="text-xs font-bold text-slate-800 dark:text-slate-100">
                    Password Sign-In
                  </p>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    Bcrypt hashed + lockout guard
                  </p>
                </div>
              </div>

              <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/70 dark:border-slate-700/70 flex items-center gap-3">
                <div className={`p-2 rounded-xl ${accentConfig.badgeBg}`}>
                  <Mail className="w-4 h-4" />
                </div>
                <div>
                  <p className="text-xs font-bold text-slate-800 dark:text-slate-100">
                    Passwordless Email OTP
                  </p>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    Active for {privacyMode ? maskText(user?.email, 3) : user?.email}
                  </p>
                </div>
              </div>
            </div>

            <form onSubmit={handleChangePassword} className="space-y-4">
              <PasswordInput
                id="current-password"
                label="Current Password"
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                placeholder="Enter current password"
              />
              <PasswordInput
                id="new-password"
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
                id="confirm-new-password"
                label="Confirm New Password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Re-enter new password"
                matchWith={newPassword}
                autoComplete="new-password"
              />

              <button
                type="submit"
                disabled={changingPassword}
                className={`w-full py-3 px-4 bg-gradient-to-r ${accentConfig.gradientBtn} text-white text-sm font-semibold rounded-xl shadow-md transition flex items-center justify-center gap-2 disabled:opacity-60 cursor-pointer`}
              >
                {changingPassword && <Loader2 className="w-4 h-4 animate-spin" />}
                {changingPassword ? 'Updating...' : 'Update Password'}
              </button>
            </form>
          </div>
        )}

        {/* Tab 3: Enhanced Login Activity */}
        {activeTab === 'history' && (
          <ProfileActivityTab
            loginHistory={loginHistory}
            loading={loadingHistory}
            privacyMode={privacyMode}
            onRefresh={fetchHistory}
          />
        )}

        {/* Tab 4: Interactive Appearance & Preferences */}
        {activeTab === 'preferences' && (
          <div className="space-y-5 animate-fade-slide">
            <div className="space-y-2">
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-400">
                Interface Theme
              </label>
              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setTheme('light')}
                  className={`p-3.5 rounded-2xl border text-left transition cursor-pointer ${
                    theme === 'light'
                      ? `${accentConfig.softBg} ring-2 ring-indigo-500/30`
                      : 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/50 hover:border-slate-300'
                  }`}
                >
                  <div className="flex items-center justify-between mb-2">
                    <Sun className="w-4 h-4 text-amber-500" />
                    {theme === 'light' && <Check className={`w-4 h-4 ${accentConfig.textAccent}`} />}
                  </div>
                  <p className="text-sm font-bold text-slate-900 dark:text-white">Light Mode</p>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    Clean daylight contrast
                  </p>
                </button>

                <button
                  type="button"
                  onClick={() => setTheme('dark')}
                  className={`p-3.5 rounded-2xl border text-left transition cursor-pointer ${
                    theme === 'dark'
                      ? `${accentConfig.softBg} ring-2 ring-indigo-500/30`
                      : 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/50 hover:border-slate-300'
                  }`}
                >
                  <div className="flex items-center justify-between mb-2">
                    <Moon className="w-4 h-4 text-indigo-400" />
                    {theme === 'dark' && <Check className={`w-4 h-4 ${accentConfig.textAccent}`} />}
                  </div>
                  <p className="text-sm font-bold text-slate-900 dark:text-white">Dark Mode</p>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    Low-glare midnight studio
                  </p>
                </button>
              </div>
            </div>

            <div className="space-y-2">
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-400">
                Accent Palette
              </label>
              <div className="grid grid-cols-5 gap-2">
                {Object.values(ACCENT_PRESETS).map((preset) => {
                  const selected = accent === preset.id;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => setAccent(preset.id)}
                      className={`flex flex-col items-center gap-1.5 p-2.5 rounded-2xl border transition cursor-pointer ${
                        selected
                          ? `${preset.softBg} ring-2 ring-slate-400/40 dark:ring-slate-500/40`
                          : 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/50 hover:bg-slate-100 dark:hover:bg-slate-800'
                      }`}
                    >
                      <span className={`w-6 h-6 rounded-full ${preset.swatch} flex items-center justify-center`}>
                        {selected && <Check className="w-3.5 h-3.5 text-white" />}
                      </span>
                      <span className="text-[11px] font-semibold text-slate-700 dark:text-slate-200">
                        {preset.label}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-2.5">
              <div className="flex items-center justify-between p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200/80 dark:border-slate-700/70">
                <div>
                  <p className="text-sm font-semibold text-slate-800 dark:text-slate-100">
                    Privacy Blur Mode
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Mask email, phone, and IP addresses on screen
                  </p>
                </div>
                <button
                  type="button"
                  onClick={togglePrivacyMode}
                  aria-pressed={privacyMode}
                  className={`w-11 h-6 rounded-full transition-colors p-0.5 cursor-pointer ${
                    privacyMode ? accentConfig.progressBar : 'bg-slate-300 dark:bg-slate-600'
                  }`}
                >
                  <span
                    className={`block w-5 h-5 rounded-full bg-white shadow-xs transition-transform ${
                      privacyMode ? 'translate-x-5' : 'translate-x-0'
                    }`}
                  />
                </button>
              </div>

              <div className="flex items-center justify-between p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200/80 dark:border-slate-700/70">
                <div>
                  <p className="text-sm font-semibold text-slate-800 dark:text-slate-100">
                    Remember Email on Sign In
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Pre-fill your email next time you visit login
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleToggleRememberEmail}
                  aria-pressed={rememberEmailPref}
                  className={`w-11 h-6 rounded-full transition-colors p-0.5 cursor-pointer ${
                    rememberEmailPref ? accentConfig.progressBar : 'bg-slate-300 dark:bg-slate-600'
                  }`}
                >
                  <span
                    className={`block w-5 h-5 rounded-full bg-white shadow-xs transition-transform ${
                      rememberEmailPref ? 'translate-x-5' : 'translate-x-0'
                    }`}
                  />
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </DashboardLayout>
  );
};

export default Profile;
