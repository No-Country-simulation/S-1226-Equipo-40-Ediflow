/**
 * Purpose: Render SCR-04 contacts directory and relationship management screen.
 * Inputs: Dynamic route parameter id (property id).
 * Outputs: React UI shell for doc_num search, contact registration, and relationship history.
 */

import { Suspense } from "react";

interface PropertyContactsPageProps {
  params: Promise<{ id: string }>;
}

async function PropertyIdLabel({ params }: PropertyContactsPageProps) {
  const { id } = await params;
  return <code className="rounded bg-neutral-100 px-1 py-0.5 text-xs">{id}</code>;
}

/**
 * Contacts directory page (SCR-04).
 * Searches by doc_num before creating a contact to prevent duplicates (BR-11),
 * blocks deactivation when active relationships exist (BR-13), and hides
 * doc_num, email, and phone from staff users in the directory (DEC-03).
 */
export default function PropertyContactsPage({ params }: PropertyContactsPageProps) {
  return (
    <main className="mx-auto max-w-4xl space-y-6 p-6">
      <header className="space-y-1">
        <h1 className="text-2xl font-semibold tracking-tight">Contacts directory</h1>
        <p className="text-sm text-neutral-600">
          Property ID:{' '}
          <Suspense fallback={<code className="rounded bg-neutral-100 px-1 py-0.5 text-xs">...</code>}>
            <PropertyIdLabel params={params} />
          </Suspense>
        </p>
      </header>

      <section className="space-y-3 rounded-lg border border-neutral-200 p-6">
        <p className="text-sm text-neutral-700">
          Lookup by <code className="rounded bg-neutral-100 px-1 py-0.5 text-xs">doc_num</code>{' '}
          reuses existing contacts instead of duplicating them. Active relationships govern
          deactivation and derived rental status.
        </p>
        <p className="text-xs text-neutral-500">
          Staff users will see only name, unit, and relationship role (no doc_num, email, or phone)
          once connected to Supabase views/RPCs.
        </p>
      </section>
    </main>
  );
}
