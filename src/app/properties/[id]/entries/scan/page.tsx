/**
 * Purpose: Provide the responsive reception QR scanner entry point (SCR-02).
 * Inputs: Route param id (property code or UUID).
 * Outputs: Server-rendered scanner page mounting the interactive camera/manual QR scanner.
 */

import { Suspense } from 'react';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { connection } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { resolveProperty } from '@/features/properties/resolve-property';
import { getDictionary } from '@/lib/i18n';
import { getServerLocale } from '@/lib/i18n/server';
import { QrScannerClient } from '@/features/entries/components/qr-scanner-client';

interface EntriesScanPageProps {
  params: Promise<{ id: string }>;
}

async function EntriesScanContent({ params }: EntriesScanPageProps) {
  await connection();
  const { id: segment } = await params;
  const locale = await getServerLocale();
  const dict = getDictionary(locale);
  const supabase = await createClient();

  const propertyRes = await resolveProperty(supabase, segment);
  if (propertyRes.error || !propertyRes.data) {
    notFound();
  }

  return (
    <main className="mx-auto max-w-xl space-y-6 p-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-foreground">{dict.entries.scanTitle}</h1>
          <p className="mt-1 text-sm text-muted-foreground">{dict.entries.scanSubtitle}</p>
        </div>
        <Link
          href={`/properties/${segment}/entries`}
          className="text-sm font-medium text-foreground underline hover:opacity-75"
        >
          {dict.common.back}
        </Link>
      </div>

      <QrScannerClient
        propertyId={propertyRes.data.id}
        labels={{
          ...dict.entries.scanner,
          passTypes: dict.guests.passTypes,
          statuses: dict.guests.statuses,
        }}
      />
    </main>
  );
}

/**
 * Renders the front desk QR scanner page wrapped in Suspense.
 * @param props - Route params containing the property code or UUID.
 * @returns Server-rendered scanner page.
 */
export default function EntriesScanPage({ params }: EntriesScanPageProps) {
  return (
    <Suspense fallback={<div className="p-6 text-sm text-muted-foreground">...</div>}>
      <EntriesScanContent params={params} />
    </Suspense>
  );
}
