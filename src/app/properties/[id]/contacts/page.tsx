/**
 * Purpose: Render SCR-04 contacts directory connected to Supabase with mutations.
 * Inputs: Dynamic route parameter id (property id).
 * Outputs: Interactive directory of contacts and contact_relationship lifecycle controls.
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
import { ContactsWorkspace } from "./contacts-workspace";

interface PropertyContactsPageProps {
  params: Promise<{ id: string }>;
}

async function ContactsContent({ params }: PropertyContactsPageProps) {
  await connection();
  const { id: segment } = await params;
  const locale = await getServerLocale();
  const t = getDictionary(locale);
  const supabase = await createClient();

  const propertyRes = await resolveProperty(supabase, segment);
  if (propertyRes.error || !propertyRes.data) {
    return (
      <Card className="space-y-2 p-6">
        <p className="text-sm font-medium text-foreground">{t.contacts.loadError}</p>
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

  const [contactsRes, relationsRes, unitsRes, userRolesRes] = await Promise.all([
    supabase
      .from("contact")
      .select("id, code, first_name, last_name, display_name, type, doc_type, doc_num, phone, email, is_active")
      .eq("property_id", id)
      .order("display_name", { ascending: true }),
    supabase
      .from("contact_relationship")
      .select("id, contact_id, role, ref_type, ref_id, valid_from, valid_to, is_active")
      .eq("property_id", id)
      .order("valid_from", { ascending: false }),
    supabase
      .from("private_unit")
      .select("id, code, name")
      .eq("property_id", id)
      .eq("is_active", true)
      .order("code", { ascending: true }),
    supabase
      .from("user_role")
      .select("contact_id, role, status")
      .eq("property_id", id)
      .neq("status", "revoked"),
  ]);

  if (contactsRes.error || relationsRes.error || unitsRes.error) {
    const err = contactsRes.error ?? relationsRes.error ?? unitsRes.error;
    return (
      <Card className="space-y-2 p-6">
        <p className="text-sm font-medium text-foreground">{t.contacts.loadError}</p>
        <p className="rounded-lg bg-surface-subtle px-3 py-2 font-mono text-xs text-foreground">
          {err?.message}
        </p>
      </Card>
    );
  }

  const contacts = contactsRes.data ?? [];
  const relations = relationsRes.data ?? [];
  const units = unitsRes.data ?? [];

  const contactNameById = new Map(contacts.map((c) => [c.id, c.display_name]));
  const unitLabelById = new Map(units.map((u) => [u.id, u.name]));
  const contactOptions = contacts
    .filter((c) => c.is_active)
    .map((c) => ({ id: c.id, label: `${c.display_name} (${c.code})` }));
  const unitOptions = units.map((u) => ({ id: u.id, label: `${u.name} (${u.code})` }));

  const rolesByContact = new Map<string, string[]>();
  for (const rel of relations) {
    const current = rolesByContact.get(rel.contact_id) ?? [];
    if (!current.includes(rel.role)) {
      current.push(rel.role);
    }
    rolesByContact.set(rel.contact_id, current);
  }
  for (const ur of userRolesRes.data ?? []) {
    const current = rolesByContact.get(ur.contact_id) ?? [];
    if (!current.includes(ur.role)) {
      current.push(ur.role);
    }
    rolesByContact.set(ur.contact_id, current);
  }

  const contactItems = contacts.map((c) => ({
    id: c.id,
    code: c.code,
    first_name: c.first_name,
    last_name: c.last_name,
    display_name: c.display_name,
    type: c.type,
    doc_type: c.doc_type,
    doc_num: c.doc_num,
    phone: c.phone,
    email: c.email,
    is_active: c.is_active,
    roles: rolesByContact.get(c.id) ?? [],
  }));

  const relationshipItems = relations.map((rel) => ({
    id: rel.id,
    contact_id: rel.contact_id,
    contact_name: contactNameById.get(rel.contact_id) ?? rel.contact_id,
    role: rel.role,
    ref_type: rel.ref_type,
    scope_label:
      rel.ref_type === "private_unit"
        ? unitLabelById.get(rel.ref_id) ?? rel.ref_id
        : t.contacts.propertyScope,
    valid_from: rel.valid_from,
    valid_to: rel.valid_to,
    is_active: rel.is_active,
  }));

  return (
    <>
      <PageHeader
        title={property ? `${t.contacts.title} · ${property.name}` : t.contacts.title}
        description={t.contacts.subtitle}
        action={property ? <Badge variant="neutral">{property.code}</Badge> : undefined}
      />

      <ContactsWorkspace
        propertyId={id}
        contacts={contactItems}
        relationships={relationshipItems}
        contactOptions={contactOptions}
        unitOptions={unitOptions}
        copy={t.contacts}
        commonCopy={t.common}
        formsCopy={t.forms}
        roleLabels={t.labels.roles}
        contactTypeLabels={t.labels.contactTypes}
      />
    </>
  );
}

/**
 * Contacts directory page (SCR-04).
 *
 * @param props - Route params containing property id.
 * @returns Rendered contacts screen.
 */
export default function PropertyContactsPage({ params }: PropertyContactsPageProps) {
  return (
    <main className="mx-auto max-w-5xl space-y-6 px-6 py-10">
      <Suspense fallback={<Card className="p-6 text-sm text-muted-foreground">Cargando contactos...</Card>}>
        <ContactsContent params={params} />
      </Suspense>
    </main>
  );
}
