/**
 * Purpose: Display the detail view for a single guest_pass including its QR code (SCR-03).
 * Inputs: Route params id (property UUID) and passId (guest_pass UUID).
 * Outputs: Server-rendered guest pass detail card.
 */

import Link from 'next/link';
import { notFound } from 'next/navigation';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { getServerDictionary } from '@/lib/i18n/server';
import { getGuestPassById } from '@/features/guests/queries';

export const dynamic = 'force-dynamic';

interface GuestPassDetailPageProps {
  params: Promise<{ id: string; passId: string }>;
}

/**
 * Renders the detail page for a single guest_pass.
 * @param props - Route params containing property id and passId.
 * @returns Server-rendered pass detail page or 404 if not accessible.
 */
export default async function GuestPassDetailPage({ params }: GuestPassDetailPageProps) {
  const { id: propertyId, passId } = await params;
  const dict = await getServerDictionary();
  const supabase = await createSupabaseServerClient();

  const { data: pass } = await getGuestPassById(supabase, propertyId, passId);
  if (!pass) {
    notFound();
  }

  return (
    <main className="mx-auto max-w-2xl space-y-6 p-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold text-zinc-900">{dict.guests.detailTitle}</h1>
        <Link
          href={`/properties/${propertyId}/guests`}
          className="text-sm font-medium text-zinc-700 underline hover:text-zinc-900"
        >
          {dict.common.back}
        </Link>
      </div>

      <section className="space-y-4 rounded-lg border border-zinc-200 bg-white p-6">
        <div className="flex items-center justify-between border-b border-zinc-100 pb-4">
          <div>
            <p className="text-xs uppercase text-zinc-500">{dict.guests.guestColumn}</p>
            <p className="text-lg font-semibold text-zinc-900">{pass.guestName}</p>
          </div>
          <span className="inline-flex rounded-full bg-zinc-100 px-3 py-1 text-xs font-medium text-zinc-800">
            {dict.guests.statuses[pass.status] ?? pass.status}
          </span>
        </div>

        <dl className="grid grid-cols-1 gap-4 text-sm sm:grid-cols-2">
          <div>
            <dt className="text-xs uppercase text-zinc-500">{dict.guests.unitColumn}</dt>
            <dd className="mt-1 font-medium text-zinc-900">{pass.unitName}</dd>
          </div>
          <div>
            <dt className="text-xs uppercase text-zinc-500">{dict.guests.typeColumn}</dt>
            <dd className="mt-1 font-medium text-zinc-900">
              {dict.guests.passTypes[pass.passType] ?? pass.passType}
            </dd>
          </div>
          <div>
            <dt className="text-xs uppercase text-zinc-500">{dict.guests.maxGuestsColumn}</dt>
            <dd className="mt-1 font-medium text-zinc-900">{pass.maxGuests}</dd>
          </div>
          <div>
            <dt className="text-xs uppercase text-zinc-500">{dict.guests.registeredByLabel}</dt>
            <dd className="mt-1 font-medium text-zinc-900">{pass.regByName}</dd>
          </div>
          <div className="sm:col-span-2">
            <dt className="text-xs uppercase text-zinc-500">{dict.guests.validityColumn}</dt>
            <dd className="mt-1 text-zinc-800">
              {new Date(pass.validFrom).toLocaleString()} —{' '}
              {new Date(pass.validTo).toLocaleString()}
            </dd>
          </div>
          {pass.companionsNote ? (
            <div className="sm:col-span-2">
              <dt className="text-xs uppercase text-zinc-500">{dict.guests.companionsLabel}</dt>
              <dd className="mt-1 text-zinc-800">{pass.companionsNote}</dd>
            </div>
          ) : null}
        </dl>

        <div className="rounded-md border border-dashed border-zinc-300 bg-zinc-50 p-4 text-center">
          <p className="text-xs uppercase text-zinc-500">{dict.guests.qrLabel}</p>
          <p className="mt-1 font-mono text-base font-semibold tracking-wider text-zinc-900">
            {pass.qrCode}
          </p>
        </div>
      </section>
    </main>
  );
}
