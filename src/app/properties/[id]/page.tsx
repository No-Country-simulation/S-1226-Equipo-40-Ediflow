/**
 * Purpose: Initial property dashboard (/properties/[id]) showing KPIs, quick links, and recent activity.
 * Inputs: Dynamic route parameter id (property id).
 * Outputs: Overview screen aligned with the project success criterion.
 */

import { Suspense } from 'react';
import Link from 'next/link';
import { connection } from 'next/server';
import { Badge } from '@/components/ui/badge';
import { Card } from '@/components/ui/card';
import { PageHeader } from '@/components/ui/page-header';
import { resolveProperty } from '@/features/properties/resolve-property';
import { getDictionary } from '@/lib/i18n';
import { getServerLocale } from '@/lib/i18n/server';
import { createClient } from '@/lib/supabase/server';

interface PropertyDashboardPageProps {
  params: Promise<{ id: string }>;
}

async function DashboardContent({ params }: PropertyDashboardPageProps) {
  await connection();
  const { id: segment } = await params;
  const locale = await getServerLocale();
  const t = getDictionary(locale);
  const supabase = await createClient();

  const propertyRes = await resolveProperty(supabase, segment);
  if (propertyRes.error || !propertyRes.data) {
    return (
      <Card className="space-y-2 p-6">
        <p className="text-sm font-medium text-foreground">{t.dashboard.loadError}</p>
        {propertyRes.error ? (
          <p className="rounded-lg bg-surface-subtle px-3 py-2 font-mono text-xs text-foreground">
            {propertyRes.error.message}
          </p>
        ) : null}
      </Card>
    );
  }

  const property = propertyRes.data;
  const id = property.id;

  const [unitsRes, contactsRes, activeRolesRes, pendingRolesRes, eventsRes] =
    await Promise.all([
      supabase
        .from('private_unit')
        .select('id', { count: 'exact', head: true })
        .eq('property_id', id)
        .eq('is_active', true),
      supabase
        .from('contact')
        .select('id', { count: 'exact', head: true })
        .eq('property_id', id)
        .eq('is_active', true),
      supabase
        .from('user_role')
        .select('id', { count: 'exact', head: true })
        .eq('property_id', id)
        .eq('status', 'active'),
      supabase
        .from('user_role')
        .select('id', { count: 'exact', head: true })
        .eq('property_id', id)
        .eq('status', 'pending'),
      supabase
        .from('activity_event')
        .select('id, event_type, ref_type, created_at')
        .eq('property_id', id)
        .order('created_at', { ascending: false })
        .limit(8),
    ]);

  const events = eventsRes.data ?? [];

  const kpis = [
    { label: t.dashboard.unitsLabel, value: unitsRes.count ?? 0 },
    { label: t.dashboard.contactsLabel, value: contactsRes.count ?? 0 },
    { label: t.dashboard.activeUsersLabel, value: activeRolesRes.count ?? 0 },
    { label: t.dashboard.pendingRequestsLabel, value: pendingRolesRes.count ?? 0 },
  ];

  const quickLinks = [
    { href: `/properties/${property.code}/locations`, label: t.nav.locations },
    { href: `/properties/${property.code}/contacts`, label: t.nav.contacts },
    { href: `/properties/${property.code}/user-roles`, label: t.nav.userRoles },
    { href: `/properties/${property.code}/settings`, label: t.nav.settings },
  ];

  return (
    <>
      <PageHeader
        title={property ? `${t.dashboard.title} · ${property.name}` : t.dashboard.title}
        description={property?.address ?? t.dashboard.subtitle}
        action={property ? <Badge variant="neutral">{property.code}</Badge> : undefined}
      />

      <section className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {kpis.map((kpi) => (
          <Card key={kpi.label} className="p-4">
            <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
              {kpi.label}
            </p>
            <p className="mt-1 text-2xl font-semibold text-foreground">{kpi.value}</p>
          </Card>
        ))}
      </section>

      <section className="grid gap-4 lg:grid-cols-3">
        <Card className="space-y-3 p-5 lg:col-span-2">
          <h2 className="text-base font-semibold text-foreground">
            {t.dashboard.recentActivityTitle}
          </h2>
          {events.length === 0 ? (
            <p className="text-sm text-muted-foreground">{t.dashboard.recentActivityEmpty}</p>
          ) : (
            <ul className="divide-y divide-border">
              {events.map((event) => (
                <li
                  key={event.id}
                  className="flex flex-wrap items-center justify-between gap-2 py-2.5 text-sm"
                >
                  <div className="flex items-center gap-2">
                    <Badge variant="neutral">{event.event_type}</Badge>
                    <span className="text-xs text-muted-foreground">{event.ref_type}</span>
                  </div>
                  <span className="font-mono text-xs text-muted-foreground">
                    {new Date(event.created_at).toLocaleString(locale)}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card className="space-y-3 p-5">
          <h2 className="text-base font-semibold text-foreground">
            {t.dashboard.quickLinksTitle}
          </h2>
          <div className="grid gap-2">
            {quickLinks.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className="rounded-lg border border-border bg-surface-card px-3 py-2 text-sm font-medium text-foreground transition-colors hover:border-primary hover:bg-primary-soft hover:text-primary-soft-foreground"
              >
                {link.label}
              </Link>
            ))}
          </div>
        </Card>
      </section>
    </>
  );
}

/**
 * Property dashboard page (/properties/[id]).
 *
 * @param props - Route params containing property id.
 * @returns Rendered dashboard overview wrapped in Suspense.
 */
export default function PropertyDashboardPage({ params }: PropertyDashboardPageProps) {
  return (
    <main className="mx-auto max-w-5xl space-y-6 px-6 py-8">
      <Suspense fallback={<Card className="p-6 text-sm text-muted-foreground">...</Card>}>
        <DashboardContent params={params} />
      </Suspense>
    </main>
  );
}
