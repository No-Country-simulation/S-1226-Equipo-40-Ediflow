/**
 * Purpose: Property selection screen (SCR-01) displaying real properties allowed by RLS.
 * Inputs: Authenticated Supabase session cookies and default locale dictionary.
 * Outputs: List of accessible properties with links to trunk modules, plus sign-out action.
 */

import { Suspense } from "react";
import Link from "next/link";
import { connection } from "next/server";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { PageHeader } from "@/components/ui/page-header";
import { SignOutButton } from "@/components/ui/sign-out-button";
import { getDictionary } from "@/lib/i18n";
import { getServerLocale } from "@/lib/i18n/server";
import { createClient } from "@/lib/supabase/server";

interface PropertyRow {
  id: string;
  code: string;
  name: string;
  address: string | null;
}

async function PropertyList() {
  await connection();
  const locale = await getServerLocale();
  const t = getDictionary(locale);
  const supabase = await createClient();

  const { data, error } = await supabase
    .from("property")
    .select("id, code, name, address")
    .eq("is_active", true)
    .order("name", { ascending: true });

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

  const properties: PropertyRow[] = data ?? [];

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
    <div className="grid gap-4 sm:grid-cols-2">
      {properties.map((property) => {
        const sections = [
          { href: `/properties/${property.code}/settings`, label: t.nav.settings },
          { href: `/properties/${property.code}/locations`, label: t.nav.locations },
          { href: `/properties/${property.code}/contacts`, label: t.nav.contacts },
          { href: `/properties/${property.code}/user-roles`, label: t.nav.userRoles },
        ];

        return (
          <Card key={property.id} className="space-y-4 p-5">
            <div className="flex items-start justify-between gap-3">
              <div className="space-y-1">
                <h2 className="text-lg font-semibold text-foreground">{property.name}</h2>
                {property.address ? (
                  <p className="text-sm text-muted-foreground">{property.address}</p>
                ) : null}
              </div>
              <Badge variant="neutral">{property.code}</Badge>
            </div>

            <div className="grid grid-cols-2 gap-2">
              {sections.map((section) => (
                <Link
                  key={section.href}
                  href={section.href}
                  className="rounded-lg border border-border bg-surface-card px-3 py-2 text-center text-sm font-medium text-foreground transition-colors hover:border-primary hover:bg-primary-soft hover:text-primary-soft-foreground"
                >
                  {section.label}
                </Link>
              ))}
            </div>
          </Card>
        );
      })}
    </div>
  );
}

/**
 * Property selection screen (SCR-01) backed by Supabase RLS.
 *
 * @returns The rendered selection page.
 */
async function SelectPropertyContent() {
  const locale = await getServerLocale();
  const t = getDictionary(locale);

  return (
    <>
      <PageHeader
        title={t.selectProperty.title}
        description={t.selectProperty.subtitle}
        action={<SignOutButton />}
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
