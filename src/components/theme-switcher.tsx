/**
 * Purpose: Client-side theme palette switcher allowing users to toggle between the 4 Ediflow color palettes.
 * Inputs: None (reads and persists selection in localStorage under 'ediflow-theme').
 * Outputs: Compact palette button and dropdown menu updating document.documentElement data-theme.
 */

'use client';

import { useEffect, useRef, useState } from 'react';

export type ThemeId = 'petroleo' | 'dark' | 'azul' | 'claro';

interface ThemeOption {
  id: ThemeId;
  label: string;
  swatch: string;
  border: string;
}

const STORAGE_KEY = 'ediflow-theme';

const THEMES: ThemeOption[] = [
  { id: 'petroleo', label: 'Petróleo', swatch: '#2f5d62', border: '#b08d57' },
  { id: 'dark', label: 'Oscuro', swatch: '#0f1419', border: '#3b9a9c' },
  { id: 'azul', label: 'Azul', swatch: '#1d4e89', border: '#0ea5e9' },
  { id: 'claro', label: 'Claro', swatch: '#fafafa', border: '#27272a' },
];

/**
 * Checks whether a raw string matches one of the supported theme identifiers.
 *
 * @param value - Value read from storage or DOM.
 * @returns True if value is a valid ThemeId.
 */
function isValidTheme(value: string | null): value is ThemeId {
  return THEMES.some((theme) => theme.id === value);
}

/**
 * Renders the top-bar palette icon button and dropdown selector for the 4 Ediflow themes.
 *
 * @returns Interactive theme switcher control.
 */
export function ThemeSwitcher() {
  const [open, setOpen] = useState(false);
  const [activeTheme, setActiveTheme] = useState<ThemeId>('petroleo');
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    }
    if (open) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [open]);

  function handleToggle() {
    const current = document.documentElement.getAttribute('data-theme');
    if (isValidTheme(current)) {
      setActiveTheme(current);
    }
    setOpen((prev) => !prev);
  }

  function selectTheme(themeId: ThemeId) {
    setActiveTheme(themeId);
    document.documentElement.setAttribute('data-theme', themeId);
    try {
      window.localStorage.setItem(STORAGE_KEY, themeId);
    } catch {
      // Ignore storage errors in restricted browsing contexts.
    }
    setOpen(false);
  }

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={handleToggle}
        aria-label="Cambiar paleta de colores"
        aria-expanded={open}
        className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-border bg-surface-card text-muted-foreground transition-colors hover:border-border-strong hover:bg-surface-subtle hover:text-foreground"
      >
        <svg
          width="18"
          height="18"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.7"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <circle cx="13.5" cy="6.5" r=".5" fill="currentColor" />
          <circle cx="17.5" cy="10.5" r=".5" fill="currentColor" />
          <circle cx="8.5" cy="7.5" r=".5" fill="currentColor" />
          <circle cx="6.5" cy="12.5" r=".5" fill="currentColor" />
          <path d="M12 2C6.5 2 2 6.5 2 12s4.5 10 10 10c.926 0 1.648-.746 1.648-1.688 0-.437-.18-.835-.437-1.125-.29-.289-.438-.652-.438-1.125a1.64 1.64 0 0 1 1.668-1.668h1.996c3.051 0 5.555-2.503 5.555-5.554C21.965 6.012 17.461 2 12 2z" />
        </svg>
      </button>

      {open ? (
        <div
          role="menu"
          className="absolute right-0 z-50 mt-2 w-44 rounded-xl border border-border bg-surface-card p-1.5 shadow-lg"
        >
          {THEMES.map((theme) => {
            const isSelected = theme.id === activeTheme;
            return (
              <button
                key={theme.id}
                type="button"
                role="menuitem"
                onClick={() => selectTheme(theme.id)}
                className={`flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-sm transition-colors ${
                  isSelected
                    ? 'bg-primary-soft font-semibold text-primary-soft-foreground'
                    : 'text-foreground hover:bg-surface-subtle'
                }`}
              >
                <span
                  className="h-4 w-4 shrink-0 rounded-full border-2"
                  style={{ backgroundColor: theme.swatch, borderColor: theme.border }}
                  aria-hidden="true"
                />
                <span>{theme.label}</span>
              </button>
            );
          })}
        </div>
      ) : null}
    </div>
  );
}
