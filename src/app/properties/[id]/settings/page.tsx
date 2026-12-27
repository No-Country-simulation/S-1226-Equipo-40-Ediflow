/**
 * Purpose: Render SCR-02 property settings screen connected to Supabase with mutations.
 * Inputs: Dynamic route parameter id (property id).
 * Outputs: Editable property details, property_config values, and config_option catalogs.
 */

import { Suspense } from "react";
import { connection } from "next/server";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { PageHeader } from "@/components/ui/page-header";
import { PropertyNav } from "@/components/ui/property-nav";
import { DEFAULT_LOCALE, getDictionary } from "@/lib/i18n";
import { createClient } from "@/lib/supabase/server";
import {
  CreateConfigOptionForm,
  PropertyConfigForm,
  PropertyInfoForm,
  ToggleOptionButton,
} from "./settings-forms";

interface PropertySettingsPageProps {
  params: Promise<{ id: string }>;
}

async function SettingsContent({ params }: PropertySettingsPageProps) {
  await connection();
  const { id } = await params;
  const supabase = await createClient();

  const [propertyRes, configRes, optionsRes] = await Promise.all([
    supabase.from("property").select("id, code, name, address").eq("id", id).maybeSingle(),
    supabase
      .from("property_config")
      .select("cfg_key, cfg_val, cfg_type, description")
      .eq("property_id", id)
      .order("cfg_key", { ascending: true }),
    supabase
      .from("config_option")
      .select("id, category, code, name, is_active")
      .eq("property_id", id)
      .order("category", { ascending: true })
      .order("sort_order", { ascending: true }),
  ]);

  if (propertyRes.error || configRes.error || optionsRes.error) {
    const err = propertyRes.error ?? configRes.error ?? optionsRes.error;
    return (
      <>
        <PropertyNav propertyId={id} active="settings" />
        <Card className="space-y-2 p-6">
          <p className="text-sm font-medium text-foreground">No se pudo cargar la configuración.</p>
          <p className="rounded-lg bg-surface-subtle px-3 py-2 font-mono text-xs text-foreground">
            {err?.message}
          </p>
        </Card>
      </>
    );
  }

  const property = propertyRes.data;
  const configs = configRes.data ?? [];
  const options = optionsRes.data ?? [];
  const t = getDictionary(DEFAULT_LOCALE);

  return (
    <>
      <PropertyNav propertyId={id} active="settings" />

      <PageHeader
        title={property ? `Configuración · ${property.name}` : "Configuración"}
        description={property?.address ?? "Parámetros generales y catálogos editables de la propiedad."}
        action={property ? <Badge variant="neutral">{property.code}</Badge> : undefined}
      />

      {property ? (
        <section className="space-y-3">
          <h2 className="text-base font-semibold text-foreground">Datos de la propiedad</h2>
          <PropertyInfoForm property={property} />
        </section>
      ) : null}

      <section className="space-y-3">
        <h2 className="text-base font-semibold text-foreground">Parámetros de la propiedad</h2>
        {configs.length === 0 ? (
          <Card className="p-5 text-sm text-muted-foreground">Sin parámetros configurados.</Card>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2">
            {configs.map((cfg) => (
              <PropertyConfigForm key={cfg.cfg_key} propertyId={id} config={cfg} />
            ))}
          </div>
        )}
      </section>

      <section className="space-y-3">
        <h2 className="text-base font-semibold text-foreground">Catálogos (config_option)</h2>
        <CreateConfigOptionForm propertyId={id} />
        {options.length === 0 ? (
          <Card className="p-5 text-sm text-muted-foreground">Sin opciones registradas.</Card>
        ) : (
          <Card className="overflow-x-auto p-0">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-border bg-surface-subtle text-xs text-muted-foreground">
                <tr>
                  <th className="px-4 py-2.5 font-medium">Categoría</th>
                  <th className="px-4 py-2.5 font-medium">Código</th>
                  <th className="px-4 py-2.5 font-medium">Nombre</th>
                  <th className="px-4 py-2.5 font-medium">Estado</th>
                  <th className="px-4 py-2.5 font-medium">Acción</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {options.map((opt) => (
                  <tr key={opt.id}>
                    <td className="px-4 py-2.5 text-muted-foreground">
                      {t.labels.optionCategories[opt.category] ?? opt.category}
                    </td>
                    <td className="px-4 py-2.5 font-mono text-xs">{opt.code}</td>
                    <td className="px-4 py-2.5 text-foreground">{opt.name}</td>
                    <td className="px-4 py-2.5">
                      <Badge variant="neutral">{opt.is_active ? "Activo" : "Inactivo"}</Badge>
                    </td>
                    <td className="px-4 py-2.5">
                      <ToggleOptionButton
                        propertyId={id}
                        optionId={opt.id}
                        isActive={opt.is_active}
                      />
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
 * Property settings page (SCR-02).
 *
 * @param props - Route params containing property id.
 * @returns Rendered settings screen.
 */
export default function PropertySettingsPage({ params }: PropertySettingsPageProps) {
  return (
    <main className="mx-auto max-w-5xl space-y-6 px-6 py-10">
      <Suspense fallback={<Card className="p-6 text-sm text-muted-foreground">Cargando configuración...</Card>}>
        <SettingsContent params={params} />
      </Suspense>
    </main>
  );
}
