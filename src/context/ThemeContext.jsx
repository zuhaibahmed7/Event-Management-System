import React, { createContext, useContext, useEffect, useState } from 'react';
import { THEME_MODES, THEME_TOKENS } from '../styles/theme.js';

const STORAGE_KEY = 'campushub-theme';
const ThemeContext = createContext(null);

function getInitialTheme() {
  if (typeof window === 'undefined') return THEME_MODES.DARK;
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    if (saved === THEME_MODES.LIGHT || saved === THEME_MODES.DARK) {
      return saved;
    }
  } catch {
    // Ignore storage access errors in restricted frames
  }
  if (window.matchMedia && window.matchMedia('(prefers-color-scheme: light)').matches) {
    return THEME_MODES.LIGHT;
  }
  return THEME_MODES.DARK;
}

export function ThemeProvider({ children }) {
  const [theme, setTheme] = useState(getInitialTheme);

  useEffect(() => {
    if (typeof document === 'undefined') return;
    const root = document.documentElement;
    root.setAttribute('data-theme', theme);

    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) {
      metaTheme.setAttribute(
        'content',
        theme === THEME_MODES.LIGHT ? THEME_TOKENS.light.bgBase : THEME_TOKENS.dark.bgBase
      );
    }

    try {
      window.localStorage.setItem(STORAGE_KEY, theme);
    } catch {
      // Safe fallback to in-memory state
    }
  }, [theme]);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mql = window.matchMedia('(prefers-color-scheme: light)');
    const onSystemChange = (e) => {
      try {
        const saved = window.localStorage.getItem(STORAGE_KEY);
        if (!saved) {
          setTheme(e.matches ? THEME_MODES.LIGHT : THEME_MODES.DARK);
        }
      } catch {
        setTheme(e.matches ? THEME_MODES.LIGHT : THEME_MODES.DARK);
      }
    };
    mql.addEventListener?.('change', onSystemChange);
    return () => mql.removeEventListener?.('change', onSystemChange);
  }, []);

  const toggleTheme = () => {
    setTheme((prev) => (prev === THEME_MODES.DARK ? THEME_MODES.LIGHT : THEME_MODES.DARK));
  };

  return (
    <ThemeContext.Provider
      value={{
        theme,
        isLight: theme === THEME_MODES.LIGHT,
        isDark: theme === THEME_MODES.DARK,
        setTheme,
        toggleTheme,
        tokens: THEME_TOKENS[theme] || THEME_TOKENS.dark,
      }}
    >
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  const ctx = useContext(ThemeContext);
  if (!ctx) {
    throw new Error('useTheme must be used within ThemeProvider');
  }
  return ctx;
}
