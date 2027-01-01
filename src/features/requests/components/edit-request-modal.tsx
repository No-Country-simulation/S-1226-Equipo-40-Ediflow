'use client';

/**
 * Purpose: Modal component to edit an open request or cancel it with a reason.
 * Inputs: Property segment, request record, categories/subcategories, and active locale.
 * Outputs: Compact edit trigger button and modal form submitting to updateRequestAction.
 */

import { useActionState, useState } from 'react';
import { ModalTrigger } from '@/components/ui/modal';
import {
  updateRequestAction,
  type CreateRequestActionState,
} from '@/features/requests/server-actions';
import { REQUEST_PRIORITIES } from '@/lib/constants/requests';
import type { RequestListItem } from '@/features/requests/queries';

interface CategoryOption {
  code: string;
  name: string;
}

interface EditRequestModalProps {
  propertySegment: string;
  item: RequestListItem;
  categories: CategoryOption[];
  subcategories: CategoryOption[];
  locale: 'es' | 'en';
}

const INITIAL_STATE: CreateRequestActionState = { ok: false, error: null };

const PRIORITY_LABELS: Record<'es' | 'en', Record<string, string>> = {
  es: { low: 'Baja', medium: 'Media', high: 'Alta', urgent: 'Urgente' },
  en: { low: 'Low', medium: 'Medium', high: 'High', urgent: 'Urgent' },
};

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

function toDateTimeLocal(iso: string | null): string {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return d.toISOString().slice(0, 16);
}

export function EditRequestModal({
  propertySegment,
  item,
  categories,
  subcategories,
  locale,
}: EditRequestModalProps) {
  const [state, formAction, isPending] = useActionState(updateRequestAction, INITIAL_STATE);
  const [selectedCategory, setSelectedCategory] = useState(item.category);
  const isEs = locale === 'es';
  const filteredSubcategories = subcategories.filter((s) =>
    s.code.startsWith(`${selectedCategory}.`),
  );

  return (
    <ModalTrigger
      triggerLabel={isEs ? 'Editar' : 'Edit'}
      title={isEs ? 'Editar o cancelar solicitud' : 'Edit or cancel request'}
      variant="secondary"
    >
      <form
        action={formAction}
        className="max-h-[75vh] space-y-4 overflow-y-auto pr-1 text-left whitespace-normal"
      >
        <input type="hidden" name="propertySegment" value={propertySegment} />
        <input type="hidden" name="requestId" value={item.id} />

        <label className="block space-y-1 text-xs font-medium text-foreground">
          <span>{isEs ? 'Título' : 'Title'}</span>
          <input
            type="text"
            name="title"
            required
            defaultValue={item.title}
            className="w-full rounded-lg border border-border bg-surface-card px-3 py-2 text-sm"
          />
        </label>

        <label className="block space-y-1 text-xs font-medium text-foreground">
          <span>{isEs ? 'Descripción' : 'Description'}</span>
          <textarea
            name="description"
            required
            rows={3}
            defaultValue={item.description}
            className="w-full rounded-lg border border-border bg-surface-card px-3 py-2 text-sm"
          />
        </label>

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
              {categories.map((cat) => (
                <option key={cat.code} value={cat.code}>
                  {CATEGORY_LABELS[locale][cat.code] ?? cat.name}
                </option>
              ))}
            </select>
          </label>

          <label className="block space-y-1 text-xs font-medium text-foreground">
            <span>{isEs ? 'Subcategoría' : 'Subcategory'}</span>
            <select
              name="subcategory"
              defaultValue={item.subcategory ?? ''}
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

        <div className="grid grid-cols-2 gap-3">
          <label className="block space-y-1 text-xs font-medium text-foreground">
            <span>{isEs ? 'Prioridad' : 'Priority'}</span>
            <select
              name="priority"
              defaultValue={item.priority}
              className="w-full rounded-lg border border-border bg-surface-card px-3 py-2 text-sm"
            >
              {REQUEST_PRIORITIES.map((p) => (
                <option key={p} value={p}>
                  {PRIORITY_LABELS[locale][p] ?? p}
                </option>
              ))}
            </select>
          </label>

          <label className="block space-y-1 text-xs font-medium text-foreground">
            <span>{isEs ? 'Resolución est.' : 'Est. resolution'}</span>
            <input
              type="datetime-local"
              name="dueAt"
              defaultValue={toDateTimeLocal(item.dueAt)}
              className="w-full rounded-lg border border-border bg-surface-card px-3 py-2 text-sm"
            />
          </label>
        </div>

        <label className="block space-y-1 text-xs font-medium text-foreground">
          <span>{isEs ? 'Agregar fotografías (opcional)' : 'Add photos (optional)'}</span>
          <input
            type="file"
            name="attachments"
            accept="image/*"
            multiple
            className="w-full rounded-lg border border-border bg-surface-card px-3 py-2 text-xs text-muted-foreground file:mr-3 file:rounded-md file:border-0 file:bg-surface-subtle file:px-2.5 file:py-1 file:text-xs file:font-medium file:text-foreground"
          />
        </label>

        <label className="block space-y-1 text-xs font-medium text-foreground">
          <span>{isEs ? 'Motivo de cancelación (opcional)' : 'Cancellation reason (optional)'}</span>
          <input
            type="text"
            name="cancelReason"
            defaultValue={item.cancelReason ?? ''}
            placeholder={isEs ? 'Ej: Ya se solucionó' : 'E.g.: Already resolved'}
            className="w-full rounded-lg border border-border bg-surface-card px-3 py-2 text-sm"
          />
        </label>

        {state.error ? (
          <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
            {state.error}
          </p>
        ) : null}
        {state.ok ? (
          <p className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-700">
            {isEs ? 'Cambios guardados.' : 'Changes saved.'}
          </p>
        ) : null}

        <div className="flex items-center justify-between pt-2">
          <button
            type="submit"
            name="intent"
            value="cancel"
            disabled={isPending}
            className="inline-flex h-9 items-center justify-center rounded-lg border border-red-200 bg-red-50 px-3 text-xs font-semibold text-red-700 hover:bg-red-100 disabled:opacity-60"
          >
            {isEs ? 'Cancelar solicitud' : 'Cancel request'}
          </button>
          <button
            type="submit"
            name="intent"
            value="save"
            disabled={isPending}
            className="inline-flex h-9 items-center justify-center rounded-lg bg-primary px-4 text-sm font-semibold text-primary-foreground hover:bg-primary-hover disabled:opacity-60"
          >
            {isPending ? (isEs ? 'Guardando...' : 'Saving...') : isEs ? 'Guardar' : 'Save'}
          </button>
        </div>
      </form>
    </ModalTrigger>
  );
}
