'use client';

/**
 * Purpose: Modal form component for creating a new request or incident (SCR-02).
 * Inputs: Property segment, available units/common areas, and localized labels.
 * Outputs: Trigger button and accessible modal form submitting to createRequestAction.
 */

import { useActionState, useState } from 'react';
import { ModalTrigger } from '@/components/ui/modal';
import {
  createRequestAction,
  type CreateRequestActionState,
} from '@/features/requests/server-actions';
import { REQUEST_PRIORITIES, REQUEST_TYPES } from '@/lib/constants/requests';

interface OptionItem {
  id: string;
  name: string;
}

interface CategoryOption {
  code: string;
  name: string;
}

interface CreateRequestModalProps {
  propertySegment: string;
  units: OptionItem[];
  areas: OptionItem[];
  categories: CategoryOption[];
  subcategories: CategoryOption[];
  locale: 'es' | 'en';
}

const CATEGORY_LABELS: Record<'es' | 'en', Record<string, string>> = {
  es: {
    maintenance: 'Mantenimiento',
    utilities: 'Servicios básicos',
    coexistence: 'Convivencia',
    cleaning: 'Limpieza',
    security: 'Seguridad',
    general: 'General',
    other: 'Otros',
  },
  en: {
    maintenance: 'Maintenance',
    utilities: 'Utilities',
    coexistence: 'Coexistence',
    cleaning: 'Cleaning',
    security: 'Security',
    general: 'General',
    other: 'Other',
  },
};

const DEFAULT_CATEGORIES: Record<'es' | 'en', CategoryOption[]> = {
  es: [
    { code: 'maintenance', name: 'Mantenimiento' },
    { code: 'utilities', name: 'Servicios básicos' },
    { code: 'coexistence', name: 'Convivencia' },
    { code: 'cleaning', name: 'Limpieza' },
    { code: 'security', name: 'Seguridad' },
    { code: 'general', name: 'General' },
    { code: 'other', name: 'Otros' },
  ],
  en: [
    { code: 'maintenance', name: 'Maintenance' },
    { code: 'utilities', name: 'Utilities' },
    { code: 'coexistence', name: 'Coexistence' },
    { code: 'cleaning', name: 'Cleaning' },
    { code: 'security', name: 'Security' },
    { code: 'general', name: 'General' },
    { code: 'other', name: 'Other' },
  ],
};

const INITIAL_STATE: CreateRequestActionState = { ok: false, error: null };

const TYPE_LABELS: Record<'es' | 'en', Record<string, string>> = {
  es: { request: 'Solicitud', incident: 'Incidente' },
  en: { request: 'Request', incident: 'Incident' },
};

const PRIORITY_LABELS: Record<'es' | 'en', Record<string, string>> = {
  es: { low: 'Baja', medium: 'Media', high: 'Alta', urgent: 'Urgente' },
  en: { low: 'Low', medium: 'Medium', high: 'High', urgent: 'Urgent' },
};

