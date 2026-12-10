import { useState, useRef, useEffect } from 'react';
import { Sun, Moon, Palette, Check } from 'lucide-react';
import { useTheme } from '../context/ThemeContext';
import { ACCENT_PRESETS } from '../utils/themePresets';

const ThemeToggle = ({ showAccentPicker = false }) => {
  const { theme, toggleTheme, accent, setAccent } = useTheme();
  const [open, setOpen] = useState(false);
  const menuRef = useRef(null);

  useEffect(() => {
    if (!open) return;
    const handleOutside = (e) => {
      if (menuRef.current && !menuRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, [open]);

  return (
    <div className="relative flex items-center gap-1.5" ref={menuRef}>
      {showAccentPicker && (
        <button
          type="button"
          onClick={() => setOpen((prev) => !prev)}
          aria-label="Choose Accent Color"
          title="Change Accent Color"
          className="p-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white/80 dark:bg-slate-800/90 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 transition active:scale-95 cursor-pointer"
        >
          <Palette className="w-4 h-4" />
        </button>
      )}

      <button
        type="button"
        onClick={toggleTheme}
        aria-label="Toggle Light/Dark Mode"
        className="p-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white/80 dark:bg-slate-800/90 text-slate-600 dark:text-amber-400 hover:bg-slate-100 dark:hover:bg-slate-700 transition active:scale-95 cursor-pointer"
        title={theme === 'light' ? 'Switch to Dark Mode' : 'Switch to Light Mode'}
      >
        {theme === 'light' ? (
          <Moon className="w-4 h-4 transition-transform duration-300" />
        ) : (
          <Sun className="w-4 h-4 transition-transform duration-300" />
        )}
      </button>

      {showAccentPicker && open && (
        <div className="animate-pop-in absolute right-0 top-12 z-50 w-44 rounded-2xl border border-slate-200 dark:border-slate-700 bg-white/95 dark:bg-slate-900/95 backdrop-blur-xl shadow-xl p-2.5">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 px-1.5 pb-2">
            Accent Color
          </p>
          <div className="grid grid-cols-5 gap-1.5 px-1 pb-1">
            {Object.values(ACCENT_PRESETS).map((preset) => {
              const selected = accent === preset.id;
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => {
                    setAccent(preset.id);
                    setOpen(false);
                  }}
                  title={preset.label}
                  aria-label={`Set ${preset.label} accent`}
                  className={`w-6 h-6 rounded-full ${preset.swatch} flex items-center justify-center transition-transform hover:scale-110 cursor-pointer ${
                    selected ? 'ring-2 ring-offset-2 ring-slate-400 dark:ring-slate-500 dark:ring-offset-slate-900' : ''
                  }`}
                >
                  {selected && <Check className="w-3.5 h-3.5 text-white" />}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};

export default ThemeToggle;
