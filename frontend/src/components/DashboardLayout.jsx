import { useState, useEffect, useMemo, useCallback } from 'react';
import { useNavigate, useLocation, useSearchParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import {
  ShieldCheck,
  Sparkles,
  LayoutDashboard,
  User,
  KeyRound,
  History,
  SlidersHorizontal,
  LogOut,
  Menu,
  X,
  Command,
  Eye,
  EyeOff,
  Sun,
  Moon,
  Copy,
  BadgeCheck,
  PanelLeftClose,
  PanelLeftOpen,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { AVATAR_STYLES } from '../utils/themePresets';
import ServerStatusBadge from './ServerStatusBadge';
import ThemeToggle from './ThemeToggle';
import CommandPalette from './CommandPalette';

const DashboardLayout = ({
  title = 'Dashboard',
  subtitle,
  extraActions = [],
  children,
}) => {
  const { user, logout } = useAuth();
  const { theme, toggleTheme, accentConfig, privacyMode, togglePrivacyMode } = useTheme();
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();

  const [mobileOpen, setMobileOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(
    () => localStorage.getItem('sidebarCollapsed') === 'true'
  );
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [confirmLogout, setConfirmLogout] = useState(false);

  const userIdKey = user?._id || user?.id || 'default';
  const avatarStyleId = localStorage.getItem(`avatarStyle_${userIdKey}`) || 'indigo';
  const activeAvatar =
    AVATAR_STYLES.find((s) => s.id === avatarStyleId) || AVATAR_STYLES[0];

  const currentTab = searchParams.get('tab') || 'profile';
  const loginCount = user?.loginHistory?.length || 0;

  useEffect(() => {
    const onKeyDown = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setPaletteOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const toggleCollapsed = () => {
    setCollapsed((prev) => {
      const next = !prev;
      localStorage.setItem('sidebarCollapsed', String(next));
      return next;
    });
  };

  const handleLogout = useCallback(async () => {
    await logout();
    toast.success('Logged out successfully');
    navigate('/login');
  }, [logout, navigate]);

  const userEmail = user?.email;
  const handleCopyEmail = useCallback(async () => {
    if (!userEmail) return;
    try {
      await navigator.clipboard.writeText(userEmail);
      toast.success('Email copied!');
    } catch {
      toast.error('Unable to copy email');
    }
  }, [userEmail]);

  const navItems = useMemo(
    () => [
      {
        id: 'dashboard',
        label: 'Dashboard',
        icon: LayoutDashboard,
        to: '/dashboard',
        active: location.pathname === '/dashboard',
      },
      {
        id: 'profile',
        label: 'Profile',
        icon: User,
        to: '/profile',
        active: location.pathname === '/profile' && currentTab === 'profile',
      },
      {
        id: 'security',
        label: 'Security',
        icon: KeyRound,
        to: '/profile?tab=security',
        active: location.pathname === '/profile' && currentTab === 'security',
      },
      {
        id: 'history',
        label: 'Activity',
        icon: History,
        to: '/profile?tab=history',
        active: location.pathname === '/profile' && currentTab === 'history',
        badge: loginCount > 0 ? loginCount : null,
      },
      {
        id: 'preferences',
        label: 'Preferences',
        icon: SlidersHorizontal,
        to: '/profile?tab=preferences',
        active: location.pathname === '/profile' && currentTab === 'preferences',
      },
    ],
    [location.pathname, currentTab, loginCount]
  );

  const paletteActions = useMemo(
    () => [
      {
        id: 'nav-dashboard',
        label: 'Open Dashboard Overview',
        category: 'Navigation',
        icon: LayoutDashboard,
        onSelect: () => navigate('/dashboard'),
      },
      {
        id: 'nav-profile',
        label: 'Open Profile Overview',
        category: 'Navigation',
        icon: User,
        onSelect: () => navigate('/profile'),
      },
      {
        id: 'nav-security',
        label: 'Open Security & Change Password',
        category: 'Navigation',
        icon: KeyRound,
        onSelect: () => navigate('/profile?tab=security'),
      },
      {
        id: 'nav-activity',
        label: 'Open Login Activity Logs',
        category: 'Navigation',
        icon: History,
        onSelect: () => navigate('/profile?tab=history'),
      },
      {
        id: 'nav-prefs',
        label: 'Open Appearance & Preferences',
        category: 'Navigation',
        icon: SlidersHorizontal,
        onSelect: () => navigate('/profile?tab=preferences'),
      },
      ...extraActions,
      {
        id: 'copy-email',
        label: 'Copy Account Email',
        category: 'Clipboard',
        icon: Copy,
        onSelect: handleCopyEmail,
      },
      {
        id: 'privacy-toggle',
        label: privacyMode ? 'Disable Privacy Blur Mode' : 'Enable Privacy Blur Mode',
        category: 'Privacy',
        icon: privacyMode ? Eye : EyeOff,
        onSelect: togglePrivacyMode,
      },
      {
        id: 'theme-toggle',
        label: theme === 'light' ? 'Switch to Dark Mode' : 'Switch to Light Mode',
        category: 'Appearance',
        icon: theme === 'light' ? Moon : Sun,
        onSelect: toggleTheme,
      },
      {
        id: 'sign-out',
        label: 'Sign Out of Account',
        category: 'Session',
        icon: LogOut,
        onSelect: handleLogout,
      },
    ],
    [
      navigate,
      extraActions,
      handleCopyEmail,
      privacyMode,
      togglePrivacyMode,
      theme,
      toggleTheme,
      handleLogout,
    ]
  );

  const goTo = (path) => {
    navigate(path);
    setMobileOpen(false);
  };

  return (
    <div className="relative min-h-screen flex overflow-x-hidden">
      {/* Ambient Background Orbs */}
      <div
        className={`animate-float-slow fixed -top-28 -left-28 w-80 h-80 rounded-full blur-3xl pointer-events-none ${accentConfig.orbOne}`}
      />
      <div
        className={`animate-float-slow fixed -bottom-28 -right-28 w-80 h-80 rounded-full blur-3xl pointer-events-none ${accentConfig.orbTwo}`}
        style={{ animationDelay: '-4s' }}
      />

      {/* Mobile Drawer Backdrop */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-40 bg-slate-950/50 backdrop-blur-xs lg:hidden"
          onClick={() => setMobileOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed lg:sticky top-0 left-0 z-50 h-screen flex flex-col justify-between bg-white/90 dark:bg-slate-900/95 backdrop-blur-xl border-r border-slate-200/80 dark:border-slate-800 transition-all duration-300 ${
          collapsed ? 'lg:w-20' : 'lg:w-64'
        } ${mobileOpen ? 'translate-x-0 w-64' : '-translate-x-full lg:translate-x-0'}`}
      >
        <div className="p-4 space-y-6">
          {/* Brand Row */}
          <div className="flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => goTo('/dashboard')}
              className="flex items-center gap-2.5 text-left cursor-pointer min-w-0"
            >
              <div
                className={`relative w-10 h-10 rounded-xl bg-gradient-to-br ${accentConfig.logoGradient} text-white flex items-center justify-center shadow-md shrink-0`}
              >
                <ShieldCheck className="w-5 h-5" />
                <Sparkles className="w-3 h-3 absolute -top-1 -right-1 text-violet-300" />
              </div>
              {!collapsed && (
                <div className="min-w-0">
                  <p className="text-sm font-bold text-slate-900 dark:text-white truncate">
                    BitMax Auth
                  </p>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                    Security Workspace
                  </p>
                </div>
              )}
            </button>

            <button
              type="button"
              onClick={toggleCollapsed}
              title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
              className="hidden lg:inline-flex p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition cursor-pointer"
            >
              {collapsed ? (
                <PanelLeftOpen className="w-4 h-4" />
              ) : (
                <PanelLeftClose className="w-4 h-4" />
              )}
            </button>

            <button
              type="button"
              onClick={() => setMobileOpen(false)}
              className="lg:hidden p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
              aria-label="Close menu"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Navigation Links */}
          <nav className="space-y-1.5" aria-label="Dashboard Navigation">
            {navItems.map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => goTo(item.to)}
                  title={collapsed ? item.label : undefined}
                  className={`w-full flex items-center justify-between gap-2.5 px-3 py-2.5 rounded-xl text-sm font-semibold transition cursor-pointer ${
                    item.active
                      ? `${accentConfig.softBg} ${accentConfig.textAccent} border shadow-xs`
                      : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100/80 dark:hover:bg-slate-800/80 hover:text-slate-900 dark:hover:text-white border border-transparent'
                  }`}
                >
                  <span className="flex items-center gap-3 min-w-0">
                    <Icon className="w-4 h-4 shrink-0" />
                    {!collapsed && <span className="truncate">{item.label}</span>}
                  </span>
                  {!collapsed && item.badge && (
                    <span className={`px-1.5 py-0.5 rounded-full text-[10px] font-bold ${accentConfig.badgeBg}`}>
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        {/* Bottom User Card + Sign Out */}
        <div className="p-4 border-t border-slate-200/70 dark:border-slate-800 space-y-2.5">
          {!collapsed ? (
            <div className="flex items-center gap-2.5 p-2 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/70 dark:border-slate-700/60">
              <div
                className={`w-9 h-9 rounded-xl bg-gradient-to-br ${activeAvatar.classes} flex items-center justify-center text-sm font-bold shrink-0`}
              >
                {user?.name?.charAt(0).toUpperCase() || 'U'}
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-xs font-bold text-slate-900 dark:text-white truncate">
                  {user?.name || 'User'}
                </p>
                <p className="inline-flex items-center gap-1 text-[11px] text-emerald-600 dark:text-emerald-400 font-medium">
                  <BadgeCheck className="w-3 h-3" />
                  {user?.isVerified ? 'Verified' : 'Pending'}
                </p>
              </div>
            </div>
          ) : (
            <div
              className={`mx-auto w-10 h-10 rounded-xl bg-gradient-to-br ${activeAvatar.classes} flex items-center justify-center text-sm font-bold`}
              title={user?.name}
            >
              {user?.name?.charAt(0).toUpperCase() || 'U'}
            </div>
          )}

          {!confirmLogout ? (
            <button
              type="button"
              onClick={() => setConfirmLogout(true)}
              title="Sign Out"
              className="w-full flex items-center justify-center gap-2 py-2 px-3 rounded-xl bg-rose-50 hover:bg-rose-100 dark:bg-rose-950/40 dark:hover:bg-rose-950/70 text-rose-600 dark:text-rose-400 border border-rose-200 dark:border-rose-900 text-xs font-semibold transition cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5 shrink-0" />
              {!collapsed && <span>Sign Out</span>}
            </button>
          ) : (
            <div className="space-y-1.5 p-2 rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 animate-fade-slide">
              {!collapsed && (
                <p className="text-[11px] font-semibold text-rose-700 dark:text-rose-300 text-center">
                  Confirm sign out?
                </p>
              )}
              <div className="flex gap-1.5">
                <button
                  type="button"
                  onClick={() => setConfirmLogout(false)}
                  className="flex-1 py-1 rounded-lg text-[11px] font-semibold bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700 cursor-pointer"
                >
                  No
                </button>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="flex-1 py-1 rounded-lg text-[11px] font-semibold bg-rose-600 hover:bg-rose-700 text-white cursor-pointer"
                >
                  Yes
                </button>
              </div>
            </div>
          )}
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="relative z-10 flex-1 flex flex-col min-w-0">
        {/* Sticky Top Header */}
        <header className="sticky top-0 z-30 bg-white/75 dark:bg-slate-950/75 backdrop-blur-xl border-b border-slate-200/70 dark:border-slate-800/80 px-4 sm:px-6 lg:px-8 py-3.5">
          <div className="max-w-6xl mx-auto flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <button
                type="button"
                onClick={() => setMobileOpen(true)}
                className="lg:hidden p-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200"
                aria-label="Open navigation menu"
              >
                <Menu className="w-4 h-4" />
              </button>

              <div className="min-w-0">
                <h1 className="text-lg sm:text-xl font-bold text-slate-900 dark:text-white truncate">
                  {title}
                </h1>
                {subtitle && (
                  <p className="text-xs text-slate-500 dark:text-slate-400 truncate hidden sm:block">
                    {subtitle}
                  </p>
                )}
              </div>
            </div>

            <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
              <div className="hidden sm:block">
                <ServerStatusBadge compact />
              </div>

              <button
                type="button"
                onClick={togglePrivacyMode}
                title={privacyMode ? 'Privacy Blur ON' : 'Enable Privacy Blur'}
                className={`inline-flex items-center gap-1.5 px-2.5 py-2 rounded-xl border text-xs font-semibold transition cursor-pointer ${
                  privacyMode
                    ? `${accentConfig.softBg} ${accentConfig.textAccent}`
                    : 'border-slate-200 dark:border-slate-700 bg-white/80 dark:bg-slate-800/90 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700'
                }`}
              >
                {privacyMode ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                <span className="hidden md:inline">{privacyMode ? 'Masked' : 'Privacy'}</span>
              </button>

              <button
                type="button"
                onClick={() => setPaletteOpen(true)}
                title="Quick Actions (Ctrl+K)"
                className="inline-flex items-center gap-1.5 px-2.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white/80 dark:bg-slate-800/90 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 text-xs font-semibold transition cursor-pointer"
              >
                <Command className="w-3.5 h-3.5" />
                <span className="hidden md:inline">Actions</span>
                <kbd className="hidden xl:inline-block px-1.5 py-0.5 text-[10px] rounded bg-slate-100 dark:bg-slate-700 text-slate-500 dark:text-slate-300">
                  Ctrl K
                </kbd>
              </button>

              <ThemeToggle showAccentPicker />
            </div>
          </div>
        </header>

        {/* Page Body */}
        <main className="flex-1 px-4 sm:px-6 lg:px-8 py-6">
          <div className="max-w-6xl mx-auto">{children}</div>
        </main>
      </div>

      {/* Global Command Palette */}
      {paletteOpen && (
        <CommandPalette
          open={paletteOpen}
          onClose={() => setPaletteOpen(false)}
          actions={paletteActions}
        />
      )}
    </div>
  );
};

export default DashboardLayout;
