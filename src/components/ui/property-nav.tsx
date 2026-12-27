/**
 * Purpose: Shared navigation header for trunk screens under /properties/[id].
 * Inputs: propertyId and the currently active section key.
 * Outputs: Navigation links between trunk sections, back link to property list, and sign-out button.
 */

import Link from "next/link";
import { SignOutButton } from "@/components/ui/sign-out-button";

type PropertySection = "settings" | "locations" | "contacts" | "user-roles";

interface PropertyNavProps {
  propertyId: string;
  active: PropertySection;
}

const NAV_ITEMS: { key: PropertySection; label: string }[] = [
  { key: "settings", label: "Configuración" },
  { key: "locations", label: "Estructura física" },
  { key: "contacts", label: "Contactos" },
  { key: "user-roles", label: "Roles y accesos" },
];

/**
 * Renders top navigation links for a property's trunk pages.
 *
 * @param props - Property ID and active tab key.
 * @returns The navigation bar element.
 */
export function PropertyNav({ propertyId, active }: PropertyNavProps) {
  return (
    <nav className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-4">
      <div className="flex flex-wrap items-center gap-2">
        <Link
          href="/select-property"
          className="rounded-lg border border-border bg-surface-card px-3 py-1.5 text-sm font-medium text-muted-foreground transition-colors hover:border-border-strong hover:text-foreground"
        >
          ← Propiedades
        </Link>

        {NAV_ITEMS.map((item) => {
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

      <SignOutButton />
    </nav>
  );
}
