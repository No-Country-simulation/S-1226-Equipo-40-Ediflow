/**
 * Purpose: Property selection screen (SCR-01) displaying real properties allowed by RLS.
 * Inputs: Authenticated Supabase session cookies and default locale dictionary.
 * Outputs: Grid of accessible property cards (building image or placeholder, Overview, and Edit modal) plus create-property modal.
 */

import { Suspense } from "react";
import Link from "next/link";
import { connection } from "next/server";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { PageHeader } from "@/components/ui/page-header";
import { AssignManagerModal, type AssignableManager } from "@/app/select-property/assign-manager-modal";
import { CreatePropertyModal } from "@/app/select-property/create-property-modal";
import { EditPropertyModal } from "@/app/select-property/edit-property-modal";
import { getDictionary } from "@/lib/i18n";
import { getServerLocale } from "@/lib/i18n/server";
import { createClient } from "@/lib/supabase/server";

interface PropertyRow {
  id: string;
  code: string;
  name: string;
  address: string | null;
  image_url: string | null;
}

function BuildingPlaceholder() {
  return (
    <div className="flex h-36 w-full items-center justify-center border-b border-border bg-surface-subtle text-muted-foreground">
      <svg
        className="h-12 w-12"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <path d="M3 21h18" />
        <path d="M5 21V7l7-4 7 4v14" />
        <path d="M9 9h1M14 9h1M9 13h1M14 13h1M9 21v-4h6v4" />
      </svg>
    </div>
  );
}

