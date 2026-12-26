/**
 * Purpose: Render SCR-03 physical structure screen for locations, units, and common areas.
 * Inputs: Dynamic route parameter id (property id).
 * Outputs: React UI shell for hierarchical location, private_unit, and common_area management.
 */

import { Suspense } from "react";

interface PropertyLocationsPageProps {
  params: Promise<{ id: string }>;
}

async function PropertyIdLabel({ params }: PropertyLocationsPageProps) {
  const { id } = await params;
  return <code className="rounded bg-neutral-100 px-1 py-0.5 text-xs">{id}</code>;
}

/**
 * Physical structure page (SCR-03).
 * Managers can create, edit, and soft-deactivate (is_active = false) hierarchical
 * locations, private units, and common areas.
 */
export default function PropertyLocationsPage({ params }: PropertyLocationsPageProps) {
  return (
    <main className="mx-auto max-w-4xl space-y-6 p-6">
      <header className="space-y-1">
        <h1 className="text-2xl font-semibold tracking-tight">Physical structure</h1>
        <p className="text-sm text-neutral-600">
          Property ID:{' '}
          <Suspense fallback={<code className="rounded bg-neutral-100 px-1 py-0.5 text-xs">...</code>}>
            <PropertyIdLabel params={params} />
          </Suspense>
        </p>
      </header>

      <section className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-lg border border-neutral-200 p-4">
          <h2 className="text-sm font-medium">Locations</h2>
          <p className="mt-1 text-xs text-neutral-600">
            Hierarchical towers, floors, and zones (parent_id).
          </p>
        </div>
        <div className="rounded-lg border border-neutral-200 p-4">
          <h2 className="text-sm font-medium">Private units</h2>
          <p className="mt-1 text-xs text-neutral-600">
            Apartments or units linked to a location.
          </p>
        </div>
        <div className="rounded-lg border border-neutral-200 p-4">
          <h2 className="text-sm font-medium">Common areas</h2>
          <p className="mt-1 text-xs text-neutral-600">
            Shared spaces such as halls, grills, and coworking.
          </p>
        </div>
      </section>
    </main>
  );
}
