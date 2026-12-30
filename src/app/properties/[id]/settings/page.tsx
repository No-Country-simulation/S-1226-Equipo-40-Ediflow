/**
 * Purpose: Render SCR-02 property settings screen connected to Supabase with mutations.
 * Inputs: Dynamic route parameter id (property id).
 * Outputs: Editable property details, property_config values, and config_option catalogs.
 */

import { Suspense } from "react";
import { connection } from "next/server";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { ModalTrigger } from "@/components/ui/modal";
import { PageHeader } from "@/components/ui/page-header";
import { resolveProperty } from "@/features/properties/resolve-property";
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
  const { id: segment } = await params;
  const locale = await getServerLocale();
  const t = getDictionary(locale);
  const supabase = await createClient();

  const propertyRes = await resolveProperty(supabase, segment);
  if (propertyRes.error || !propertyRes.data) {
    return (
      <Card className="space-y-2 p-6">
        <p className="text-sm font-medium text-foreground">{t.settings.loadError}</p>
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

  const [configRes, optionsRes] = await Promise.all([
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

  if (configRes.error || optionsRes.error) {
    const err = configRes.error ?? optionsRes.error;
    return (
      <Card className="space-y-2 p-6">
        <p className="text-sm font-medium text-foreground">{t.settings.loadError}</p>
        <p className="rounded-lg bg-surface-subtle px-3 py-2 font-mono text-xs text-foreground">
          {err?.message}
        </p>
      </Card>
    );
  }

  const configs = configRes.data ?? [];
  const options = optionsRes.data ?? [];

  return (
    <>
      <PageHeader
        title={property ? `${t.settings.title} · ${property.name}` : t.settings.title}
        description={property?.address ?? t.settings.subtitle}
        action={property ? <Badge variant="neutral">{property.code}</Badge> : undefined}
      />

      {property ? (
        <section className="space-y-3">
          <h2 className="text-base font-semibold text-foreground">{t.settings.propertyDataTitle}</h2>
          <Card>
            <PropertyInfoForm
              property={property}
              copy={t.forms.property}
              savingLabel={t.common.saving}
              imageLabel={t.selectProperty.imageLabel}
              imageHint={t.selectProperty.imageHint}
            />
          </Card>
        </section>
      ) : null}

      <section className="space-y-3">
        <h2 className="text-base font-semibold text-foreground">{t.settings.parametersTitle}</h2>
        {configs.length === 0 ? (
          <Card className="p-5 text-sm text-muted-foreground">{t.settings.parametersEmpty}</Card>
        ) : (
          <Card className="divide-y divide-border">
            {configs.map((cfg) => {
              const meta = t.settings.configLabels[cfg.cfg_key];
              return (
                <PropertyConfigForm
                  key={cfg.cfg_key}
                  propertyId={id}
                  config={cfg}
                  displayLabel={meta?.label ?? cfg.cfg_key}
                  displayDescription={meta?.description}
                  saveLabel={t.forms.config.save}
                  yesLabel={t.common.yes}
                  noLabel={t.common.no}
                />
              );
            })}
          </Card>
        )}
      </section>

      <section className="space-y-3">
        <h2 className="text-base font-semibold text-foreground">{t.settings.catalogsTitle}</h2>
        <Card className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="min-w-0 space-y-0.5">
            <p className="text-sm font-semibold text-foreground">
              {t.settings.catalogsCardTitle} ({options.length})
            </p>
            <p className="text-xs text-muted-foreground">{t.settings.catalogsDescription}</p>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <ModalTrigger
              triggerLabel={t.settings.manageButton}
              title={t.settings.catalogsTitle}
              variant="secondary"
              maxWidthClass="max-w-2xl"
            >
              <div className="space-y-4">
                <CreateConfigOptionForm
                  propertyId={id}
                  copy={t.forms.configOption}
                  categoryLabels={t.labels.optionCategories}
                />
                {options.length === 0 ? (
                  <p className="text-sm text-muted-foreground">{t.settings.catalogsEmpty}</p>
                ) : (
                  <div className="max-h-64 overflow-y-auto rounded-lg border border-border">
                    <table className="w-full text-left text-sm">
                      <thead className="border-b border-border bg-surface-subtle text-xs text-muted-foreground">
                        <tr>
                          <th className="px-3 py-2 font-medium">{t.settings.category}</th>
                          <th className="px-3 py-2 font-medium">{t.settings.code}</th>
                          <th className="px-3 py-2 font-medium">{t.settings.name}</th>
                          <th className="px-3 py-2 font-medium">{t.common.actions}</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-border">
                        {options.map((opt) => (
                          <tr key={opt.id}>
                            <td className="px-3 py-2 text-muted-foreground">
                              {t.labels.optionCategories[opt.category] ?? opt.category}
                            </td>
                            <td className="px-3 py-2 font-mono text-xs">{opt.code}</td>
                            <td className="px-3 py-2 text-foreground">{opt.name}</td>
                            <td className="px-3 py-2">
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
                  </div>
                )}
              </div>
            </ModalTrigger>
          </div>
        </Card>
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
