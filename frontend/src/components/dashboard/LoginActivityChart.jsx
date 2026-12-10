import { useState, useMemo } from 'react';
import { BarChart3, Monitor, KeyRound, Lock } from 'lucide-react';
import { useTheme } from '../../context/ThemeContext';

const parseBrowser = (ua = '') => {
  if (!ua || ua === 'Unknown') return 'Unknown';
  if (ua.includes('Edg')) return 'Edge';
  if (ua.includes('Chrome')) return 'Chrome';
  if (ua.includes('Firefox')) return 'Firefox';
  if (ua.includes('Safari')) return 'Safari';
  return 'Other';
};

const parseOs = (ua = '') => {
  if (!ua || ua === 'Unknown') return 'Unknown';
  if (ua.includes('Windows')) return 'Windows';
  if (ua.includes('Android')) return 'Android';
  if (ua.includes('iPhone') || ua.includes('iPad')) return 'iOS';
  if (ua.includes('Mac')) return 'macOS';
  if (ua.includes('Linux')) return 'Linux';
  return 'Other';
};

const LoginActivityChart = ({ loginHistory = [] }) => {
  const { accentConfig } = useTheme();
  const [viewMode, setViewMode] = useState('timeline'); // 'timeline' | 'devices'
  const [selectedDayIdx, setSelectedDayIdx] = useState(6);

  const [today] = useState(() => new Date());

  const daysData = useMemo(() => {
    const days = Array.from({ length: 7 }, (_, i) => {
      const d = new Date(today);
      d.setDate(today.getDate() - (6 - i));
      const key = d.toISOString().slice(0, 10);
      return {
        key,
        shortLabel: d.toLocaleDateString(undefined, { weekday: 'short' }),
        fullLabel: d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' }),
        password: 0,
        otp: 0,
        total: 0,
      };
    });

    const dayMap = new Map(days.map((d) => [d.key, d]));

    for (const entry of loginHistory) {
      if (!entry?.loggedInAt) continue;
      const key = new Date(entry.loggedInAt).toISOString().slice(0, 10);
      const target = dayMap.get(key);
      if (target) {
        if (entry.method === 'otp') target.otp += 1;
        else target.password += 1;
        target.total += 1;
      }
    }

    return days;
  }, [loginHistory, today]);

  const maxCount = Math.max(1, ...daysData.map((d) => d.total));
  const activeDay = daysData[selectedDayIdx] || daysData[6];

  const deviceStats = useMemo(() => {
    const total = loginHistory.length || 1;
    const browserCounts = {};
    const osCounts = {};

    for (const entry of loginHistory) {
      const b = parseBrowser(entry.userAgent);
      const o = parseOs(entry.userAgent);
      browserCounts[b] = (browserCounts[b] || 0) + 1;
      osCounts[o] = (osCounts[o] || 0) + 1;
    }

    const toSortedList = (map) =>
      Object.entries(map)
        .sort((a, b) => b[1] - a[1])
        .map(([name, count]) => ({
          name,
          count,
          pct: Math.round((count / total) * 100),
        }));

    return {
      browsers: toSortedList(browserCounts),
      platforms: toSortedList(osCounts),
    };
  }, [loginHistory]);

  return (
    <div className="bg-white/95 dark:bg-slate-900/95 backdrop-blur-xl rounded-3xl border border-slate-200/80 dark:border-slate-800 p-5 sm:p-6 shadow-sm space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <div className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-slate-400">
            <BarChart3 className="w-3.5 h-3.5" />
            Auth Analytics
          </div>
          <h2 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white mt-0.5">
            {viewMode === 'timeline' ? '7-Day Sign-In Activity' : 'Device & Platform Split'}
          </h2>
        </div>

        <div className="inline-flex p-1 bg-slate-100 dark:bg-slate-800 rounded-xl self-start sm:self-auto">
          <button
            type="button"
            onClick={() => setViewMode('timeline')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer ${
              viewMode === 'timeline'
                ? `bg-white dark:bg-slate-700 ${accentConfig.textAccent} shadow-xs`
                : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            7-Day Chart
          </button>
          <button
            type="button"
            onClick={() => setViewMode('devices')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer ${
              viewMode === 'devices'
                ? `bg-white dark:bg-slate-700 ${accentConfig.textAccent} shadow-xs`
                : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            Devices
          </button>
        </div>
      </div>

      {viewMode === 'timeline' ? (
        <div className="space-y-4 animate-fade-slide">
          {/* Interactive Selected Day Readout */}
          <div className="flex flex-wrap items-center justify-between gap-2 p-3 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/70 dark:border-slate-700/70 text-xs">
            <span className="font-semibold text-slate-700 dark:text-slate-200">
              {activeDay.fullLabel}:{' '}
              <strong className="text-slate-900 dark:text-white">
                {activeDay.total} login{activeDay.total === 1 ? '' : 's'}
              </strong>
            </span>
            <div className="flex items-center gap-3">
              <span className="inline-flex items-center gap-1 text-slate-600 dark:text-slate-300">
                <Lock className="w-3 h-3 text-indigo-500" />
                Password: <strong>{activeDay.password}</strong>
              </span>
              <span className="inline-flex items-center gap-1 text-slate-600 dark:text-slate-300">
                <KeyRound className="w-3 h-3 text-violet-500" />
                OTP: <strong>{activeDay.otp}</strong>
              </span>
            </div>
          </div>

          {/* Bar Chart */}
          <div className="grid grid-cols-7 gap-2 sm:gap-3 items-end h-44 pt-4 px-1">
            {daysData.map((day, idx) => {
              const heightPct = day.total === 0 ? 8 : Math.max(16, Math.round((day.total / maxCount) * 100));
              const pwdShare = day.total > 0 ? Math.round((day.password / day.total) * 100) : 0;
              const isSelected = idx === selectedDayIdx;

              return (
                <button
                  key={day.key}
                  type="button"
                  onClick={() => setSelectedDayIdx(idx)}
                  onMouseEnter={() => setSelectedDayIdx(idx)}
                  className="group flex flex-col items-center gap-2 h-full justify-end cursor-pointer focus:outline-none"
                >
                  <span
                    className={`text-[11px] font-bold transition ${
                      isSelected
                        ? accentConfig.textAccent
                        : 'text-slate-400 group-hover:text-slate-700 dark:group-hover:text-slate-200'
                    }`}
                  >
                    {day.total}
                  </span>

                  <div className="w-full max-w-10 h-28 flex items-end justify-center">
                    <div
                      style={{ height: `${heightPct}%` }}
                      className={`w-full rounded-xl overflow-hidden flex flex-col justify-end transition-all duration-300 ${
                        day.total === 0
                          ? 'bg-slate-100 dark:bg-slate-800'
                          : isSelected
                          ? 'ring-2 ring-offset-2 ring-indigo-500/40 dark:ring-offset-slate-900 shadow-md scale-[1.04]'
                          : 'opacity-85 group-hover:opacity-100'
                      }`}
                    >
                      {day.total > 0 && (
                        <>
                          {day.otp > 0 && (
                            <div
                              style={{ height: `${100 - pwdShare}%` }}
                              className="w-full bg-violet-400 dark:bg-violet-500 transition-all"
                            />
                          )}
                          {day.password > 0 && (
                            <div
                              style={{ height: `${pwdShare}%` }}
                              className={`w-full ${accentConfig.progressBar} transition-all`}
                            />
                          )}
                        </>
                      )}
                    </div>
                  </div>

                  <span
                    className={`text-[11px] font-semibold ${
                      isSelected
                        ? 'text-slate-900 dark:text-white'
                        : 'text-slate-500 dark:text-slate-400'
                    }`}
                  >
                    {day.shortLabel}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 animate-fade-slide">
          {loginHistory.length === 0 ? (
            <div className="sm:col-span-2 py-8 text-center text-sm text-slate-400">
              No device history available yet.
            </div>
          ) : (
            <>
              <div className="space-y-3 p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200/70 dark:border-slate-700/70">
                <p className="text-xs font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                  <Monitor className="w-3.5 h-3.5" /> Browsers
                </p>
                {deviceStats.browsers.map((b) => (
                  <div key={b.name} className="space-y-1">
                    <div className="flex justify-between text-xs font-medium">
                      <span className="text-slate-700 dark:text-slate-200">{b.name}</span>
                      <span className="text-slate-500 dark:text-slate-400">
                        {b.count} ({b.pct}%)
                      </span>
                    </div>
                    <div className="h-2 rounded-full bg-slate-200 dark:bg-slate-700 overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all duration-500 ${accentConfig.progressBar}`}
                        style={{ width: `${b.pct}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>

              <div className="space-y-3 p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200/70 dark:border-slate-700/70">
                <p className="text-xs font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                  <Monitor className="w-3.5 h-3.5" /> Operating Systems
                </p>
                {deviceStats.platforms.map((p) => (
                  <div key={p.name} className="space-y-1">
                    <div className="flex justify-between text-xs font-medium">
                      <span className="text-slate-700 dark:text-slate-200">{p.name}</span>
                      <span className="text-slate-500 dark:text-slate-400">
                        {p.count} ({p.pct}%)
                      </span>
                    </div>
                    <div className="h-2 rounded-full bg-slate-200 dark:bg-slate-700 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-emerald-500 transition-all duration-500"
                        style={{ width: `${p.pct}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
};

export default LoginActivityChart;
