/**
 * Purpose: Render SCR-01 property and private unit selection screen.
 * Inputs: Authenticated user context and selectable properties/units from Supabase.
 * Outputs: React UI allowing selection of a property and unit with summary details.
 */

import Link from 'next/link';

/**
 * Property and unit selection page (SCR-01).
 * Users with access to multiple units can pick the active unit to inspect
 * its active relationships and user_role grants once connected to Supabase.
 */
export default function SelectPropertyPage() {
  return (
    <main className="mx-auto max-w-4xl space-y-6 p-6">
      <header className="space-y-1">
        <h1 className="text-2xl font-semibold tracking-tight">Select property and unit</h1>
        <p className="text-sm text-neutral-600">
          Choose a property and, when applicable, a private unit to view active relationships and
          system access grants.
        </p>
      </header>

      <section className="rounded-lg border border-neutral-200 p-6">
        <p className="text-sm text-neutral-700">
          Database connection pending: once Trunk migrations are applied and{' '}
          <code className="rounded bg-neutral-100 px-1 py-0.5 text-xs">
            src/types/database.types.ts
          </code>{' '}
          is regenerated, this screen will list only the properties and units permitted by Row Level
          Security.
        </p>
        <div className="mt-4 flex flex-wrap gap-3">
          <Link
            href="/properties/demo/settings"
            className="rounded-md border border-neutral-300 px-3 py-1.5 text-sm font-medium hover:bg-neutral-50"
          >
            Settings (SCR-02)
          </Link>
          <Link
            href="/properties/demo/locations"
            className="rounded-md border border-neutral-300 px-3 py-1.5 text-sm font-medium hover:bg-neutral-50"
          >
            Locations (SCR-03)
          </Link>
          <Link
            href="/properties/demo/contacts"
            className="rounded-md border border-neutral-300 px-3 py-1.5 text-sm font-medium hover:bg-neutral-50"
          >
            Contacts (SCR-04)
          </Link>
          <Link
            href="/properties/demo/user-roles"
            className="rounded-md border border-neutral-300 px-3 py-1.5 text-sm font-medium hover:bg-neutral-50"
          >
            User roles (SCR-05)
          </Link>
        </div>
      </section>
    </main>
  );
}
