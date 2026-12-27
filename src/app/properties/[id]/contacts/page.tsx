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
import { PropertyNav } from "@/components/ui/property-nav";
import { getDictionary } from "@/lib/i18n";
import { getServerLocale } from "@/lib/i18n/server";
import { createClient } from "@/lib/supabase/server";
import {
  CreateContactForm,
  DeactivateContactButton,
  EndRelationshipButton,
  StartRelationshipForm,
} from "./contacts-forms";

interface PropertyContactsPageProps {
  params: Promise<{ id: string }>;
}

async function ContactsContent({ params }: PropertyContactsPageProps) {
  await connection();
  const { id } = await params;
  const locale = await getServerLocale();
  const t = getDictionary(locale);
  const supabase = await createClient();

  const [propertyRes, contactsRes, relationsRes, unitsRes] = await Promise.all([
    supabase.from("property").select("id, code, name").eq("id", id).maybeSingle(),
    supabase
      .from("contact")
      .select("id, code, display_name, type, is_active")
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
  ]);

  if (propertyRes.error || contactsRes.error || relationsRes.error || unitsRes.error) {
    const err =
      propertyRes.error ?? contactsRes.error ?? relationsRes.error ?? unitsRes.error;
    return (
      <>
        <PropertyNav propertyId={id} active="contacts" />
        <Card className="space-y-2 p-6">
          <p className="text-sm font-medium text-foreground">{t.contacts.loadError}</p>
          <p className="rounded-lg bg-surface-subtle px-3 py-2 font-mono text-xs text-foreground">
            {err?.message}
          </p>
        </Card>
      </>
    );
  }

  const property = propertyRes.data;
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

  return (
    <>
      <PropertyNav propertyId={id} active="contacts" />

      <PageHeader
        title={property ? `${t.contacts.title} · ${property.name}` : t.contacts.title}
        description={t.contacts.subtitle}
        action={property ? <Badge variant="neutral">{property.code}</Badge> : undefined}
      />

      <CreateContactForm
        propertyId={id}
        copy={t.forms.contact}
        savingLabel={t.common.saving}
      />
      <StartRelationshipForm
        propertyId={id}
        contacts={contactOptions}
        units={unitOptions}
        copy={t.forms.relationship}
        roleLabels={t.labels.roles}
        savingLabel={t.common.saving}
      />

      <section className="space-y-3">
        <h2 className="text-base font-semibold text-foreground">{t.contacts.directoryTitle}</h2>
        {contacts.length === 0 ? (
          <Card className="p-6 text-sm text-muted-foreground">{t.contacts.directoryEmpty}</Card>
        ) : (
          <Card className="overflow-x-auto p-0">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-border bg-surface-subtle text-xs text-muted-foreground">
                <tr>
                  <th className="px-4 py-2.5 font-medium">{t.contacts.code}</th>
                  <th className="px-4 py-2.5 font-medium">{t.contacts.name}</th>
                  <th className="px-4 py-2.5 font-medium">{t.contacts.type}</th>
                  <th className="px-4 py-2.5 font-medium">{t.contacts.roles}</th>
                  <th className="px-4 py-2.5 font-medium">{t.contacts.status}</th>
                  <th className="px-4 py-2.5 text-right font-medium">{t.common.actions}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {contacts.map((contact) => {
                  const roles = rolesByContact.get(contact.id) ?? [];
                  return (
                    <tr key={contact.id}>
                      <td className="px-4 py-2.5 font-mono text-xs">{contact.code}</td>
                      <td className="px-4 py-2.5 font-medium text-foreground">
                        {contact.display_name}
                      </td>
                      <td className="px-4 py-2.5 text-muted-foreground">
                        {t.labels.contactTypes[contact.type] ?? contact.type}
                      </td>
                      <td className="px-4 py-2.5">
                        <div className="flex flex-wrap gap-1">
                          {roles.length > 0 ? (
                            roles.map((role) => (
                              <Badge key={role} variant="neutral">
                                {t.labels.roles[role] ?? role}
                              </Badge>
                            ))
                          ) : (
                            <span className="text-xs text-muted-foreground">—</span>
                          )}
                        </div>
                      </td>
                      <td className="px-4 py-2.5">
                        <Badge variant="neutral">
                          {contact.is_active ? t.common.active : t.common.inactive}
                        </Badge>
                      </td>
                      <td className="px-4 py-2.5 text-right">
                        {contact.is_active ? (
                          <DeactivateContactButton
                            propertyId={id}
                            contactId={contact.id}
                            label={t.common.deactivate}
                          />
                        ) : (
                          <span className="text-xs text-muted-foreground">—</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </Card>
        )}
      </section>

      <section className="space-y-3">
        <h2 className="text-base font-semibold text-foreground">{t.contacts.relationshipsTitle}</h2>
        {relations.length === 0 ? (
          <Card className="p-6 text-sm text-muted-foreground">{t.contacts.relationshipsEmpty}</Card>
        ) : (
          <Card className="overflow-x-auto p-0">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-border bg-surface-subtle text-xs text-muted-foreground">
                <tr>
                  <th className="px-4 py-2.5 font-medium">{t.contacts.contact}</th>
                  <th className="px-4 py-2.5 font-medium">{t.contacts.role}</th>
                  <th className="px-4 py-2.5 font-medium">{t.contacts.scope}</th>
                  <th className="px-4 py-2.5 font-medium">{t.contacts.validity}</th>
                  <th className="px-4 py-2.5 text-right font-medium">{t.common.actions}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {relations.map((rel) => (
                  <tr key={rel.id}>
                    <td className="px-4 py-2.5 font-medium text-foreground">
                      {contactNameById.get(rel.contact_id) ?? rel.contact_id}
                    </td>
                    <td className="px-4 py-2.5">
                      <Badge variant="neutral">{t.labels.roles[rel.role] ?? rel.role}</Badge>
                    </td>
                    <td className="px-4 py-2.5 text-muted-foreground">
                      {rel.ref_type === "private_unit"
                        ? unitLabelById.get(rel.ref_id) ?? rel.ref_id
                        : t.contacts.propertyScope}
                    </td>
                    <td className="px-4 py-2.5 font-mono text-xs text-muted-foreground">
                      {rel.valid_from} → {rel.valid_to ?? t.contacts.inEffect}
                    </td>
                    <td className="px-4 py-2.5 text-right">
                      {rel.is_active && rel.valid_to === null ? (
                        <EndRelationshipButton
                          propertyId={id}
                          relationshipId={rel.id}
                          label={t.forms.relationship.end}
                        />
                      ) : (
                        <span className="text-xs text-muted-foreground">{t.contacts.closed}</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Card>
        )}
      </section>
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
