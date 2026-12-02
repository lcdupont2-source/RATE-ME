'use client';

import { createContext, useContext, useEffect, useState, useCallback, useRef } from 'react';

export type ThemeMode = 'dark' | 'light';

const STORAGE_KEY = 'rateme-theme';

type ThemeContextValue = {
  theme: ThemeMode;
  setTheme: (next: ThemeMode) => void;
  toggleTheme: () => void;
};

const ThemeContext = createContext<ThemeContextValue>({
  theme: 'dark',
  setTheme: () => {},
  toggleTheme: () => {},
});

function applyDomTheme(mode: ThemeMode) {
  if (typeof document === 'undefined') return;
  document.documentElement.setAttribute('data-theme', mode);
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) {
    meta.setAttribute('content', mode === 'light' ? '#ffffff' : '#000000');
  }
}

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [theme, setThemeState] = useState<ThemeMode>('dark');
  const transitionTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const runSmoothTransition = useCallback((next: ThemeMode) => {
    if (typeof document !== 'undefined') {
      const root = document.documentElement;
      root.classList.add('theme-transitioning');
      if (transitionTimerRef.current) clearTimeout(transitionTimerRef.current);
      transitionTimerRef.current = setTimeout(() => {
        root.classList.remove('theme-transitioning');
      }, 560);
    }
    applyDomTheme(next);
  }, []);

  useEffect(() => {
    return () => {
      if (transitionTimerRef.current) clearTimeout(transitionTimerRef.current);
    };
  }, []);

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY);
      if (saved === 'light' || saved === 'dark') {
        applyDomTheme(saved);
        queueMicrotask(() => setThemeState(saved));
      } else {
        applyDomTheme('dark');
      }
    } catch {
      applyDomTheme('dark');
    }
  }, []);

  const setTheme = useCallback(
    (next: ThemeMode) => {
      setThemeState((prev) => {
        if (prev === next) return prev;
        runSmoothTransition(next);
        try {
          window.localStorage.setItem(STORAGE_KEY, next);
        } catch {
          // Ignore storage quota / private mode errors
        }
        return next;
      });
    },
    [runSmoothTransition]
  );

  const toggleTheme = useCallback(() => {
    setThemeState((prev) => {
      const next: ThemeMode = prev === 'dark' ? 'light' : 'dark';
      runSmoothTransition(next);
      try {
        window.localStorage.setItem(STORAGE_KEY, next);
      } catch {
        // Ignore
      }
      return next;
    });
  }, [runSmoothTransition]);

  return (
    <ThemeContext.Provider value={{ theme, setTheme, toggleTheme }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  return useContext(ThemeContext);
}
