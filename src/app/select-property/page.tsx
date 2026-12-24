/**
 * Purpose: Reference property and unit selection screen using shared UI components and i18n.
 * Inputs: Default locale dictionary.
 * Outputs: Styled selection screen without internal technical identifiers in visible text.
 */

import Link from 'next/link';
import { Badge } from '@/components/ui/badge';
import { Card } from '@/components/ui/card';
import { PageHeader } from '@/components/ui/page-header';
import { DEFAULT_LOCALE, getDictionary } from '@/lib/i18n';

/**
 * Property and unit selection screen (reference implementation for team modules).
 *
 * @returns The rendered selection page.
 */
export default function SelectPropertyPage() {
  const t = getDictionary(DEFAULT_LOCALE);

  const sections = [
    { href: '/properties/demo/settings', label: t.nav.settings },
    { href: '/properties/demo/locations', label: t.nav.locations },
    { href: '/properties/demo/contacts', label: t.nav.contacts },
    { href: '/properties/demo/user-roles', label: t.nav.userRoles },
  ];

  return (
    <main className="mx-auto max-w-5xl space-y-6 px-6 py-10">
      <PageHeader
        title={t.selectProperty.title}
        description={t.selectProperty.subtitle}
        action={<Badge variant="neutral">{t.common.comingSoon}</Badge>}
      />

      <Card className="space-y-2">
        <h2 className="text-base font-medium text-slate-900">{t.selectProperty.emptyTitle}</h2>
        <p className="text-sm text-slate-600">{t.selectProperty.emptyDescription}</p>
      </Card>

      <section className="space-y-3">
        <h2 className="text-sm font-medium text-slate-700">{t.selectProperty.quickLinksTitle}</h2>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {sections.map((section) => (
            <Link
              key={section.href}
              href={section.href}
              className="rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-medium text-slate-800 shadow-sm transition-colors hover:border-indigo-300 hover:bg-indigo-50/40 hover:text-indigo-700"
            >
              {section.label}
            </Link>
          ))}
        </div>
      </section>
    </main>
  );
}
