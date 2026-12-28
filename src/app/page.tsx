/**
 * Purpose: Landing page presenting Ediflow with the Stitch design system layout and theme tokens.
 * Inputs: Default locale dictionary and /images/landing-hero.webp asset.
 * Outputs: Corporate home screen with hero section, feature cards, and footer.
 */

import { Suspense } from 'react';
import { connection } from 'next/server';
import Image from 'next/image';
import Link from 'next/link';
import { Card } from '@/components/ui/card';
import { Logo } from '@/components/ui/logo';
import { getDictionary } from '@/lib/i18n';
import { getServerLocale } from '@/lib/i18n/server';
import { createClient } from '@/lib/supabase/server';

type FeatureId = 'centralized' | 'traceability' | 'access' | 'reservations';

const FEATURE_LIST: { id: FeatureId; tone: 'primary' | 'accent' }[] = [
  { id: 'centralized', tone: 'primary' },
  { id: 'traceability', tone: 'primary' },
  { id: 'access', tone: 'primary' },
  { id: 'reservations', tone: 'accent' },
];

function FeatureIcon({ id }: { id: FeatureId }) {
  switch (id) {
    case 'centralized':
      return (
        <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <rect x="3" y="3" width="7" height="7" rx="1.5" />
          <rect x="14" y="3" width="7" height="7" rx="1.5" />
          <rect x="3" y="14" width="7" height="7" rx="1.5" />
          <rect x="14" y="14" width="7" height="7" rx="1.5" />
        </svg>
      );
    case 'traceability':
      return (
        <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <circle cx="12" cy="12" r="9" />
          <path d="M12 7v5l3 2" />
        </svg>
      );
    case 'access':
      return (
        <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M12 3l7 4v5c0 4.5-3 7.8-7 9-4-1.2-7-4.5-7-9V7l7-4z" />
          <path d="M9.5 12l1.8 1.8 3.7-3.8" />
        </svg>
      );
    case 'reservations':
      return (
        <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <rect x="3" y="5" width="18" height="16" rx="2" />
          <path d="M16 3v4M8 3v4M3 10h18" />
        </svg>
      );
  }
}

/**
 * Ediflow home page serving as a clean entry point to the application.
 *
 * @returns The rendered landing page.
 */
async function HomeContent() {
  await connection();
  const [locale, supabase] = await Promise.all([getServerLocale(), createClient()]);
  const { data } = await supabase.auth.getUser();
  const isAuthenticated = Boolean(data.user);
  const t = getDictionary(locale);

  return (
    <div className="flex min-h-[calc(100vh-4rem)] flex-col">
      <main className="mx-auto w-full max-w-6xl flex-1 px-6 py-12 sm:py-16">
        <section className="grid items-center gap-10 lg:grid-cols-12">
          <div className="space-y-6 lg:col-span-6">
            <h1 className="text-4xl leading-tight font-bold tracking-tight text-foreground sm:text-[44px]">
              {t.home.title}
            </h1>
            <p className="max-w-xl text-base leading-relaxed text-muted-foreground">
              {t.home.subtitle}
            </p>
            <div className="flex flex-wrap items-center gap-3 pt-1">
              <Link
                href={isAuthenticated ? '/select-property' : '/login'}
                className="inline-flex h-11 items-center justify-center gap-2 rounded-lg bg-primary px-6 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary-hover"
              >
                <span>{isAuthenticated ? t.home.openApp : t.common.signIn}</span>
                <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M5 12h14" />
                  <path d="M13 6l6 6-6 6" />
                </svg>
              </Link>
              <a
                href="#beneficios"
                className="inline-flex h-11 items-center justify-center rounded-lg border border-border bg-surface-card px-5 text-sm font-semibold text-foreground transition-colors hover:border-border-strong hover:bg-surface-subtle"
              >
                {t.home.seeBenefits}
              </a>
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="overflow-hidden rounded-2xl shadow-md">
              <Image
                src="/images/landing-hero.webp"
                alt={t.home.heroAlt}
                width={960}
                height={720}
                priority
                className="aspect-[4/3] w-full object-cover"
              />
            </div>
          </div>
        </section>

        <section id="beneficios" className="mt-20 scroll-mt-20 space-y-6">
          <div className="space-y-1.5">
            <h2 className="text-2xl font-bold tracking-tight text-foreground">
              {t.home.featuresTitle}
            </h2>
            <p className="max-w-2xl text-sm text-muted-foreground">
              {t.home.featuresSubtitle}
            </p>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {FEATURE_LIST.map((feature) => {
              const copy = t.home.features[feature.id];
              return (
                <Card key={feature.id} className="space-y-3 p-5 hover:border-border-strong">
                  <div
                    className={`inline-flex h-10 w-10 items-center justify-center rounded-xl ${
                      feature.tone === 'accent'
                        ? 'bg-accent-soft text-accent-soft-foreground'
                        : 'bg-primary-soft text-primary-soft-foreground'
                    }`}
                  >
                    <FeatureIcon id={feature.id} />
                  </div>
                  <h3 className="text-base font-semibold text-foreground">{copy.title}</h3>
                  <p className="text-sm leading-relaxed text-muted-foreground">
                    {copy.description}
                  </p>
                </Card>
              );
            })}
          </div>
        </section>
      </main>

      <footer className="border-t border-border bg-surface-card">
        <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-2 px-6 py-5 text-xs text-muted-foreground sm:flex-row sm:items-center">
          <div className="flex items-center gap-2">
            <Logo label={t.common.appName} className="scale-90" />
            <span>· {t.common.appTagline}</span>
          </div>
          <span>{t.home.demoNote}</span>
        </div>
      </footer>
    </div>
  );
}

/**
 * Ediflow home page serving as a clean entry point to the application.
 *
 * @returns The rendered landing page wrapped in Suspense for cacheComponents.
 */
export default function HomePage() {
  return (
    <Suspense fallback={<div className="min-h-[calc(100vh-4rem)]" />}>
      <HomeContent />
    </Suspense>
  );
}
