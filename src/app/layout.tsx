/**
 * Purpose: Root layout configuring fonts, metadata, and shared Ediflow header chrome.
 * Inputs: Child route content.
 * Outputs: Full HTML document shell with consistent navigation and language defaults.
 */

import type { Metadata } from 'next';
import Link from 'next/link';
import { Geist, Geist_Mono } from 'next/font/google';
import { DEFAULT_LOCALE, getDictionary } from '@/lib/i18n';
import './globals.css';

const geistSans = Geist({
  variable: '--font-geist-sans',
  subsets: ['latin'],
});

const geistMono = Geist_Mono({
  variable: '--font-geist-mono',
  subsets: ['latin'],
});

const t = getDictionary(DEFAULT_LOCALE);

export const metadata: Metadata = {
  title: t.common.appName,
  description: t.common.appTagline,
};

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
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="flex min-h-full flex-col bg-slate-50 text-slate-900">
        <header className="border-b border-slate-200 bg-white">
          <div className="mx-auto flex h-14 max-w-5xl items-center justify-between px-6">
            <Link
              href="/"
              className="flex items-center gap-2 text-base font-semibold tracking-tight text-slate-900"
            >
              <span className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-indigo-600 text-xs font-bold text-white">
                E
              </span>
              <span>{t.common.appName}</span>
            </Link>
            <nav className="flex items-center gap-4 text-sm text-slate-600">
              <Link href="/select-property" className="hover:text-indigo-600">
                {t.nav.selectProperty}
              </Link>
            </nav>
          </div>
        </header>
        <div className="flex-1">{children}</div>
      </body>
    </html>
  );
}
