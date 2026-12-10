import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import toast from 'react-hot-toast';
import { ACCENT_PRESETS } from '../utils/themePresets';

const ThemeContext = createContext(null);

export const ThemeProvider = ({ children }) => {
  const [theme, setTheme] = useState(() => {
    return localStorage.getItem('theme') || 'light';
  });

  const [accent, setAccent] = useState(() => {
    const saved = localStorage.getItem('accent') || 'indigo';
    return ACCENT_PRESETS[saved] ? saved : 'indigo';
  });

  const [privacyMode, setPrivacyMode] = useState(
    () => localStorage.getItem('privacyMode') === 'true'
  );

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    localStorage.setItem('theme', theme);
  }, [theme]);

  useEffect(() => {
    localStorage.setItem('accent', accent);
  }, [accent]);

  const toggleTheme = useCallback(() => {
    setTheme((prev) => (prev === 'light' ? 'dark' : 'light'));
  }, []);

  const togglePrivacyMode = useCallback(() => {
    setPrivacyMode((prev) => {
      const next = !prev;
      localStorage.setItem('privacyMode', String(next));
      toast.success(next ? 'Privacy blur enabled' : 'Privacy blur disabled');
      return next;
    });
  }, []);

  const accentConfig = ACCENT_PRESETS[accent] || ACCENT_PRESETS.indigo;

  return (
    <ThemeContext.Provider
      value={{
        theme,
        setTheme,
        toggleTheme,
        accent,
        setAccent,
        accentConfig,
        privacyMode,
        setPrivacyMode,
        togglePrivacyMode,
      }}
    >
      {children}
    </ThemeContext.Provider>
  );
};

export const useTheme = () => useContext(ThemeContext);
