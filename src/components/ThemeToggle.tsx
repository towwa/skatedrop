import React from 'react';
import { useThemeContext } from '../context/ThemeContext';

export function ThemeToggle() {
  const { theme, resolvedTheme, toggleTheme, isSystemTheme } = useThemeContext();

  return (
    <button
      onClick={toggleTheme}
      className="theme-btn-secondary hover:theme-bg-tertiary transition-colors duration-200 p-2 rounded-lg"
      title={
        isSystemTheme
          ? `Following system preference (${resolvedTheme} mode)`
          : `Switch to ${resolvedTheme === 'light' ? 'dark' : 'light'} mode`
      }
      aria-label={`Switch to ${resolvedTheme === 'light' ? 'dark' : 'light'} mode`}
    >
      {resolvedTheme === 'light' ? (
        // Moon icon for dark mode
        <svg
          className="w-5 h-5"
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
          strokeWidth={2}
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M20.354 15.354A9 9 0 018.646 3.646 9.003 9.003 0 0012 21a9.003 9.003 0 008.354-5.646z"
          />
        </svg>
      ) : (
        // Sun icon for light mode
        <svg
          className="w-5 h-5"
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
          strokeWidth={2}
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M12 3v1m0 16v1m9-9h-1M4 12H3m15.364 6.364l-.707-.707M6.343 6.343l-.707-.707m12.728 0l-.707.707M6.343 17.657l-.707.707M16 12a4 4 0 11-8 0 4 4 0 018 0z"
          />
        </svg>
      )}

      {/* System indicator dot */}
      {isSystemTheme && (
        <div className="absolute -top-1 -right-1 w-2 h-2 bg-blue-500 rounded-full border border-white dark:border-slate-800" />
      )}
    </button>
  );
}