async function PropertyList() {
  await connection();
  const locale = await getServerLocale();
  const t = getDictionary(locale);
  const supabase = await createClient();

  const [{ data, error }, adminRes] = await Promise.all([
    supabase
      .from("property")
      .select("id, code, name, address, image_url")
      .eq("is_active", true)
      .order("name", { ascending: true }),
    supabase.rpc("is_platform_admin"),
  ]);

  const isPlatformAdmin = adminRes.data === true;

  if (error) {
    return (
      <Card className="space-y-2">
        <h2 className="text-base font-medium text-foreground">
          {t.selectProperty.errorTitle}
        </h2>
        <p className="text-sm text-muted-foreground">
          {t.selectProperty.errorDescription}
        </p>
        <p className="rounded-lg bg-surface-subtle px-3 py-2 font-mono text-xs text-foreground">
          {error.code ? `[${error.code}] ` : ""}
          {error.message}
        </p>
      </Card>
    );
  }

  const properties: PropertyRow[] = (data ?? []) as PropertyRow[];
  const existingManagers: AssignableManager[] = [];

  if (isPlatformAdmin) {
    const { data: roleRows } = await supabase
      .from("user_role")
      .select("user_id, contact_id")
      .eq("role", "manager")
      .in("status", ["active", "pending"]);

    const contactIds = Array.from(
      new Set((roleRows ?? []).map((row) => row.contact_id).filter(Boolean))
    );

    if (contactIds.length > 0) {
      const { data: contactRows } = await supabase
        .from("contact")
        .select("id, display_name, email")
        .in("id", contactIds)
        .eq("is_active", true);

      const contactById = new Map(
        (contactRows ?? []).map((contact) => [contact.id, contact])
      );
      const managersByKey = new Map<string, AssignableManager>();

      for (const row of roleRows ?? []) {
        const contact = contactById.get(row.contact_id);
        if (!contact) {
          continue;
        }
        const key = contact.email?.toLowerCase() ?? row.user_id ?? contact.id;
        const existing = managersByKey.get(key);
        if (!existing) {
          managersByKey.set(key, {
            key,
            userId: row.user_id,
            displayName: contact.display_name,
            email: contact.email,
          });
        } else if (!existing.userId && row.user_id) {
          // Prefer the entry that already has a linked Supabase Auth user_id.
          existing.userId = row.user_id;
        }
      }

      existingManagers.push(...managersByKey.values());
      existingManagers.sort((a, b) => a.displayName.localeCompare(b.displayName));
    }
  }

  if (properties.length === 0) {
    return (
      <Card className="space-y-2">
        <h2 className="text-base font-medium text-foreground">{t.selectProperty.emptyTitle}</h2>
        <p className="text-sm text-muted-foreground">
          {t.selectProperty.emptyDescription}
        </p>
      </Card>
    );
  }

  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {properties.map((property) => (
        <div
          key={property.id}
          className="flex flex-col overflow-hidden rounded-2xl border border-border bg-surface-card transition-colors"
        >
          <div className="relative">
            {property.image_url ? (
              <img
                src={property.image_url}
                alt={property.name}
                className="h-40 w-full border-b border-border object-cover"
              />
            ) : (
              <BuildingPlaceholder />
            )}
          </div>

          <div className="flex flex-1 flex-col justify-between gap-5 px-6 pb-6 pt-3 text-left">
            <div className="space-y-1">
              <div className="flex justify-end">
                <Badge variant="neutral" className="whitespace-nowrap">
                  {property.code}
                </Badge>
              </div>
              <h2 className="truncate text-lg font-semibold text-foreground" title={property.name}>
                {property.name}
              </h2>
              {property.address ? (
                <p className="truncate text-sm text-muted-foreground" title={property.address}>
                  {property.address}
                </p>
              ) : null}
            </div>

            <div className="flex w-full items-center gap-2">
              <Link
                href={`/properties/${property.code}`}
                className="inline-flex h-9 flex-1 items-center justify-center whitespace-nowrap rounded-lg bg-primary px-3 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary-hover"
              >
                {t.selectProperty.overview}
              </Link>
              <EditPropertyModal
                property={property}
                triggerLabel={t.selectProperty.edit}
                title={t.selectProperty.editTitle}
                codeLabel={t.forms.property.code}
                nameLabel={t.forms.property.name}
                addressLabel={t.forms.property.address}
                imageLabel={t.selectProperty.imageLabel}
                imageHint={t.selectProperty.imageHint}
                submitLabel={t.selectProperty.editSubmit}
                savingLabel={t.common.saving}
                successLabel={t.selectProperty.editSuccess}
              />
              {isPlatformAdmin ? (
                <AssignManagerModal
                  propertyId={property.id}
                  propertyName={property.name}
                  managers={existingManagers}
                  triggerLabel={t.selectProperty.assignButton}
                  title={t.selectProperty.assignTitle}
                  existingModeLabel={t.selectProperty.assignExistingMode}
                  newModeLabel={t.selectProperty.assignNewMode}
                  selectContactLabel={t.selectProperty.assignSelectContact}
                  selectPlaceholder={t.selectProperty.assignSelectPlaceholder}
                  noContactsLabel={t.selectProperty.assignNoContacts}
                  fullNameLabel={t.selectProperty.assignFullName}
                  emailLabel={t.selectProperty.assignEmail}
                  submitLabel={t.selectProperty.assignSubmit}
                  savingLabel={t.common.saving}
                  successLabel={t.selectProperty.assignSuccess}
                />
              ) : null}
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

/**
 * Property selection screen (SCR-01) backed by Supabase RLS.
 *
 * @returns The rendered selection page.
 */
async function SelectPropertyContent() {
  await connection();
  const locale = await getServerLocale();
  const t = getDictionary(locale);
  const supabase = await createClient();
  const { data: isAdminData } = await supabase.rpc("is_platform_admin");
  const isPlatformAdmin = isAdminData === true;

  return (
    <>
      <PageHeader
        title={t.selectProperty.title}
        description={t.selectProperty.subtitle}
        action={
          isPlatformAdmin ? (
            <CreatePropertyModal
              triggerLabel={t.selectProperty.createButton}
              title={t.selectProperty.createTitle}
              codeLabel={t.forms.property.code}
              nameLabel={t.forms.property.name}
              addressLabel={t.forms.property.address}
              imageLabel={t.selectProperty.imageLabel}
              imageHint={t.selectProperty.imageHint}
              submitLabel={t.selectProperty.createSubmit}
              savingLabel={t.common.saving}
              successLabel={t.selectProperty.createSuccess}
            />
          ) : undefined
        }
      />

      <Suspense
        fallback={
          <Card className="p-6">
            <p className="text-sm text-muted-foreground">{t.selectProperty.loading}</p>
          </Card>
        }
      >
        <PropertyList />
      </Suspense>
    </>
  );
}

/**
 * Property selection screen (SCR-01) backed by Supabase RLS.
 *
 * @returns The rendered selection page wrapped in Suspense for cacheComponents.
 */
export default function SelectPropertyPage() {
  return (
    <main className="mx-auto max-w-5xl space-y-6 px-6 py-10">
      <Suspense
        fallback={
          <Card className="p-6">
            <p className="text-sm text-muted-foreground">...</p>
          </Card>
        }
      >
        <SelectPropertyContent />
      </Suspense>
    </main>
  );
}
