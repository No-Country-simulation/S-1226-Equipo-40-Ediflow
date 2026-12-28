/**
 * Purpose: Display the guests and visit passes list for a property (SCR-01).
 * Inputs: Route param id (property UUID).
 * Outputs: Server-rendered table of guest_pass records filtered by RLS.
 */

import Link from 'next/link';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { getServerDictionary } from '@/lib/i18n/server';
import { listGuestPasses } from '@/features/guests/queries';

export const dynamic = 'force-dynamic';

interface GuestsPageProps {
  params: Promise<{ id: string }>;
}

/**
 * Renders the guests and passes list page for a property.
 * @param props - Route params containing the property id.
 * @returns Server-rendered guests page.
 */
export default async function GuestsPage({ params }: GuestsPageProps) {
  const { id: propertyId } = await params;
  const dict = await getServerDictionary();
  const supabase = await createSupabaseServerClient();

  const { data: passes, error } = await listGuestPasses(supabase, propertyId);

  return (
    <main className="space-y-6 p-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-zinc-900">{dict.guests.title}</h1>
          <p className="mt-1 text-sm text-zinc-600">{dict.guests.subtitle}</p>
        </div>
      </div>

      {error ? (
        <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          {dict.guests.loadError}
        </div>
      ) : !passes || passes.length === 0 ? (
        <div className="rounded-lg border border-zinc-200 bg-white p-6 text-sm text-zinc-600">
          {dict.guests.empty}
        </div>
      ) : (
        <div className="overflow-x-auto rounded-lg border border-zinc-200 bg-white">
          <table className="min-w-full divide-y divide-zinc-200 text-sm">
            <thead className="bg-zinc-50 text-left text-xs font-medium uppercase text-zinc-500">
              <tr>
                <th className="px-4 py-3">{dict.guests.guestColumn}</th>
                <th className="px-4 py-3">{dict.guests.unitColumn}</th>
                <th className="px-4 py-3">{dict.guests.typeColumn}</th>
                <th className="px-4 py-3">{dict.guests.maxGuestsColumn}</th>
                <th className="px-4 py-3">{dict.guests.validityColumn}</th>
                <th className="px-4 py-3">{dict.guests.statusColumn}</th>
                <th className="px-4 py-3">{dict.common.actions}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100">
              {passes.map((pass) => (
                <tr key={pass.id} className="hover:bg-zinc-50">
                  <td className="px-4 py-3 font-medium text-zinc-900">{pass.guestName}</td>
                  <td className="px-4 py-3 text-zinc-700">{pass.unitName}</td>
                  <td className="px-4 py-3 text-zinc-700">
                    {dict.guests.passTypes[pass.passType] ?? pass.passType}
                  </td>
                  <td className="px-4 py-3 text-zinc-700">{pass.maxGuests}</td>
                  <td className="px-4 py-3 text-xs text-zinc-600">
                    {new Date(pass.validFrom).toLocaleString()} —{' '}
                    {new Date(pass.validTo).toLocaleString()}
                  </td>
                  <td className="px-4 py-3">
                    <span className="inline-flex rounded-full bg-zinc-100 px-2.5 py-0.5 text-xs font-medium text-zinc-800">
                      {dict.guests.statuses[pass.status] ?? pass.status}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <Link
                      href={`/properties/${propertyId}/guests/${pass.id}`}
                      className="text-xs font-medium text-zinc-900 underline hover:text-zinc-600"
                    >
                      {dict.guests.detailTitle}
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </main>
  );
}
