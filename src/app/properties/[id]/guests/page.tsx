/**
 * Purpose: Display the guests and visit passes list for a property (SCR-01).
 * Inputs: Route param id (property UUID).
 * Outputs: Server-rendered table of guest_pass records filtered by RLS.
 */

import { Suspense } from 'react';
import Link from 'next/link';
import { connection } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { resolveProperty } from '@/features/properties/resolve-property';
import { getDictionary } from '@/lib/i18n';
import { getServerLocale } from '@/lib/i18n/server';
import { listGuestPasses } from '@/features/guests/queries';
import { InviteGuestModal } from '@/features/guests/components/invite-guest-modal';

interface GuestsPageProps {
  params: Promise<{ id: string }>;
}

/**
 * Loads and renders the guests and passes table inside a Suspense boundary.
 * @param props - Route params containing the property id.
 * @returns Guests list content.
 */
async function GuestsContent({ params }: GuestsPageProps) {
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
          {dict.guests.loadError}
        </div>
      </main>
    );
  }
  const propertyId = propertyRes.data.id;

  const [{ data: passes, error }, { data: unitsData }] = await Promise.all([
    listGuestPasses(supabase, propertyId),
    supabase
      .from('private_unit')
      .select('id, name')
      .eq('property_id', propertyId)
      .eq('is_active', true)
      .order('name', { ascending: true }),
  ]);

  const units = unitsData ?? [];

  return (
    <main className="space-y-6 p-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-foreground">{dict.guests.title}</h1>
          <p className="mt-1 text-sm text-muted-foreground">{dict.guests.subtitle}</p>
        </div>
        <InviteGuestModal
          propertyId={propertyId}
          segment={segment}
          units={units}
          labels={{
            button: dict.guests.newPassButton,
            heading: dict.guests.form.heading,
            unitLabel: dict.guests.form.unitLabel,
            firstNameLabel: dict.guests.form.firstNameLabel,
            docNumLabel: dict.guests.form.docNumLabel,
            passTypeLabel: dict.guests.form.passTypeLabel,
            maxGuestsLabel: dict.guests.form.maxGuestsLabel,
            companionsLabel: dict.guests.form.companionsLabel,
            companionPlaceholder: dict.guests.form.companionPlaceholder,
            addCompanion: dict.guests.form.addCompanion,
            removeCompanion: dict.guests.form.removeCompanion,
            companionsLockedHint: dict.guests.form.companionsLockedHint,
            validFromLabel: dict.guests.form.validFromLabel,
            validToLabel: dict.guests.form.validToLabel,
            physicalDescHeading: dict.guests.form.physicalDescHeading,
            showPhysicalDesc: dict.guests.form.showPhysicalDesc,
            hidePhysicalDesc: dict.guests.form.hidePhysicalDesc,
            genderLabel: dict.guests.form.genderLabel,
            ageRangeLabel: dict.guests.form.ageRangeLabel,
            heightRangeLabel: dict.guests.form.heightRangeLabel,
            buildLabel: dict.guests.form.buildLabel,
            genders: dict.guests.form.genders,
            ageRanges: dict.guests.form.ageRanges,
            heightRanges: dict.guests.form.heightRanges,
            builds: dict.guests.form.builds,
            submit: dict.guests.form.submit,
            cancel: dict.common.cancel,
            passTypes: dict.guests.passTypes,
          }}
        />
      </div>

      {error ? (
        <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          <p>{dict.guests.loadError}</p>
          <p className="mt-1 font-mono text-xs">{error}</p>
        </div>
      ) : !passes || passes.length === 0 ? (
        <div className="rounded-lg border border-border bg-surface-card p-6 text-sm text-muted-foreground">
          {dict.guests.empty}
        </div>
      ) : (
        <div className="overflow-x-auto rounded-lg border border-border bg-surface-card">
          <table className="min-w-full divide-y divide-border text-sm">
            <thead className="bg-surface-subtle text-left text-xs font-medium uppercase text-muted-foreground">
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
            <tbody className="divide-y divide-border">
              {passes.map((pass) => (
                <tr key={pass.id} className="hover:bg-surface-subtle">
                  <td className="px-4 py-3 font-medium text-foreground">{pass.guestName}</td>
                  <td className="px-4 py-3 text-foreground">{pass.unitName}</td>
                  <td className="px-4 py-3 text-foreground">
                    {dict.guests.passTypes[pass.passType] ?? pass.passType}
                  </td>
                  <td className="px-4 py-3 text-foreground">{pass.maxGuests}</td>
                  <td className="px-4 py-3 text-xs text-muted-foreground">
                    {new Date(pass.validFrom).toLocaleString()} —{' '}
                    {new Date(pass.validTo).toLocaleString()}
                  </td>
                  <td className="px-4 py-3">
                    <span className="inline-flex rounded-full bg-surface-subtle px-2.5 py-0.5 text-xs font-medium text-foreground">
                      {dict.guests.statuses[pass.status] ?? pass.status}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <Link
                      href={`/properties/${segment}/guests/${pass.id}`}
                      className="text-xs font-medium text-foreground underline hover:opacity-75"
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

/**
 * Renders the guests and passes list page for a property.
 * @param props - Route params containing the property id.
 * @returns Server-rendered guests page wrapped in Suspense.
 */
export default function GuestsPage({ params }: GuestsPageProps) {
  return (
    <Suspense fallback={<div className="p-6 text-sm text-zinc-500">...</div>}>
      <GuestsContent params={params} />
    </Suspense>
  );
}
