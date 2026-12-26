/**
 * Purpose: Render SCR-02 property settings screen for managers.
 * Inputs: Dynamic route parameter id (property id).
 * Outputs: React UI for editing property metadata, property_config, and config_option.
 */

import { Suspense } from "react";

interface PropertySettingsPageProps {
  params: Promise<{ id: string }>;
}

async function PropertyIdLabel({ params }: PropertySettingsPageProps) {
  const { id } = await params;
  return <code className="rounded bg-neutral-100 px-1 py-0.5 text-xs">{id}</code>;
}

/**
 * Property settings page (SCR-02).
 * Restricted to managers; changes to unit_user_cap and owner_use_rented record
 * config_changed events in activity_event once connected to Supabase.
 */
export default function PropertySettingsPage({ params }: PropertySettingsPageProps) {
  return (
    <main className="mx-auto max-w-4xl space-y-6 p-6">
      <header className="space-y-1">
        <h1 className="text-2xl font-semibold tracking-tight">Property settings</h1>
        <p className="text-sm text-neutral-600">
          Property ID:{' '}
          <Suspense fallback={<code className="rounded bg-neutral-100 px-1 py-0.5 text-xs">...</code>}>
            <PropertyIdLabel params={params} />
          </Suspense>
        </p>
      </header>

      <section className="space-y-4 rounded-lg border border-neutral-200 p-6">
        <h2 className="text-base font-medium">Configuration keys</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="rounded-md border border-neutral-200 p-4">
            <p className="text-sm font-medium">unit_user_cap</p>
            <p className="text-xs text-neutral-600">
              Maximum active system users per unit (default: 4).
            </p>
          </div>
          <div className="rounded-md border border-neutral-200 p-4">
            <p className="text-sm font-medium">owner_use_rented</p>
            <p className="text-xs text-neutral-600">
              Allow owners to use common areas and register guests while rented (default: false).
            </p>
          </div>
        </div>
        <p className="text-xs text-neutral-500">
          Persistence and manager-only editing will activate after Trunk migrations are applied.
        </p>
      </section>
    </main>
  );
}
