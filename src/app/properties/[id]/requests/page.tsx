/**
 * Purpose: Render the Requests and Incidents list screen (SCR-01) for a property.
 * Inputs: Dynamic route parameter `id` (property code or UUID).
 * Outputs: Server-rendered page displaying scoped requests and limited general summaries.
 */

import { Suspense } from 'react';
import { connection } from 'next/server';
import { listGeneralRequestSummaries, listRequests } from '@/features/requests/queries';
import { resolveProperty } from '@/features/properties/resolve-property';
import { getDictionary } from '@/lib/i18n';
import { getServerLocale } from '@/lib/i18n/server';
import { createClient } from '@/lib/supabase/server';

interface RequestsPageProps {
  params: Promise<{ id: string }>;
}

/**
 * Loads and renders the requests list and limited general summary inside Suspense.
 * @param props - Route params containing the property code or UUID.
 * @returns Requests list content.
 */
async function RequestsContent({ params }: RequestsPageProps) {
  await connection();
  const { id: segment } = await params;
  const locale = await getServerLocale();
  const dict = getDictionary(locale);
  const supabase = await createClient();

  const propertyRes = await resolveProperty(supabase, segment);
  if (propertyRes.error || !propertyRes.data) {
    return (
      <main className="p-6">
        <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          {dict.requests.loadError}
        </div>
      </main>
    );
  }

  const propertyId = propertyRes.data.id;
  const [requestsResult, generalResult] = await Promise.all([
    listRequests(supabase, propertyId),
    listGeneralRequestSummaries(supabase, propertyId),
  ]);

  const requests = requestsResult.data ?? [];
  const generalSummaries = generalResult.data ?? [];

  return (
    <main className="mx-auto max-w-5xl space-y-6 p-6">
      <header className="space-y-1">
        <h1 className="text-2xl font-semibold">{dict.requests.title}</h1>
        <p className="text-sm text-muted-foreground">{dict.requests.subtitle}</p>
      </header>

      <section className="space-y-3">
        <h2 className="text-lg font-medium">{dict.requests.visibleTitle}</h2>
        {requestsResult.error ? (
          <p className="text-sm text-red-600">{requestsResult.error}</p>
        ) : requests.length === 0 ? (
          <p className="text-sm text-muted-foreground">{dict.requests.empty}</p>
        ) : (
          <ul className="divide-y rounded-lg border border-border bg-surface-card">
            {requests.map((item) => (
              <li key={item.id} className="flex items-center justify-between p-4">
                <div>
                  <p className="font-medium">{item.title}</p>
                  <p className="text-xs text-muted-foreground">
                    {item.reqType} · {item.category} · {item.priority}
                  </p>
                </div>
                <span className="rounded bg-surface-subtle px-2 py-1 text-xs font-medium">
                  {item.status}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="space-y-3">
        <h2 className="text-lg font-medium">{dict.requests.generalTitle}</h2>
        {generalSummaries.length === 0 ? (
          <p className="text-sm text-muted-foreground">{dict.requests.generalEmpty}</p>
        ) : (
          <ul className="divide-y rounded-lg border border-border bg-surface-card">
            {generalSummaries.map((item) => (
              <li key={item.id ?? item.title} className="flex items-center justify-between p-4">
                <div>
                  <p className="font-medium">{item.title}</p>
                  <p className="text-xs text-muted-foreground">
                    {item.reqType} · {item.category} · {item.createdAt}
                  </p>
                </div>
                <span className="rounded bg-surface-subtle px-2 py-1 text-xs font-medium">
                  {item.status}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </main>
  );
}

export default function RequestsPage({ params }: RequestsPageProps) {
  return (
    <Suspense fallback={<main className="p-6 text-sm text-muted-foreground">...</main>}>
      <RequestsContent params={params} />
    </Suspense>
  );
}
