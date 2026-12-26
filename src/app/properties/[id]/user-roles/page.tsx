/**
 * Purpose: Render SCR-05 user roles and access requests screen.
 * Inputs: Dynamic route parameter id (property id).
 * Outputs: React UI shell for granting, requesting, approving, suspending, and revoking access.
 */

import { Suspense } from "react";

interface PropertyUserRolesPageProps {
  params: Promise<{ id: string }>;
}

async function PropertyIdLabel({ params }: PropertyUserRolesPageProps) {
  const { id } = await params;
  return <code className="rounded bg-neutral-100 px-1 py-0.5 text-xs">{id}</code>;
}

/**
 * User roles and access requests page (SCR-05).
 * Displays pending, active, suspended, and revoked user_role grants,
 * supports resident access requests (FL-03), invitation resend after 7 days (DEC-05),
 * and unit_user_cap feedback (AC-06).
 */
export default function PropertyUserRolesPage({ params }: PropertyUserRolesPageProps) {
  return (
    <main className="mx-auto max-w-4xl space-y-6 p-6">
      <header className="space-y-1">
        <h1 className="text-2xl font-semibold tracking-tight">User roles and access requests</h1>
        <p className="text-sm text-neutral-600">
          Property ID:{' '}
          <Suspense fallback={<code className="rounded bg-neutral-100 px-1 py-0.5 text-xs">...</code>}>
            <PropertyIdLabel params={params} />
          </Suspense>
        </p>
      </header>

      <section className="grid gap-3 sm:grid-cols-4">
        {(['pending', 'active', 'suspended', 'revoked'] as const).map((status) => (
          <div key={status} className="rounded-lg border border-neutral-200 p-4">
            <p className="text-xs font-medium uppercase tracking-wide text-neutral-500">{status}</p>
            <p className="mt-1 text-lg font-semibold">0</p>
          </div>
        ))}
      </section>

      <p className="text-xs text-neutral-500">
        Grant, request, approve, reject, suspend, restore, and revoke actions will connect to
        Supabase once Trunk migrations and RLS policies are applied.
      </p>
    </main>
  );
}
