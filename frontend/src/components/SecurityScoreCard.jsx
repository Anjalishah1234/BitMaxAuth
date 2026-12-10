import { ShieldCheck, CheckCircle2, Circle, ArrowUpRight, Sparkles } from 'lucide-react';
import { useTheme } from '../context/ThemeContext';

const SecurityScoreCard = ({
  user,
  reviewedActivity,
  checkupDone,
  onToggleCheckup,
  onNavigateTab,
}) => {
  const { accentConfig } = useTheme();

  const items = [
    {
      id: 'verified',
      label: 'Email Verified',
      points: 35,
      done: Boolean(user?.isVerified),
      hint: 'Confirmed via 6-digit OTP',
    },
    {
      id: 'password',
      label: 'Password & OTP Ready',
      points: 25,
      done: Boolean(user?.isVerified),
      hint: 'Update password anytime',
      actionLabel: 'Update',
      onAction: () => onNavigateTab('security'),
    },
    {
      id: 'activity',
      label: 'Recent Activity Reviewed',
      points: 20,
      done: reviewedActivity,
      hint: 'Inspect devices & IPs',
      actionLabel: 'Inspect',
      onAction: () => onNavigateTab('history'),
    },
    {
      id: 'checkup',
      label: 'Security Checkup Confirmed',
      points: 20,
      done: checkupDone,
      hint: 'Confirm no unrecognized logins',
      actionLabel: checkupDone ? 'Undo' : 'Confirm',
      onAction: onToggleCheckup,
    },
  ];

  const score = items.reduce((sum, item) => sum + (item.done ? item.points : 0), 0);
  const radius = 34;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (score / 100) * circumference;

  const statusText =
    score === 100
      ? 'Excellent Protection'
      : score >= 80
      ? 'Strong Security'
      : score >= 60
      ? 'Good Standing'
      : 'Needs Attention';

  return (
    <div className="p-4 sm:p-5 rounded-2xl bg-slate-50/90 dark:bg-slate-800/50 border border-slate-200/80 dark:border-slate-700/70 space-y-4">
      <div className="flex items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          {/* Animated Radial Score Gauge */}
          <div className="relative w-20 h-20 shrink-0 flex items-center justify-center">
            <svg className="w-20 h-20 -rotate-90" viewBox="0 0 80 80">
              <circle
                cx="40"
                cy="40"
                r={radius}
                fill="none"
                strokeWidth="7"
                className="stroke-slate-200 dark:stroke-slate-700"
              />
              <circle
                cx="40"
                cy="40"
                r={radius}
                fill="none"
                strokeWidth="7"
                strokeLinecap="round"
                stroke={score === 100 ? '#10b981' : accentConfig.stroke}
                strokeDasharray={circumference}
                strokeDashoffset={strokeDashoffset}
                className="transition-all duration-700 ease-out"
              />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <span className="text-base font-extrabold text-slate-900 dark:text-white leading-none">
                {score}%
              </span>
            </div>
          </div>

          <div>
            <div className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-slate-400">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-500" />
              Security Health
            </div>
            <h3 className="text-base font-bold text-slate-900 dark:text-white mt-0.5 flex items-center gap-1.5">
              {statusText}
              {score === 100 && <Sparkles className="w-4 h-4 text-emerald-500 animate-pulse" />}
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Complete the interactive checklist below to reach 100%.
            </p>
          </div>
        </div>
      </div>

      {/* Interactive Checklist */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
        {items.map((item) => (
          <div
            key={item.id}
            className={`flex items-center justify-between gap-2 p-2.5 rounded-xl border text-xs transition-all ${
              item.done
                ? 'bg-white dark:bg-slate-900/70 border-emerald-200/80 dark:border-emerald-900/60'
                : 'bg-white/70 dark:bg-slate-900/40 border-slate-200 dark:border-slate-700/70'
            }`}
          >
            <div className="flex items-start gap-2 min-w-0">
              {item.done ? (
                <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
              ) : (
                <Circle className="w-4 h-4 text-slate-300 dark:text-slate-600 shrink-0 mt-0.5" />
              )}
              <div className="min-w-0">
                <p className="font-semibold text-slate-800 dark:text-slate-100 truncate">
                  {item.label}
                </p>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                  {item.hint}
                </p>
              </div>
            </div>

            {item.onAction && (
              <button
                type="button"
                onClick={item.onAction}
                className={`inline-flex items-center gap-0.5 px-2 py-1 rounded-lg font-semibold shrink-0 transition cursor-pointer ${
                  item.done
                    ? 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                    : `${accentConfig.softBg} ${accentConfig.textAccent} ${accentConfig.softHover}`
                }`}
              >
                {item.actionLabel}
                <ArrowUpRight className="w-3 h-3" />
              </button>
            )}
          </div>
        ))}
      </div>
    </div>
  );
};

export default SecurityScoreCard;
