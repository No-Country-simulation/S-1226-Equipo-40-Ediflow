/**
 * Purpose: Render the Requests and Incidents list screen (SCR-01) for a property.
 * Inputs: Dynamic route parameter `id` (property id).
 * Outputs: Server-rendered page displaying scoped requests and limited general summaries.
 */

import { listGeneralRequestSummaries, listRequests } from '@/features/requests/queries';
import { createClient } from '@/lib/supabase/server';

interface RequestsPageProps {
  params: Promise<{ id: string }>;
}

export default async function RequestsPage({ params }: RequestsPageProps) {
  const { id: propertyId } = await params;
  const supabase = await createClient();

  const [requestsResult, generalResult] = await Promise.all([
    listRequests(supabase, propertyId),
    listGeneralRequestSummaries(supabase, propertyId),
  ]);

  const requests = requestsResult.data ?? [];
  const generalSummaries = generalResult.data ?? [];

  return (
    <main className="mx-auto max-w-5xl space-y-6 p-6">
      <header className="space-y-1">
        <h1 className="text-2xl font-semibold">Requests &amp; Incidents</h1>
        <p className="text-sm text-zinc-500">Property: {propertyId}</p>
      </header>

      <section className="space-y-3">
        <h2 className="text-lg font-medium">Your visible requests</h2>
        {requestsResult.error ? (
          <p className="text-sm text-red-600">{requestsResult.error}</p>
        ) : requests.length === 0 ? (
          <p className="text-sm text-zinc-500">No requests found.</p>
        ) : (
          <ul className="divide-y rounded-lg border">
            {requests.map((item) => (
              <li key={item.id} className="flex items-center justify-between p-4">
                <div>
                  <p className="font-medium">{item.title}</p>
                  <p className="text-xs text-zinc-500">
                    {item.reqType} · {item.category} · {item.priority}
                  </p>
                </div>
                <span className="rounded bg-zinc-100 px-2 py-1 text-xs font-medium">
                  {item.status}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="space-y-3">
        <h2 className="text-lg font-medium">General &amp; common area summary</h2>
        {generalSummaries.length === 0 ? (
          <p className="text-sm text-zinc-500">No general reports.</p>
        ) : (
          <ul className="divide-y rounded-lg border">
            {generalSummaries.map((item) => (
              <li key={item.id ?? item.title} className="flex items-center justify-between p-4">
                <div>
                  <p className="font-medium">{item.title}</p>
                  <p className="text-xs text-zinc-500">
                    {item.reqType} · {item.category} · {item.createdAt}
                  </p>
                </div>
                <span className="rounded bg-zinc-100 px-2 py-1 text-xs font-medium">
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
