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
import { PropertyNav } from "@/components/ui/property-nav";
import type { UserRoleStatus } from "@/lib/constants/statuses";
import { getDictionary } from "@/lib/i18n";
import { getServerLocale } from "@/lib/i18n/server";
import { createClient } from "@/lib/supabase/server";
import { GrantAccessForm, UserRoleActions } from "./user-roles-forms";

interface PropertyUserRolesPageProps {
  params: Promise<{ id: string }>;
}

const STATUS_ORDER = ["pending", "active", "suspended", "revoked"] as const;

async function UserRolesContent({ params }: PropertyUserRolesPageProps) {
  await connection();
  const { id } = await params;
  const locale = await getServerLocale();
  const t = getDictionary(locale);
  const supabase = await createClient();

  const [propertyRes, rolesRes, contactsRes, unitsRes] = await Promise.all([
    supabase.from("property").select("id, code, name").eq("id", id).maybeSingle(),
    supabase
      .from("user_role")
      .select("id, user_id, contact_id, unit_id, role, status")
      .eq("property_id", id)
      .order("role", { ascending: true }),
    supabase.from("contact").select("id, display_name").eq("property_id", id),
    supabase.from("private_unit").select("id, name").eq("property_id", id),
  ]);

  if (propertyRes.error || rolesRes.error || contactsRes.error || unitsRes.error) {
    const err = propertyRes.error ?? rolesRes.error ?? contactsRes.error ?? unitsRes.error;
    return (
      <>
        <PropertyNav propertyId={id} active="user-roles" />
        <Card className="space-y-2 p-6">
          <p className="text-sm font-medium text-foreground">{t.userRoles.loadError}</p>
          <p className="rounded-lg bg-surface-subtle px-3 py-2 font-mono text-xs text-foreground">
            {err?.message}
          </p>
        </Card>
      </>
    );
  }

  const property = propertyRes.data;
  const roles = rolesRes.data ?? [];
  const contactNames = new Map((contactsRes.data ?? []).map((c) => [c.id, c.display_name]));
  const unitNames = new Map((unitsRes.data ?? []).map((u) => [u.id, u.name]));
  const contactOptions = (contactsRes.data ?? []).map((c) => ({ id: c.id, label: c.display_name }));
  const unitOptions = (unitsRes.data ?? []).map((u) => ({ id: u.id, label: u.name }));

  const counts = new Map<string, number>();
  for (const row of roles) {
    counts.set(row.status, (counts.get(row.status) ?? 0) + 1);
  }

  return (
    <>
      <PropertyNav propertyId={id} active="user-roles" />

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

      <GrantAccessForm
        propertyId={id}
        contacts={contactOptions}
        units={unitOptions}
        copy={t.forms.grantAccess}
        roleLabels={t.labels.roles}
        savingLabel={t.common.saving}
      />

      {roles.length === 0 ? (
        <Card className="p-6 text-sm text-muted-foreground">{t.userRoles.empty}</Card>
      ) : (
        <Card className="overflow-x-auto p-0">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-border bg-surface-subtle text-xs text-muted-foreground">
              <tr>
                <th className="px-4 py-2.5 font-medium">{t.userRoles.contact}</th>
                <th className="px-4 py-2.5 font-medium">{t.userRoles.role}</th>
                <th className="px-4 py-2.5 font-medium">{t.userRoles.unit}</th>
                <th className="px-4 py-2.5 font-medium">{t.userRoles.status}</th>
                <th className="px-4 py-2.5 font-medium">{t.userRoles.auth}</th>
                <th className="px-4 py-2.5 text-right font-medium">{t.common.actions}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {roles.map((row) => (
                <tr key={row.id}>
                  <td className="px-4 py-2.5 font-medium text-foreground">
                    {contactNames.get(row.contact_id) ?? row.contact_id}
                  </td>
                  <td className="px-4 py-2.5">
                    <Badge variant="neutral">{t.labels.roles[row.role] ?? row.role}</Badge>
                  </td>
                  <td className="px-4 py-2.5 text-muted-foreground">
                    {row.unit_id
                      ? unitNames.get(row.unit_id) ?? row.unit_id
                      : t.userRoles.entireProperty}
                  </td>
                  <td className="px-4 py-2.5">
                    <Badge variant="neutral">
                      {t.labels.userRoleStatuses[row.status] ?? row.status}
                    </Badge>
                  </td>
                  <td className="px-4 py-2.5 text-xs text-muted-foreground">
                    {row.user_id ? t.userRoles.linked : t.userRoles.pending}
                  </td>
                  <td className="px-4 py-2.5 text-right">
                    <UserRoleActions
                      propertyId={id}
                      userRoleId={row.id}
                      status={row.status as UserRoleStatus}
                      copy={t.forms.userRoleActions}
                    />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      )}
    </>
  );
}

/**
 * User roles and access requests page (SCR-05).
 *
 * @param props - Route params containing property id.
 * @returns Rendered user roles screen.
 */
export default function PropertyUserRolesPage({ params }: PropertyUserRolesPageProps) {
  return (
    <main className="mx-auto max-w-5xl space-y-6 px-6 py-10">
      <Suspense fallback={<Card className="p-6 text-sm text-muted-foreground">Cargando roles...</Card>}>
        <UserRolesContent params={params} />
      </Suspense>
    </main>
  );
}
