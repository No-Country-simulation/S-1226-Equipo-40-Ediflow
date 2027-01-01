/**
 * Purpose: Display the entries log for a property (SCR-01).
 * Inputs: Route param id (property UUID).
 * Outputs: Server-rendered table of entry_log records filtered by RLS.
 */

import { Suspense } from 'react';
import Link from 'next/link';
import { connection } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { resolveProperty } from '@/features/properties/resolve-property';
import { getDictionary } from '@/lib/i18n';
import { getServerLocale } from '@/lib/i18n/server';
import { listEntryLogs } from '@/features/entries/queries';
import { CheckOutButton } from '@/features/entries/components/check-out-button';
import { ManualEntryModal } from '@/features/entries/components/manual-entry-modal';

interface EntriesPageProps {
  params: Promise<{ id: string }>;
}

/**
 * Loads and renders the entries log table inside a Suspense boundary.
 * @param props - Route params containing the property id.
 * @returns Entries log content.
 */
async function EntriesContent({ params }: EntriesPageProps) {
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
          {dict.entries.loadError}
        </div>
      </main>
    );
  }
  const propertyId = propertyRes.data.id;

  const [{ data: entries, error }, { data: unitsData }, { data: contactsData }] =
    await Promise.all([
      listEntryLogs(supabase, propertyId),
      supabase
        .from('private_unit')
        .select('id, name')
        .eq('property_id', propertyId)
        .eq('is_active', true)
        .order('name', { ascending: true }),
      supabase
        .from('contact')
        .select('id, display_name')
        .eq('property_id', propertyId)
        .eq('is_active', true)
        .order('display_name', { ascending: true }),
    ]);

  const unitOptions = (unitsData ?? []).map((u) => ({ id: u.id, label: u.name }));
  const contactOptions = (contactsData ?? []).map((c) => ({ id: c.id, label: c.display_name }));

  return (
    <main className="space-y-6 p-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-foreground">{dict.entries.title}</h1>
          <p className="mt-1 text-sm text-muted-foreground">{dict.entries.subtitle}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <ManualEntryModal
            propertyId={propertyId}
            units={unitOptions}
            contacts={contactOptions}
            labels={{
              button: dict.entries.manualEntryButton,
              ...dict.entries.manualForm,
              cancel: dict.common.cancel,
            }}
          />
          <Link
            href={`/properties/${segment}/entries/scan`}
            className="rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:opacity-90"
          >
            {dict.entries.scanTitle}
          </Link>
        </div>
      </div>

      {error ? (
        <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          <p>{dict.entries.loadError}</p>
          <p className="mt-1 font-mono text-xs">{error}</p>
        </div>
      ) : !entries || entries.length === 0 ? (
        <div className="rounded-lg border border-border bg-surface-card p-6 text-sm text-muted-foreground">
          {dict.entries.empty}
        </div>
      ) : (
        <div className="overflow-x-auto rounded-lg border border-border bg-surface-card">
          <table className="min-w-full divide-y divide-border text-sm">
            <thead className="bg-surface-subtle text-left text-xs font-medium uppercase text-muted-foreground">
              <tr>
                <th className="px-4 py-3">{dict.entries.guestColumn}</th>
                <th className="px-4 py-3">{dict.entries.unitColumn}</th>
                <th className="px-4 py-3">{dict.entries.typeColumn}</th>
                <th className="px-4 py-3">{dict.entries.inAtColumn}</th>
                <th className="px-4 py-3">{dict.entries.outAtColumn}</th>
                <th className="px-4 py-3">{dict.entries.approverColumn}</th>
                <th className="px-4 py-3">{dict.entries.recorderColumn}</th>
                <th className="px-4 py-3">{dict.entries.noteColumn}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {entries.map((entry) => (
                <tr key={entry.id} className="hover:bg-surface-subtle">
                  <td className="px-4 py-3 font-medium text-foreground">{entry.guestName}</td>
                  <td className="px-4 py-3 text-foreground">{entry.unitName}</td>
                  <td className="px-4 py-3 text-foreground">
                    {dict.entries.entryTypes[entry.entryType] ?? entry.entryType}
                  </td>
                  <td className="px-4 py-3 text-xs text-muted-foreground">
                    {new Date(entry.inAt).toLocaleString()}
                  </td>
                  <td className="px-4 py-3 text-xs text-muted-foreground">
                    {entry.outAt ? (
                      new Date(entry.outAt).toLocaleString()
                    ) : (
                      <div className="flex flex-wrap items-center gap-2">
                        <span>{dict.entries.insideStatus}</span>
                        <CheckOutButton
                          propertyId={propertyId}
                          entryId={entry.id}
                          label={dict.entries.checkOutButton}
                          loadingLabel={dict.entries.checkingOut}
                        />
                      </div>
                    )}
                  </td>
                  <td className="px-4 py-3 text-foreground">{entry.apprByName}</td>
                  <td className="px-4 py-3 text-foreground">{entry.recByName}</td>
                  <td className="px-4 py-3 text-xs text-muted-foreground">{entry.note ?? '-'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </main>
  );
}

/**
 * Renders the entries log page for a property.
 * @param props - Route params containing the property id.
 * @returns Server-rendered entries log page wrapped in Suspense.
 */
export default function EntriesPage({ params }: EntriesPageProps) {
  return (
    <Suspense fallback={<div className="p-6 text-sm text-zinc-500">...</div>}>
      <EntriesContent params={params} />
    </Suspense>
  );
}
