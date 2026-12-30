/**
 * Purpose: Render SCR-05 user roles and access requests screen connected to Supabase with mutations.
 * Inputs: Dynamic route parameter id (property id).
 * Outputs: Status counters, grant access form, and interactive user_role table.
 */

import { Suspense } from "react";
import { connection } from "next/server";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { PageHeader } from "@/components/ui/page-header";
import { resolveProperty } from "@/features/properties/resolve-property";
import { getDictionary } from "@/lib/i18n";
import { getServerLocale } from "@/lib/i18n/server";
import { createClient } from "@/lib/supabase/server";
import { UserRolesWorkspace } from "./user-roles-workspace";

interface PropertyUserRolesPageProps {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ contactId?: string }>;
}

const STATUS_ORDER = ["pending", "active", "suspended", "revoked"] as const;

async function UserRolesContent({ params, searchParams }: PropertyUserRolesPageProps) {
  await connection();
  const { id: segment } = await params;
  const { contactId: defaultContactId } = await searchParams;
  const locale = await getServerLocale();
  const t = getDictionary(locale);
  const supabase = await createClient();

  const propertyRes = await resolveProperty(supabase, segment);
  if (propertyRes.error || !propertyRes.data) {
    return (
      <Card className="space-y-2 p-6">
        <p className="text-sm font-medium text-foreground">{t.userRoles.loadError}</p>
        {propertyRes.error ? (
          <p className="rounded-lg bg-surface-subtle px-3 py-2 font-mono text-xs text-foreground">
            {propertyRes.error.message}
          </p>
        ) : null}
      </Card>
    );
  }

  const property = propertyRes.data;
  const id = property.id;

  const [rolesRes, contactsRes, unitsRes] = await Promise.all([
    supabase
      .from("user_role")
      .select("id, user_id, contact_id, unit_id, role, status")
      .eq("property_id", id)
      .order("role", { ascending: true }),
    supabase.from("contact").select("id, display_name").eq("property_id", id),
    supabase.from("private_unit").select("id, name").eq("property_id", id),
  ]);

  if (rolesRes.error || contactsRes.error || unitsRes.error) {
    const err = rolesRes.error ?? contactsRes.error ?? unitsRes.error;
    return (
      <Card className="space-y-2 p-6">
        <p className="text-sm font-medium text-foreground">{t.userRoles.loadError}</p>
        <p className="rounded-lg bg-surface-subtle px-3 py-2 font-mono text-xs text-foreground">
          {err?.message}
        </p>
      </Card>
    );
  }

  const roles = rolesRes.data ?? [];
  const contactNames = new Map((contactsRes.data ?? []).map((c) => [c.id, c.display_name]));
  const unitNames = new Map((unitsRes.data ?? []).map((u) => [u.id, u.name]));
  const contactOptions = (contactsRes.data ?? []).map((c) => ({ id: c.id, label: c.display_name }));
  const unitOptions = (unitsRes.data ?? []).map((u) => ({ id: u.id, label: u.name }));

  const counts = new Map<string, number>();
  for (const row of roles) {
    counts.set(row.status, (counts.get(row.status) ?? 0) + 1);
  }

  const roleItems = roles.map((row) => ({
    id: row.id,
    contact_name: contactNames.get(row.contact_id) ?? row.contact_id,
    role: row.role,
    unit_label: row.unit_id
      ? unitNames.get(row.unit_id) ?? row.unit_id
      : t.userRoles.entireProperty,
    status: row.status,
    is_linked: Boolean(row.user_id),
  }));

  return (
    <>
      <PageHeader
        title={property ? `${t.userRoles.title} · ${property.name}` : t.userRoles.title}
        description={t.userRoles.subtitle}
        action={property ? <Badge variant="neutral">{property.code}</Badge> : undefined}
      />

      <section className="grid gap-3 sm:grid-cols-4">
        {STATUS_ORDER.map((status) => (
          <Card key={status} className="p-4">
            <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
              {t.labels.userRoleStatuses[status] ?? status}
            </p>
            <p className="mt-1 text-2xl font-semibold text-foreground">{counts.get(status) ?? 0}</p>
          </Card>
        ))}
      </section>

      <UserRolesWorkspace
        propertyId={id}
        roles={roleItems}
        contactOptions={contactOptions}
        unitOptions={unitOptions}
        copy={t.userRoles}
        commonCopy={t.common}
        formsCopy={t.forms}
        roleLabels={t.labels.roles}
        statusLabels={t.labels.userRoleStatuses}
        defaultContactId={defaultContactId}
      />
    </>
  );
}

/**
 * User roles and access requests page (SCR-05).
 *
 * @param props - Route params containing property id.
 * @returns Rendered user roles screen.
 */
export default function PropertyUserRolesPage({ params, searchParams }: PropertyUserRolesPageProps) {
  return (
    <main className="mx-auto max-w-5xl space-y-6 px-6 py-10">
      <Suspense fallback={<Card className="p-6 text-sm text-muted-foreground">Cargando roles...</Card>}>
        <UserRolesContent params={params} searchParams={searchParams} />
      </Suspense>
    </main>
  );
}
