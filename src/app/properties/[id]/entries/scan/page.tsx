/**
 * Purpose: Provide the responsive reception QR scanner entry point (SCR-02).
 * Inputs: Route param id (property UUID).
 * Outputs: Server-rendered scanner shell page ready for QR camera/manual code integration.
 */

import Link from 'next/link';
import { getServerDictionary } from '@/lib/i18n/server';

export const dynamic = 'force-dynamic';

interface EntriesScanPageProps {
  params: Promise<{ id: string }>;
}

/**
 * Renders the front desk QR scanner page.
 * @param props - Route params containing the property id.
 * @returns Server-rendered scanner page.
 */
export default async function EntriesScanPage({ params }: EntriesScanPageProps) {
  const { id: propertyId } = await params;
  const dict = await getServerDictionary();

  return (
    <main className="mx-auto max-w-xl space-y-6 p-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-zinc-900">{dict.entries.scanTitle}</h1>
          <p className="mt-1 text-sm text-zinc-600">{dict.entries.scanSubtitle}</p>
        </div>
        <Link
          href={`/properties/${propertyId}/entries`}
          className="text-sm font-medium text-zinc-700 underline hover:text-zinc-900"
        >
          {dict.common.back}
        </Link>
      </div>

      <section className="rounded-lg border border-dashed border-zinc-300 bg-white p-8 text-center">
        <p className="text-sm text-zinc-600">{dict.common.comingSoon}</p>
      </section>
    </main>
  );
}
