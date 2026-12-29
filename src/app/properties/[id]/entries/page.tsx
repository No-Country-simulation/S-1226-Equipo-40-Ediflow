/**
 * Purpose: Display the entries log for a property (SCR-01).
 * Inputs: Route param id (property UUID).
 * Outputs: Server-rendered table of entry_log records filtered by RLS.
 */

import Link from 'next/link';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { getServerDictionary } from '@/lib/i18n/server';
import { listEntryLogs } from '@/features/entries/queries';

export const dynamic = 'force-dynamic';

interface EntriesPageProps {
  params: Promise<{ id: string }>;
}

/**
 * Renders the entries log page for a property.
 * @param props - Route params containing the property id.
 * @returns Server-rendered entries log page.
 */
export default async function EntriesPage({ params }: EntriesPageProps) {
  const { id: propertyId } = await params;
  const dict = await getServerDictionary();
  const supabase = await createSupabaseServerClient();

  const { data: entries, error } = await listEntryLogs(supabase, propertyId);

  return (
    <main className="space-y-6 p-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-zinc-900">{dict.entries.title}</h1>
          <p className="mt-1 text-sm text-zinc-600">{dict.entries.subtitle}</p>
        </div>
        <Link
          href={`/properties/${propertyId}/entries/scan`}
          className="rounded-md bg-zinc-900 px-4 py-2 text-sm font-medium text-white hover:bg-zinc-700"
        >
          {dict.entries.scanTitle}
        </Link>
      </div>

      {error ? (
        <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          {dict.entries.loadError}
        </div>
      ) : !entries || entries.length === 0 ? (
        <div className="rounded-lg border border-zinc-200 bg-white p-6 text-sm text-zinc-600">
          {dict.entries.empty}
        </div>
      ) : (
        <div className="overflow-x-auto rounded-lg border border-zinc-200 bg-white">
          <table className="min-w-full divide-y divide-zinc-200 text-sm">
            <thead className="bg-zinc-50 text-left text-xs font-medium uppercase text-zinc-500">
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
            <tbody className="divide-y divide-zinc-100">
              {entries.map((entry) => (
                <tr key={entry.id} className="hover:bg-zinc-50">
                  <td className="px-4 py-3 font-medium text-zinc-900">{entry.guestName}</td>
                  <td className="px-4 py-3 text-zinc-700">{entry.unitName}</td>
                  <td className="px-4 py-3 text-zinc-700">
                    {dict.entries.entryTypes[entry.entryType] ?? entry.entryType}
                  </td>
                  <td className="px-4 py-3 text-xs text-zinc-600">
                    {new Date(entry.inAt).toLocaleString()}
                  </td>
                  <td className="px-4 py-3 text-xs text-zinc-600">
                    {entry.outAt ? new Date(entry.outAt).toLocaleString() : dict.entries.insideStatus}
                  </td>
                  <td className="px-4 py-3 text-zinc-700">{entry.apprByName}</td>
                  <td className="px-4 py-3 text-zinc-700">{entry.recByName}</td>
                  <td className="px-4 py-3 text-xs text-zinc-600">{entry.note ?? '-'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </main>
  );
}
