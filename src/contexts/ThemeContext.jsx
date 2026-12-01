import React, { createContext, useContext, useEffect, useState } from 'react';
import { useAuth } from './AuthContext';

const ThemeContext = createContext();

export const AURORA_THEMES = {
  emerald: {
    id: 'emerald',
    name: 'Emerald Teal',
    swatch: 'from-teal-400 via-emerald-500 to-cyan-500',
    dot: 'bg-teal-400',
    blobs: [
      'radial-gradient(circle, rgba(20, 184, 166, 0.85) 0%, rgba(16, 185, 129, 0.5) 45%, transparent 70%)',
      'radial-gradient(circle, rgba(99, 102, 241, 0.85) 0%, rgba(168, 85, 247, 0.5) 50%, transparent 70%)',
      'radial-gradient(circle, rgba(236, 72, 153, 0.75) 0%, rgba(217, 70, 239, 0.4) 50%, transparent 70%)',
      'radial-gradient(circle, rgba(14, 165, 233, 0.8) 0%, rgba(20, 184, 166, 0.45) 50%, transparent 70%)',
    ],
  },
  cosmic: {
    id: 'cosmic',
    name: 'Cosmic Violet',
    swatch: 'from-violet-500 via-fuchsia-500 to-indigo-500',
    dot: 'bg-violet-400',
    blobs: [
      'radial-gradient(circle, rgba(139, 92, 246, 0.9) 0%, rgba(99, 102, 241, 0.55) 45%, transparent 70%)',
      'radial-gradient(circle, rgba(217, 70, 239, 0.85) 0%, rgba(168, 85, 247, 0.5) 50%, transparent 70%)',
      'radial-gradient(circle, rgba(244, 63, 94, 0.7) 0%, rgba(236, 72, 153, 0.4) 50%, transparent 70%)',
      'radial-gradient(circle, rgba(79, 70, 229, 0.85) 0%, rgba(124, 58, 237, 0.45) 50%, transparent 70%)',
    ],
  },
  sunset: {
    id: 'sunset',
    name: 'Sunset Gold',
    swatch: 'from-amber-400 via-orange-500 to-rose-500',
    dot: 'bg-amber-400',
    blobs: [
      'radial-gradient(circle, rgba(245, 158, 11, 0.85) 0%, rgba(249, 115, 22, 0.5) 45%, transparent 70%)',
      'radial-gradient(circle, rgba(244, 63, 94, 0.8) 0%, rgba(236, 72, 153, 0.48) 50%, transparent 70%)',
      'radial-gradient(circle, rgba(251, 191, 36, 0.75) 0%, rgba(245, 158, 11, 0.4) 50%, transparent 70%)',
      'radial-gradient(circle, rgba(234, 88, 12, 0.8) 0%, rgba(225, 29, 72, 0.42) 50%, transparent 70%)',
    ],
  },
  arctic: {
    id: 'arctic',
    name: 'Arctic Cyan',
    swatch: 'from-cyan-300 via-sky-400 to-blue-600',
    dot: 'bg-cyan-400',
    blobs: [
      'radial-gradient(circle, rgba(6, 182, 212, 0.9) 0%, rgba(56, 189, 248, 0.52) 45%, transparent 70%)',
      'radial-gradient(circle, rgba(59, 130, 246, 0.85) 0%, rgba(37, 99, 235, 0.5) 50%, transparent 70%)',
      'radial-gradient(circle, rgba(45, 212, 191, 0.78) 0%, rgba(14, 165, 233, 0.42) 50%, transparent 70%)',
      'radial-gradient(circle, rgba(125, 211, 252, 0.8) 0%, rgba(2, 132, 199, 0.45) 50%, transparent 70%)',
    ],
  },
};

export function useTheme() {
  return useContext(ThemeContext);
}

export function ThemeProvider({ children }) {
  const { user } = useAuth();
  const [isDarkMode, setIsDarkMode] = useState(false);
  const [auroraTheme, setAuroraThemeState] = useState(() => {
    const saved = localStorage.getItem('app-aurora-theme');
    return saved && AURORA_THEMES[saved] ? saved : 'emerald';
  });

  // Initialize theme tracking
  useEffect(() => {
    const savedTheme = localStorage.getItem('app-theme');
    const prefersDark = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
    
    if (savedTheme === 'dark' || (!savedTheme && prefersDark)) {
      setIsDarkMode(true);
    } else {
      setIsDarkMode(false);
    }
  }, []);

  // Apply theme only if user is logged in
  useEffect(() => {
    if (!user) {
      document.documentElement.classList.remove('dark');
      return;
    }
    
    if (isDarkMode) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [isDarkMode, user]);

  const toggleDarkMode = () => {
    setIsDarkMode((prev) => {
      const next = !prev;
      localStorage.setItem('app-theme', next ? 'dark' : 'light');
      return next;
    });
  };

  const setAuroraTheme = (themeId) => {
    if (!AURORA_THEMES[themeId]) return;
    setAuroraThemeState(themeId);
    localStorage.setItem('app-aurora-theme', themeId);
  };

  const cycleAuroraTheme = () => {
    const keys = Object.keys(AURORA_THEMES);
    const nextIndex = (keys.indexOf(auroraTheme) + 1) % keys.length;
    setAuroraTheme(keys[nextIndex]);
  };

  return (
    <ThemeContext.Provider value={{ isDarkMode, toggleDarkMode, auroraTheme, setAuroraTheme, cycleAuroraTheme }}>
      {children}
    </ThemeContext.Provider>
  );
}
