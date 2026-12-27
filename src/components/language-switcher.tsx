'use client';

/**
 * Purpose: Client-side language switcher that persists the selected locale in a cookie and refreshes SSR output.
 * Inputs: Current active locale and accessible label.
 * Outputs: Interactive ES/EN selector button.
 */

import { useRouter } from 'next/navigation';
import { LOCALE_COOKIE_NAME, type Locale } from '@/lib/i18n';

interface LanguageSwitcherProps {
  currentLocale: Locale;
  label: string;
}

const ONE_YEAR_SECONDS = 60 * 60 * 24 * 365;

/**
 * Renders a compact ES / EN language toggle persisted via cookie.
 *
 * @param props - Current locale and accessible label.
 * @returns Language selector UI control.
 */
export function LanguageSwitcher({ currentLocale, label }: LanguageSwitcherProps) {
  const router = useRouter();

  const handleSelect = (locale: Locale) => {
    if (locale === currentLocale) {
      return;
    }
    document.cookie = `${LOCALE_COOKIE_NAME}=${locale}; path=/; max-age=${ONE_YEAR_SECONDS}; SameSite=Lax`;
    router.refresh();
  };

  return (
    <div
      role="group"
      aria-label={label}
      className="inline-flex h-9 items-center rounded-lg border border-border bg-surface-card p-0.5 text-xs font-semibold"
    >
      {(['es', 'en'] as const).map((locale) => {
        const active = locale === currentLocale;
        return (
          <button
            key={locale}
            type="button"
            onClick={() => handleSelect(locale)}
            aria-pressed={active}
            className={`rounded-md px-2 py-1 uppercase transition-colors ${
              active
                ? 'bg-primary-soft text-primary-soft-foreground'
                : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            {locale}
          </button>
        );
      })}
    </div>
  );
}
