/**
 * Purpose: Render SCR-03 physical structure screen connected to Supabase with mutations.
 * Inputs: Dynamic route parameter id (property id).
 * Outputs: Interactive lists of locations, private units, and common areas for the property.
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
  CreateLocationForm,
  CreateSpaceForm,
  EditCommonAreaForm,
  EditLocationForm,
  EditUnitForm,
  ToggleStructureButton,
} from "./locations-forms";

interface PropertyLocationsPageProps {
  params: Promise<{ id: string }>;
}

async function LocationsContent({ params }: PropertyLocationsPageProps) {
  await connection();
  const { id: segment } = await params;
  const locale = await getServerLocale();
  const t = getDictionary(locale);
  const supabase = await createClient();

  const propertyRes = await resolveProperty(supabase, segment);
  if (propertyRes.error || !propertyRes.data) {
    return (
      <Card className="space-y-2 p-6">
        <p className="text-sm font-medium text-foreground">{t.locations.loadError}</p>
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

  const [locationsRes, unitsRes, areasRes] = await Promise.all([
    supabase
      .from("location")
      .select("id, code, name, parent_id, is_active")
      .eq("property_id", id)
      .order("sort_order", { ascending: true }),
    supabase
      .from("private_unit")
      .select("id, code, name, location_id, is_active")
      .eq("property_id", id)
      .order("code", { ascending: true }),
    supabase
      .from("common_area")
      .select("id, code, name, location_id, is_active")
      .eq("property_id", id)
      .order("code", { ascending: true }),
  ]);

  if (locationsRes.error || unitsRes.error || areasRes.error) {
    const err = locationsRes.error ?? unitsRes.error ?? areasRes.error;
    return (
      <Card className="space-y-2 p-6">
        <p className="text-sm font-medium text-foreground">{t.locations.loadError}</p>
        <p className="rounded-lg bg-surface-subtle px-3 py-2 font-mono text-xs text-foreground">
          {err?.message}
        </p>
      </Card>
    );
  }

  const locations = locationsRes.data ?? [];
  const units = unitsRes.data ?? [];
  const areas = areasRes.data ?? [];

  return (
    <>
      <PageHeader
        title={property ? `${t.locations.title} · ${property.name}` : t.locations.title}
        description={t.locations.subtitle}
        action={property ? <Badge variant="neutral">{property.code}</Badge> : undefined}
      />

      <section className="grid gap-4 lg:grid-cols-3">
        <Card className="space-y-3 p-5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <h2 className="text-base font-semibold text-foreground">{t.locations.locationsTitle}</h2>
              <Badge variant="neutral">{locations.length}</Badge>
            </div>
            <ModalTrigger
              triggerLabel="+"
              title={t.forms.location.submit}
              variant="secondary"
            >
              <CreateLocationForm
                propertyId={id}
                locations={locations}
                copy={t.forms.location}
                savingLabel={t.common.saving}
              />
            </ModalTrigger>
          </div>
          {locations.length === 0 ? (
            <p className="text-sm text-muted-foreground">{t.locations.locationsEmpty}</p>
          ) : (
            <ul className="max-h-72 space-y-2 overflow-y-auto pr-1">
              {locations.map((loc) => (
                <li
                  key={loc.id}
                  className="flex items-center justify-between gap-2 rounded-lg border border-border px-3 py-2 text-sm"
                >
                  <div className="min-w-0">
                    <span className={loc.is_active ? "text-foreground" : "text-muted-foreground line-through"}>
                      {loc.name}
                    </span>
                    <code className="ml-2 text-xs text-muted-foreground">{loc.code}</code>
                  </div>
                  <div className="flex shrink-0 items-center gap-1.5">
                    <ModalTrigger
                      triggerLabel="✎"
                      title={loc.name}
                      variant="secondary"
                    >
                      <EditLocationForm
                        propertyId={id}
                        location={loc}
                        locations={locations}
                        copy={t.forms.location}
                        savingLabel={t.common.saving}
                      />
                    </ModalTrigger>
                    <ToggleStructureButton
                      propertyId={id}
                      table="location"
                      recordId={loc.id}
                      isActive={loc.is_active}
                      activateLabel={t.common.activate}
                      deactivateLabel={t.common.deactivate}
                    />
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card className="space-y-3 p-5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <h2 className="text-base font-semibold text-foreground">{t.locations.unitsTitle}</h2>
              <Badge variant="neutral">{units.length}</Badge>
            </div>
            <ModalTrigger
              triggerLabel="+"
              title={t.forms.space.unitSubmit}
              variant="secondary"
            >
              <CreateSpaceForm
                propertyId={id}
                locations={locations}
                kind="private_unit"
                copy={t.forms.space}
                savingLabel={t.common.saving}
              />
            </ModalTrigger>
          </div>
          {units.length === 0 ? (
            <p className="text-sm text-muted-foreground">{t.locations.unitsEmpty}</p>
          ) : (
            <ul className="max-h-72 space-y-2 overflow-y-auto pr-1">
              {units.map((unit) => (
                <li
                  key={unit.id}
                  className="flex items-center justify-between gap-2 rounded-lg border border-border px-3 py-2 text-sm"
                >
                  <div className="min-w-0">
                    <span className={unit.is_active ? "text-foreground" : "text-muted-foreground line-through"}>
                      {unit.name}
                    </span>
                    <code className="ml-2 text-xs text-muted-foreground">{unit.code}</code>
                  </div>
                  <div className="flex shrink-0 items-center gap-1.5">
                    <ModalTrigger
                      triggerLabel="✎"
                      title={unit.name}
                      variant="secondary"
                    >
                      <EditUnitForm
                        propertyId={id}
                        unit={unit}
                        locations={locations}
                        copy={t.forms.space}
                        savingLabel={t.common.saving}
                      />
                    </ModalTrigger>
                    <ToggleStructureButton
                      propertyId={id}
                      table="private_unit"
                      recordId={unit.id}
                      isActive={unit.is_active}
                      activateLabel={t.common.activate}
                      deactivateLabel={t.common.deactivate}
                    />
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card className="space-y-3 p-5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <h2 className="text-base font-semibold text-foreground">{t.locations.areasTitle}</h2>
              <Badge variant="neutral">{areas.length}</Badge>
            </div>
            <ModalTrigger
              triggerLabel="+"
              title={t.forms.space.areaSubmit}
              variant="secondary"
            >
              <CreateSpaceForm
                propertyId={id}
                locations={locations}
                kind="common_area"
                copy={t.forms.space}
                savingLabel={t.common.saving}
              />
            </ModalTrigger>
          </div>
          {areas.length === 0 ? (
            <p className="text-sm text-muted-foreground">{t.locations.areasEmpty}</p>
          ) : (
            <ul className="max-h-72 space-y-2 overflow-y-auto pr-1">
              {areas.map((area) => (
                <li
                  key={area.id}
                  className="flex items-center justify-between gap-2 rounded-lg border border-border px-3 py-2 text-sm"
                >
                  <div className="min-w-0">
                    <span className={area.is_active ? "text-foreground" : "text-muted-foreground line-through"}>
                      {area.name}
                    </span>
                    <code className="ml-2 text-xs text-muted-foreground">{area.code}</code>
                  </div>
                  <div className="flex shrink-0 items-center gap-1.5">
                    <ModalTrigger
                      triggerLabel="✎"
                      title={area.name}
                      variant="secondary"
                    >
                      <EditCommonAreaForm
                        propertyId={id}
                        area={area}
                        locations={locations}
                        copy={t.forms.space}
                        savingLabel={t.common.saving}
                      />
                    </ModalTrigger>
                    <ToggleStructureButton
                      propertyId={id}
                      table="common_area"
                      recordId={area.id}
                      isActive={area.is_active}
                      activateLabel={t.common.activate}
                      deactivateLabel={t.common.deactivate}
                    />
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </section>
    </>
  );
}

/**
 * Physical structure page (SCR-03).
 *
 * @param props - Route params containing property id.
 * @returns Rendered physical structure screen.
 */
export default function PropertyLocationsPage({ params }: PropertyLocationsPageProps) {
  return (
    <main className="mx-auto max-w-5xl space-y-6 px-6 py-10">
      <Suspense fallback={<Card className="p-6 text-sm text-muted-foreground">Cargando estructura...</Card>}>
        <LocationsContent params={params} />
      </Suspense>
    </main>
  );
}
