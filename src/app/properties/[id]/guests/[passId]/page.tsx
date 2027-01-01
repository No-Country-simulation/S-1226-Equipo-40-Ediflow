/**
 * Purpose: Display the detail view for a single guest_pass including its QR code (SCR-03).
 * Inputs: Route params id (property UUID) and passId (guest_pass UUID).
 * Outputs: Server-rendered guest pass detail card.
 */

import { Suspense } from 'react';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { connection } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { resolveProperty } from '@/features/properties/resolve-property';
import { getDictionary } from '@/lib/i18n';
import { getServerLocale } from '@/lib/i18n/server';
import { getGuestPassById } from '@/features/guests/queries';
import { GuestPassQr } from '@/features/guests/components/guest-pass-qr';
import { CancelPassButton } from '@/features/guests/components/cancel-pass-button';

interface GuestPassDetailPageProps {
  params: Promise<{ id: string; passId: string }>;
}

async function GuestPassDetailContent({ params }: GuestPassDetailPageProps) {
  await connection();
  const { id: segment, passId } = await params;
  const locale = await getServerLocale();
  const dict = getDictionary(locale);
  const supabase = await createClient();

  const propertyRes = await resolveProperty(supabase, segment);
  if (propertyRes.error || !propertyRes.data) {
    notFound();
  }

  const { data: pass } = await getGuestPassById(supabase, propertyRes.data.id, passId);
  if (!pass) {
    notFound();
  }

  return (
    <main className="mx-auto max-w-2xl space-y-6 p-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold text-foreground">{dict.guests.detailTitle}</h1>
        <Link
          href={`/properties/${segment}/guests`}
          className="text-sm font-medium text-foreground underline hover:opacity-75"
        >
          {dict.common.back}
        </Link>
      </div>

      <section className="space-y-4 rounded-lg border border-border bg-surface-card p-6">
        <div className="flex items-center justify-between border-b border-border pb-4">
          <div>
            <p className="text-xs uppercase text-muted-foreground">{dict.guests.guestColumn}</p>
            <p className="text-lg font-semibold text-foreground">{pass.guestName}</p>
          </div>
          <div className="flex items-center gap-3">
            <span className="inline-flex rounded-full bg-surface-subtle px-3 py-1 text-xs font-medium text-foreground">
              {dict.guests.statuses[pass.status] ?? pass.status}
            </span>
            {pass.status === 'active' ? (
              <CancelPassButton
                propertyId={propertyRes.data.id}
                passId={pass.id}
                label={dict.guests.cancelPassButton}
                cancellingLabel={dict.guests.cancelPassButton}
                errorLabel={dict.guests.loadError}
              />
            ) : null}
          </div>
        </div>

        <dl className="grid grid-cols-1 gap-4 text-sm sm:grid-cols-2">
          <div>
            <dt className="text-xs uppercase text-muted-foreground">{dict.guests.unitColumn}</dt>
            <dd className="mt-1 font-medium text-foreground">{pass.unitName}</dd>
          </div>
          <div>
            <dt className="text-xs uppercase text-muted-foreground">{dict.guests.typeColumn}</dt>
            <dd className="mt-1 font-medium text-foreground">
              {dict.guests.passTypes[pass.passType] ?? pass.passType}
            </dd>
          </div>
          <div>
            <dt className="text-xs uppercase text-muted-foreground">{dict.guests.maxGuestsColumn}</dt>
            <dd className="mt-1 font-medium text-foreground">{pass.maxGuests}</dd>
          </div>
          <div>
            <dt className="text-xs uppercase text-muted-foreground">{dict.guests.registeredByLabel}</dt>
            <dd className="mt-1 font-medium text-foreground">{pass.regByName}</dd>
          </div>
          <div className="sm:col-span-2">
            <dt className="text-xs uppercase text-muted-foreground">{dict.guests.validityColumn}</dt>
            <dd className="mt-1 text-foreground">
              {new Date(pass.validFrom).toLocaleString()} —{' '}
              {new Date(pass.validTo).toLocaleString()}
            </dd>
          </div>
          {pass.companionsNote ? (
            <div className="sm:col-span-2">
              <dt className="text-xs uppercase text-muted-foreground">{dict.guests.companionsLabel}</dt>
              <dd className="mt-1 text-foreground">{pass.companionsNote}</dd>
            </div>
          ) : null}
        </dl>

        <GuestPassQr
          qrCode={pass.qrCode}
          guestName={pass.guestName}
          unitName={pass.unitName}
          labels={{
            qrLabel: dict.guests.qrLabel,
            downloadQr: dict.guests.downloadQr,
            shareQr: dict.guests.shareQr,
            copyCode: dict.guests.copyCode,
            codeCopied: dict.guests.codeCopied,
            shareText: dict.guests.shareText,
          }}
        />
      </section>
    </main>
  );
}

/**
 * Renders the detail page for a single guest_pass wrapped in Suspense.
 * @param props - Route params containing property id and passId.
 * @returns Server-rendered pass detail page or 404 if not accessible.
 */
export default function GuestPassDetailPage({ params }: GuestPassDetailPageProps) {
  return (
    <Suspense fallback={<div className="p-6 text-sm text-muted-foreground">...</div>}>
      <GuestPassDetailContent params={params} />
    </Suspense>
  );
}
