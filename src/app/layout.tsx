/**
 * Purpose: Root layout configuring Manrope/Fragment Mono fonts, theme initialization, and shared Ediflow header.
 * Inputs: Child route content.
 * Outputs: Full HTML document shell supporting the 4 Ediflow color palettes.
 */

import type { Metadata } from 'next';
import { Suspense } from 'react';
import { connection } from 'next/server';
import Link from 'next/link';
import { Fragment_Mono, Manrope } from 'next/font/google';
import { ThemeSwitcher } from '@/components/theme-switcher';
import { LanguageSwitcher } from '@/components/language-switcher';
import { Logo } from '@/components/ui/logo';
import { UserMenu } from '@/components/ui/user-menu';
import { DEFAULT_LOCALE, getDictionary } from '@/lib/i18n';
import { getServerLocale } from '@/lib/i18n/server';
import { createClient } from '@/lib/supabase/server';
import './globals.css';

const manrope = Manrope({
  variable: '--font-manrope',
  subsets: ['latin'],
});

const fragmentMono = Fragment_Mono({
  variable: '--font-fragment-mono',
  weight: '400',
  subsets: ['latin'],
});

const t = getDictionary(DEFAULT_LOCALE);

export const metadata: Metadata = {
  title: t.common.appName,
  description: t.common.appTagline,
};

const THEME_INIT_SCRIPT = `(function(){try{var k='ediflow-theme';var v=localStorage.getItem(k);var ok=['petroleo','dark','azul','claro'];document.documentElement.setAttribute('data-theme',ok.indexOf(v)!==-1?v:'petroleo');}catch(e){document.documentElement.setAttribute('data-theme','petroleo');}})();`;

/**
 * Root application layout wrapping every route in the Ediflow shell.
 *
 * @param props - Next.js layout children.
 * @returns The rendered HTML root document.
 */
async function HeaderNav() {
  await connection();
  const [locale, supabase] = await Promise.all([getServerLocale(), createClient()]);
  const { data } = await supabase.auth.getUser();
  const user = data.user;
  const dict = getDictionary(locale);

  return (
    <nav className="flex items-center gap-3">
      <LanguageSwitcher currentLocale={locale} label={dict.common.languageLabel} />
      <ThemeSwitcher />
      {user?.email ? (
        <UserMenu
          email={user.email}
          selectPropertyLabel={dict.nav.selectProperty}
          signOutLabel={dict.common.signOut}
          signingOutLabel={dict.common.signingOut}
        />
      ) : (
        <Link
          href="/login"
          className="inline-flex h-9 items-center justify-center rounded-lg bg-primary px-4 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary-hover"
        >
          {dict.common.signIn}
        </Link>
      )}
    </nav>
  );
}

/**
 * Root application layout wrapping every route in the Ediflow shell.
 *
 * @param props - Next.js layout children.
 * @returns The rendered HTML root document.
 */
export default function RootLayout({ children }: LayoutProps<'/'>) {
  return (
    <html
      lang={DEFAULT_LOCALE}
      data-theme="petroleo"
      suppressHydrationWarning
      className={`${manrope.variable} ${fragmentMono.variable} h-full antialiased`}
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
      </head>
      <body className="flex min-h-full flex-col bg-background text-foreground">
        <header className="sticky top-0 z-40 border-b border-border bg-surface-card/95 backdrop-blur-sm">
          <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-6">
            <Link href="/" className="transition-opacity hover:opacity-90">
              <Logo label={t.common.appName} />
            </Link>
            <Suspense
              fallback={
                <nav className="flex items-center gap-3">
                  <ThemeSwitcher />
                  <Link
                    href="/login"
                    className="inline-flex h-9 items-center justify-center rounded-lg bg-primary px-4 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary-hover"
                  >
                    {t.common.signIn}
                  </Link>
                </nav>
              }
            >
              <HeaderNav />
            </Suspense>
          </div>
        </header>
        <div className="flex-1">{children}</div>
      </body>
    </html>
  );
}
