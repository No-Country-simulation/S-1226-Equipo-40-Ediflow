/**
 * Purpose: Landing page presenting Ediflow with the shared design tokens and i18n dictionary.
 * Inputs: Default locale dictionary.
 * Outputs: Clean corporate home screen linking to property selection.
 */

import Link from 'next/link';
import { Badge } from '@/components/ui/badge';
import { Card } from '@/components/ui/card';
import { DEFAULT_LOCALE, getDictionary } from '@/lib/i18n';

/**
 * Ediflow home page serving as a clean entry point to the application.
 *
 * @returns The rendered landing page.
 */
export default function HomePage() {
  const t = getDictionary(DEFAULT_LOCALE);

  return (
    <main className="mx-auto max-w-5xl px-6 py-14">
      <Card className="overflow-hidden border-slate-200 p-8 sm:p-12">
        <div className="max-w-2xl space-y-5">
          <Badge variant="info">{t.common.appName}</Badge>
          <h1 className="text-3xl font-semibold tracking-tight text-slate-900 sm:text-4xl">
            {t.home.title}
          </h1>
          <p className="text-base leading-relaxed text-slate-600">{t.home.subtitle}</p>
          <div className="flex flex-wrap items-center gap-3 pt-2">
            <Link
              href="/select-property"
              className="inline-flex items-center justify-center rounded-lg bg-indigo-600 px-5 py-2.5 text-sm font-medium text-white shadow-sm transition-colors hover:bg-indigo-700"
            >
              {t.home.openApp}
            </Link>
            <span className="text-xs text-slate-500">{t.home.demoNote}</span>
          </div>
        </div>
      </Card>
    </main>
  );
}
