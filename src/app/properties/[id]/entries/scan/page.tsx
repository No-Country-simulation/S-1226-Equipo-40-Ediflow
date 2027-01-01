/**
 * Purpose: Provide the responsive reception QR scanner entry point (SCR-02).
 * Inputs: Route param id (property UUID).
 * Outputs: Server-rendered scanner shell page ready for QR camera/manual code integration.
 */

import { Suspense } from 'react';
import Link from 'next/link';
import { getDictionary } from '@/lib/i18n';
import { getServerLocale } from '@/lib/i18n/server';

interface EntriesScanPageProps {
  params: Promise<{ id: string }>;
}

async function EntriesScanContent({ params }: EntriesScanPageProps) {
  const { id: propertyId } = await params;
  const locale = await getServerLocale();
  const dict = getDictionary(locale);

  return (
    <main className="mx-auto max-w-xl space-y-6 p-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-foreground">{dict.entries.scanTitle}</h1>
          <p className="mt-1 text-sm text-muted-foreground">{dict.entries.scanSubtitle}</p>
        </div>
        <Link
          href={`/properties/${propertyId}/entries`}
          className="text-sm font-medium text-foreground underline hover:opacity-75"
        >
          {dict.common.back}
        </Link>
      </div>

      <section className="rounded-lg border border-dashed border-border bg-surface-card p-8 text-center">
        <p className="text-sm text-muted-foreground">{dict.common.comingSoon}</p>
      </section>
    </main>
  );
}

/**
 * Renders the front desk QR scanner page wrapped in Suspense.
 * @param props - Route params containing the property id.
 * @returns Server-rendered scanner page.
 */
export default function EntriesScanPage({ params }: EntriesScanPageProps) {
  return (
    <Suspense fallback={<div className="p-6 text-sm text-muted-foreground">...</div>}>
      <EntriesScanContent params={params} />
    </Suspense>
  );
}
