/**
 * Purpose: Shared navigation header for trunk screens under /properties/[id].
 * Inputs: propertyId and the currently active section key.
 * Outputs: Navigation links between trunk sections, back link to property list, and sign-out button.
 */

import Link from "next/link";
import { SignOutButton } from "@/components/ui/sign-out-button";
import { getDictionary } from "@/lib/i18n";
import { getServerLocale } from "@/lib/i18n/server";

type PropertySection = "settings" | "locations" | "contacts" | "user-roles";

interface PropertyNavProps {
  propertyId: string;
  active: PropertySection;
}

/**
 * Renders top navigation links for a property's trunk pages.
 *
 * @param props - Property ID and active tab key.
 * @returns The navigation bar element.
 */
export async function PropertyNav({ propertyId, active }: PropertyNavProps) {
  const locale = await getServerLocale();
  const t = getDictionary(locale);

  const navItems: { key: PropertySection; label: string }[] = [
    { key: "settings", label: t.nav.settings },
    { key: "locations", label: t.nav.locations },
    { key: "contacts", label: t.nav.contacts },
    { key: "user-roles", label: t.nav.userRoles },
  ];

  return (
    <nav className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-4">
      <div className="flex flex-wrap items-center gap-2">
        <Link
          href="/select-property"
          className="rounded-lg border border-border bg-surface-card px-3 py-1.5 text-sm font-medium text-muted-foreground transition-colors hover:border-border-strong hover:text-foreground"
        >
          {t.nav.propertiesBack}
        </Link>

        {navItems.map((item) => {
          const isActive = item.key === active;
          return (
            <Link
              key={item.key}
              href={`/properties/${propertyId}/${item.key}`}
              className={`rounded-lg px-3 py-1.5 text-sm font-medium transition-colors ${
                isActive
                  ? "bg-primary text-primary-foreground"
                  : "border border-border bg-surface-card text-foreground hover:border-primary hover:bg-primary-soft hover:text-primary-soft-foreground"
              }`}
            >
              {item.label}
            </Link>
          );
        })}
      </div>

      <SignOutButton label={t.common.signOut} pendingLabel={t.common.signingOut} />
    </nav>
  );
}
