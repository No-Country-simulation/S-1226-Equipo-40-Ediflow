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
import { getDictionary } from "@/lib/i18n";
import { getServerLocale } from "@/lib/i18n/server";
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
  const locale = await getServerLocale();
  const t = getDictionary(locale);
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
          <p className="text-sm font-medium text-foreground">{t.settings.loadError}</p>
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

  return (
    <>
      <PropertyNav propertyId={id} active="settings" />

      <PageHeader
        title={property ? `${t.settings.title} · ${property.name}` : t.settings.title}
        description={property?.address ?? t.settings.subtitle}
        action={property ? <Badge variant="neutral">{property.code}</Badge> : undefined}
      />

      {property ? (
        <section className="space-y-3">
          <h2 className="text-base font-semibold text-foreground">{t.settings.propertyDataTitle}</h2>
          <PropertyInfoForm
            property={property}
            copy={t.forms.property}
            savingLabel={t.common.saving}
          />
        </section>
      ) : null}

      <section className="space-y-3">
        <h2 className="text-base font-semibold text-foreground">{t.settings.parametersTitle}</h2>
        {configs.length === 0 ? (
          <Card className="p-5 text-sm text-muted-foreground">{t.settings.parametersEmpty}</Card>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2">
            {configs.map((cfg) => (
              <PropertyConfigForm
                key={cfg.cfg_key}
                propertyId={id}
                config={cfg}
                saveLabel={t.forms.config.save}
              />
            ))}
          </div>
        )}
      </section>

      <section className="space-y-3">
        <h2 className="text-base font-semibold text-foreground">{t.settings.catalogsTitle}</h2>
        <CreateConfigOptionForm propertyId={id} copy={t.forms.configOption} />
        {options.length === 0 ? (
          <Card className="p-5 text-sm text-muted-foreground">{t.settings.catalogsEmpty}</Card>
        ) : (
          <Card className="overflow-x-auto p-0">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-border bg-surface-subtle text-xs text-muted-foreground">
                <tr>
                  <th className="px-4 py-2.5 font-medium">{t.settings.category}</th>
                  <th className="px-4 py-2.5 font-medium">{t.settings.code}</th>
                  <th className="px-4 py-2.5 font-medium">{t.settings.name}</th>
                  <th className="px-4 py-2.5 font-medium">{t.settings.status}</th>
                  <th className="px-4 py-2.5 font-medium">{t.common.actions}</th>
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
                      <Badge variant="neutral">
                        {opt.is_active ? t.common.active : t.common.inactive}
                      </Badge>
                    </td>
                    <td className="px-4 py-2.5">
                      <ToggleOptionButton
                        propertyId={id}
                        optionId={opt.id}
                        isActive={opt.is_active}
                        activateLabel={t.common.activate}
                        deactivateLabel={t.common.deactivate}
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