export function CreateRequestModal({
  propertySegment,
  units,
  areas,
  categories,
  subcategories,
  locale,
}: CreateRequestModalProps) {
  const [state, formAction, isPending] = useActionState(createRequestAction, INITIAL_STATE);
  const [locationType, setLocationType] = useState<'property' | 'unit' | 'area'>('property');
  const isEs = locale === 'es';
  const categoryOptions = categories.length > 0 ? categories : DEFAULT_CATEGORIES[locale];
  const [selectedCategory, setSelectedCategory] = useState<string>(
    categoryOptions[0]?.code ?? 'general',
  );
  const filteredSubcategories = subcategories.filter((sub) =>
    sub.code.startsWith(`${selectedCategory}.`),
  );

  return (
    <ModalTrigger
      triggerLabel={isEs ? 'Nueva solicitud / incidente' : 'New request / incident'}
      title={isEs ? 'Registrar solicitud o incidente' : 'Create request or incident'}
    >
      <form action={formAction} className="space-y-4">
        <input type="hidden" name="propertySegment" value={propertySegment} />

        <div className="grid grid-cols-2 gap-3">
          <label className="space-y-1 text-xs font-medium text-foreground">
            <span>{isEs ? 'Tipo' : 'Type'}</span>
            <select
              name="reqType"
              defaultValue="request"
              className="w-full rounded-lg border border-border bg-surface-card px-3 py-2 text-sm"
            >
              {REQUEST_TYPES.map((t) => (
                <option key={t} value={t}>
                  {TYPE_LABELS[locale][t] ?? t}
                </option>
              ))}
            </select>
          </label>

          <label className="space-y-1 text-xs font-medium text-foreground">
            <span>{isEs ? 'Prioridad' : 'Priority'}</span>
            <select
              name="priority"
              defaultValue="medium"
              className="w-full rounded-lg border border-border bg-surface-card px-3 py-2 text-sm"
            >
              {REQUEST_PRIORITIES.map((p) => (
                <option key={p} value={p}>
                  {PRIORITY_LABELS[locale][p] ?? p}
                </option>
              ))}
            </select>
          </label>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <label className="block space-y-1 text-xs font-medium text-foreground">
            <span>{isEs ? 'Categoría' : 'Category'}</span>
            <select
              name="category"
              required
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              className="w-full rounded-lg border border-border bg-surface-card px-3 py-2 text-sm"
            >
              {categoryOptions.map((cat) => (
                <option key={cat.code} value={cat.code}>
                  {CATEGORY_LABELS[locale][cat.code] ?? cat.name}
                </option>
              ))}
            </select>
          </label>

          <label className="block space-y-1 text-xs font-medium text-foreground">
            <span>{isEs ? 'Subcategoría (opcional)' : 'Subcategory (optional)'}</span>
            <select
              name="subcategory"
              defaultValue=""
              className="w-full rounded-lg border border-border bg-surface-card px-3 py-2 text-sm"
            >
              <option value="">{isEs ? 'Sin especificar' : 'Not specified'}</option>
              {filteredSubcategories.map((sub) => (
                <option key={sub.code} value={sub.code}>
                  {sub.name}
                </option>
              ))}
            </select>
          </label>
        </div>

        <label className="block space-y-1 text-xs font-medium text-foreground">
          <span>{isEs ? 'Fecha estimada de resolución (opcional)' : 'Estimated resolution date (optional)'}</span>
          <input
            type="datetime-local"
            name="dueAt"
            className="w-full rounded-lg border border-border bg-surface-card px-3 py-2 text-sm"
          />
        </label>

        <div className="grid grid-cols-2 gap-3">
          <label className="space-y-1 text-xs font-medium text-foreground">
            <span>{isEs ? 'Ubicación' : 'Location'}</span>
            <select
              name="locationType"
              value={locationType}
              onChange={(e) => setLocationType(e.target.value as 'property' | 'unit' | 'area')}
              className="w-full rounded-lg border border-border bg-surface-card px-3 py-2 text-sm"
            >
              <option value="property">{isEs ? 'General (propiedad)' : 'General (property)'}</option>
              <option value="unit">{isEs ? 'Unidad privada' : 'Private unit'}</option>
              <option value="area">{isEs ? 'Área común' : 'Common area'}</option>
            </select>
          </label>

          {locationType === 'unit' ? (
            <label className="space-y-1 text-xs font-medium text-foreground">
              <span>{isEs ? 'Unidad' : 'Unit'}</span>
              <select
                name="unitId"
                required
                className="w-full rounded-lg border border-border bg-surface-card px-3 py-2 text-sm"
              >
                {units.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.name}
                  </option>
                ))}
              </select>
            </label>
          ) : null}

          {locationType === 'area' ? (
            <label className="space-y-1 text-xs font-medium text-foreground">
              <span>{isEs ? 'Área común' : 'Common area'}</span>
              <select
                name="areaId"
                required
                className="w-full rounded-lg border border-border bg-surface-card px-3 py-2 text-sm"
              >
                {areas.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.name}
                  </option>
                ))}
              </select>
            </label>
          ) : null}
        </div>

        <label className="block space-y-1 text-xs font-medium text-foreground">
          <span>{isEs ? 'Título' : 'Title'}</span>
          <input
            type="text"
            name="title"
            required
            className="w-full rounded-lg border border-border bg-surface-card px-3 py-2 text-sm"
          />
        </label>

        <label className="block space-y-1 text-xs font-medium text-foreground">
          <span>{isEs ? 'Descripción' : 'Description'}</span>
          <textarea
            name="description"
            required
            rows={3}
            className="w-full rounded-lg border border-border bg-surface-card px-3 py-2 text-sm"
          />
        </label>

        <label className="block space-y-1 text-xs font-medium text-foreground">
          <span>{isEs ? 'Fotografía (opcional)' : 'Photo (optional)'}</span>
          <input
            type="file"
            name="attachments"
            accept="image/*"
            multiple
            className="w-full rounded-lg border border-border bg-surface-card px-3 py-2 text-xs text-muted-foreground file:mr-3 file:rounded-md file:border-0 file:bg-surface-subtle file:px-2.5 file:py-1 file:text-xs file:font-medium file:text-foreground"
          />
        </label>

        <div className="space-y-2 text-xs text-foreground">
          <label
            className={`flex items-center gap-2 ${
              locationType !== 'unit' ? 'cursor-not-allowed opacity-50' : ''
            }`}
          >
            <input
              type="checkbox"
              name="affectsUnit"
              disabled={locationType !== 'unit'}
            />
            <span>{isEs ? 'Implica cambios en la unidad' : 'Affects unit'}</span>
          </label>
          <label className="flex items-start gap-2">
            <input type="checkbox" name="isGeneral" defaultChecked={locationType === 'property'} className="mt-0.5" />
            <span>
              <span className="font-medium">
                {isEs ? 'Reporte general (resumen)' : 'General report (summary)'}
              </span>
              <span className="block text-[11px] text-muted-foreground">
                {isEs
                  ? 'Visible para otros con datos limitados (solo fecha y estado) para evitar duplicados.'
                  : 'Visible to others with limited info (date and status only) to avoid duplicates.'}
              </span>
            </span>
          </label>
        </div>

        {state.error ? (
          <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
            {state.error}
          </p>
        ) : null}
        {state.ok ? (
          <p className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-700">
            {isEs ? 'Solicitud registrada correctamente.' : 'Request created successfully.'}
          </p>
        ) : null}

        <div className="flex justify-end pt-2">
          <button
            type="submit"
            disabled={isPending}
            className="inline-flex h-9 items-center justify-center rounded-lg bg-primary px-4 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary-hover disabled:opacity-60"
          >
            {isPending ? (isEs ? 'Guardando...' : 'Saving...') : isEs ? 'Crear' : 'Create'}
          </button>
        </div>
      </form>
    </ModalTrigger>
  );
}
