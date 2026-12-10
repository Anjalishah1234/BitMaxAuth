import { useState, useRef, useEffect } from 'react';
import { ShieldCheck, Sparkles, Lock, KeyRound, ShieldAlert } from 'lucide-react';
import ThemeToggle from './ThemeToggle';
import ServerStatusBadge from './ServerStatusBadge';
import { useTheme } from '../context/ThemeContext';

const SECURITY_PILLS = [
  {
    id: 'otp',
    icon: KeyRound,
    label: 'Email OTP',
    detail: '5-minute expiring one-time passcodes with resend cooldown protection.',
  },
  {
    id: 'jwt',
    icon: Lock,
    label: 'JWT + Refresh',
    detail: 'Short-lived access tokens with automatic silent token rotation.',
  },
  {
    id: 'guard',
    icon: ShieldAlert,
    label: 'Brute-Force Guard',
    detail: 'Automatic temporary lockout after repeated invalid login attempts.',
  },
];

const AuthCard = ({ title, subtitle, shakeKey = 0, children }) => {
  const { accentConfig } = useTheme();
  const [spotlight, setSpotlight] = useState({ x: 50, y: 20, active: false });
  const [activePill, setActivePill] = useState(null);
  const cardRef = useRef(null);

  useEffect(() => {
    const el = cardRef.current;
    if (!el || shakeKey === 0) return;
    el.classList.remove('animate-shake');
    void el.offsetWidth;
    el.classList.add('animate-shake');
  }, [shakeKey]);

  const handleMouseMove = (e) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * 100;
    const y = ((e.clientY - rect.top) / rect.height) * 100;
    setSpotlight({ x, y, active: true });
  };

  return (
    <div className="relative min-h-screen flex flex-col items-center justify-center px-4 py-12 overflow-hidden">
      {/* Animated Ambient Background Orbs */}
      <div
        className={`animate-float-slow absolute -top-24 -left-24 w-80 h-80 rounded-full blur-3xl pointer-events-none ${accentConfig.orbOne}`}
      />
      <div
        className={`animate-float-slow absolute -bottom-24 -right-24 w-80 h-80 rounded-full blur-3xl pointer-events-none ${accentConfig.orbTwo}`}
        style={{ animationDelay: '-4.5s' }}
      />

      {/* Top Controls Bar */}
      <div className="fixed top-4 left-4 right-4 sm:top-6 sm:left-6 sm:right-6 z-20 flex items-center justify-between pointer-events-none">
        <div className="pointer-events-auto">
          <ServerStatusBadge />
        </div>
        <div className="pointer-events-auto">
          <ThemeToggle showAccentPicker />
        </div>
      </div>

      {/* Authentication Card */}
      <div
        ref={cardRef}
        onMouseMove={handleMouseMove}
        onMouseLeave={() => setSpotlight((prev) => ({ ...prev, active: false }))}
        className="relative z-10 w-full max-w-md bg-white/95 dark:bg-slate-900/95 backdrop-blur-xl rounded-3xl shadow-2xl border border-white/80 dark:border-slate-800 p-7 sm:p-9 transition-all duration-300 mt-8 sm:mt-0 overflow-hidden animate-fade-slide"
      >
        {/* Interactive subtle spotlight */}
        <div
          className="pointer-events-none absolute inset-0 transition-opacity duration-300"
          style={{
            opacity: spotlight.active ? 1 : 0,
            background: `radial-gradient(360px circle at ${spotlight.x}% ${spotlight.y}%, rgba(99, 102, 241, 0.08), transparent 65%)`,
          }}
        />

        {/* Logo & Header */}
        <div className="relative flex flex-col items-center text-center mb-7">
          <div
            className={`relative w-16 h-16 rounded-2xl bg-gradient-to-br ${accentConfig.logoGradient} text-white flex items-center justify-center shadow-lg mb-5 transition-transform duration-300 hover:scale-105 hover:rotate-2`}
          >
            <ShieldCheck className="w-9 h-9" />
            <Sparkles className="absolute -top-2 -right-2 w-5 h-5 text-violet-400 dark:text-violet-300 animate-pulse" />
          </div>

          <h1 className="text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
            {title}
          </h1>

          {subtitle && (
            <p className="text-sm sm:text-base text-slate-500 dark:text-slate-400 mt-2">
              {subtitle}
            </p>
          )}
        </div>

        <div className="relative">{children}</div>

        {/* Interactive Security Trust Strip */}
        <div className="relative mt-6 pt-5 border-t border-slate-100 dark:border-slate-800/80">
          <div className="flex flex-wrap items-center justify-center gap-2">
            {SECURITY_PILLS.map((pill) => {
              const Icon = pill.icon;
              const isSelected = activePill === pill.id;
              return (
                <button
                  key={pill.id}
                  type="button"
                  onClick={() => setActivePill(isSelected ? null : pill.id)}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-medium border transition cursor-pointer ${
                    isSelected
                      ? `${accentConfig.softBg} ${accentConfig.textAccent}`
                      : 'bg-slate-50 dark:bg-slate-800/70 border-slate-200/80 dark:border-slate-700/80 text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
                  }`}
                >
                  <Icon className="w-3 h-3" />
                  {pill.label}
                </button>
              );
            })}
          </div>

          {activePill && (
            <p className="animate-fade-slide mt-2.5 text-center text-xs text-slate-500 dark:text-slate-400 bg-slate-50 dark:bg-slate-800/70 rounded-xl px-3 py-2 border border-slate-200/70 dark:border-slate-700/70">
              {SECURITY_PILLS.find((p) => p.id === pill.id)?.detail}
            </p>
          )}
        </div>
      </div>
    </div>
  );
};

export default AuthCard;
