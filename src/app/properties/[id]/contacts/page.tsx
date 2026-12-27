/**
 * Purpose: Render SCR-04 contacts directory connected to Supabase (read-only).
 * Inputs: Dynamic route parameter id (property id).
 * Outputs: Directory table of contacts and their relationship roles without exposing personal fields.
 */

import { Suspense } from "react";
import { connection } from "next/server";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { PageHeader } from "@/components/ui/page-header";
import { PropertyNav } from "@/components/ui/property-nav";
import { DEFAULT_LOCALE, getDictionary } from "@/lib/i18n";
import { createClient } from "@/lib/supabase/server";

interface PropertyContactsPageProps {
  params: Promise<{ id: string }>;
}

async function ContactsContent({ params }: PropertyContactsPageProps) {
  await connection();
  const { id } = await params;
  const supabase = await createClient();

  const [propertyRes, contactsRes, relationsRes] = await Promise.all([
    supabase.from("property").select("id, code, name").eq("id", id).maybeSingle(),
    supabase
      .from("contact")
      .select("id, code, display_name, type, is_active")
      .eq("property_id", id)
      .order("display_name", { ascending: true }),
    supabase
      .from("contact_relationship")
      .select("contact_id, role, ref_type, valid_to")
      .eq("property_id", id),
  ]);

  if (propertyRes.error || contactsRes.error || relationsRes.error) {
    const err = propertyRes.error ?? contactsRes.error ?? relationsRes.error;
    return (
      <>
        <PropertyNav propertyId={id} active="contacts" />
        <Card className="space-y-2 p-6">
          <p className="text-sm font-medium text-foreground">No se pudieron cargar los contactos.</p>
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
  const t = getDictionary(DEFAULT_LOCALE);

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
        title={property ? `Contactos · ${property.name}` : "Contactos"}
        description="Directorio de personas y empresas vinculadas a la propiedad."
        action={property ? <Badge variant="neutral">{property.code}</Badge> : undefined}
      />

      {contacts.length === 0 ? (
        <Card className="p-6 text-sm text-muted-foreground">Sin contactos registrados.</Card>
      ) : (
        <Card className="overflow-x-auto p-0">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-border bg-surface-subtle text-xs text-muted-foreground">
              <tr>
                <th className="px-4 py-2.5 font-medium">Código</th>
                <th className="px-4 py-2.5 font-medium">Nombre</th>
                <th className="px-4 py-2.5 font-medium">Tipo</th>
                <th className="px-4 py-2.5 font-medium">Roles</th>
                <th className="px-4 py-2.5 font-medium">Estado</th>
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
                      <Badge variant="neutral">{contact.is_active ? "Activo" : "Inactivo"}</Badge>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </Card>
      )}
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
