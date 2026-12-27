'use client';

/**
 * Purpose: Client forms for creating and toggling locations, private units, and common areas on SCR-03.
 * Inputs: Property id and existing location list for optional parent/location selectors.
 * Outputs: Interactive forms invoking Server Actions with inline feedback.
 */

import { useActionState, useTransition } from 'react';
import {
  createCommonAreaAction,
  createLocationAction,
  createPrivateUnitAction,
  toggleStructureRecordAction,
  type StructureActionState,
} from '@/features/units/structure-actions';

const INITIAL_STATE: StructureActionState = { status: 'idle', message: '' };

interface LocationOption {
  id: string;
  name: string;
  code: string;
}

interface CreateLocationFormProps {
  propertyId: string;
  locations: LocationOption[];
}

/**
 * Form to create a hierarchical location.
 * @param props - Property id and available parent locations.
 * @returns Rendered location form.
 */
export function CreateLocationForm({ propertyId, locations }: CreateLocationFormProps) {
  const boundAction = createLocationAction.bind(null, propertyId);
  const [state, formAction, isPending] = useActionState(boundAction, INITIAL_STATE);

  return (
    <form action={formAction} className="space-y-2 border-t border-border pt-3">
      <div className="grid grid-cols-2 gap-2">
        <input
          name="code"
          placeholder="Código (T1)"
          required
          className="rounded-lg border border-border bg-surface px-2.5 py-1.5 text-xs text-foreground"
        />
        <input
          name="name"
          placeholder="Nombre (Torre 1)"
          required
          className="rounded-lg border border-border bg-surface px-2.5 py-1.5 text-xs text-foreground"
        />
      </div>
      <select
        name="parent_id"
        defaultValue=""
        className="w-full rounded-lg border border-border bg-surface px-2.5 py-1.5 text-xs text-foreground"
      >
        <option value="">Sin ubicación padre</option>
        {locations.map((loc) => (
          <option key={loc.id} value={loc.id}>
            {loc.name} ({loc.code})
          </option>
        ))}
      </select>
      <button
        type="submit"
        disabled={isPending}
        className="w-full rounded-lg bg-foreground px-3 py-1.5 text-xs font-medium text-background disabled:opacity-60"
      >
        {isPending ? 'Guardando...' : 'Agregar ubicación'}
      </button>
      {state.status !== 'idle' ? (
        <p className="text-xs text-muted-foreground">{state.message}</p>
      ) : null}
    </form>
  );
}

interface CreateSpaceFormProps {
  propertyId: string;
  locations: LocationOption[];
  kind: 'private_unit' | 'common_area';
}

/**
 * Form to create a private unit or common area.
 * @param props - Property id, available locations, and target entity kind.
 * @returns Rendered space creation form.
 */
export function CreateSpaceForm({ propertyId, locations, kind }: CreateSpaceFormProps) {
  const action =
    kind === 'private_unit'
      ? createPrivateUnitAction.bind(null, propertyId)
      : createCommonAreaAction.bind(null, propertyId);
  const [state, formAction, isPending] = useActionState(action, INITIAL_STATE);

  const codePlaceholder = kind === 'private_unit' ? 'Código (502)' : 'Código (BBQ)';
  const namePlaceholder = kind === 'private_unit' ? 'Nombre (Apt 502)' : 'Nombre (Quincho)';
  const submitLabel = kind === 'private_unit' ? 'Agregar unidad' : 'Agregar área común';

  return (
    <form action={formAction} className="space-y-2 border-t border-border pt-3">
      <div className="grid grid-cols-2 gap-2">
        <input
          name="code"
          placeholder={codePlaceholder}
          required
          className="rounded-lg border border-border bg-surface px-2.5 py-1.5 text-xs text-foreground"
        />
        <input
          name="name"
          placeholder={namePlaceholder}
          required
          className="rounded-lg border border-border bg-surface px-2.5 py-1.5 text-xs text-foreground"
        />
      </div>
      <select
        name="location_id"
        defaultValue=""
        className="w-full rounded-lg border border-border bg-surface px-2.5 py-1.5 text-xs text-foreground"
      >
        <option value="">Sin ubicación</option>
        {locations.map((loc) => (
          <option key={loc.id} value={loc.id}>
            {loc.name} ({loc.code})
          </option>
        ))}
      </select>
      <button
        type="submit"
        disabled={isPending}
        className="w-full rounded-lg bg-foreground px-3 py-1.5 text-xs font-medium text-background disabled:opacity-60"
      >
        {isPending ? 'Guardando...' : submitLabel}
      </button>
      {state.status !== 'idle' ? (
        <p className="text-xs text-muted-foreground">{state.message}</p>
      ) : null}
    </form>
  );
}

interface ToggleStructureButtonProps {
  propertyId: string;
  table: 'location' | 'private_unit' | 'common_area';
  recordId: string;
  isActive: boolean;
}

/**
 * Button to soft-toggle is_active on a structure record (BR-12).
 * @param props - Property id, table name, record id, and current active state.
 * @returns Rendered toggle button.
 */
export function ToggleStructureButton({
  propertyId,
  table,
  recordId,
  isActive,
}: ToggleStructureButtonProps) {
  const [isPending, startTransition] = useTransition();

  return (
    <button
      type="button"
      disabled={isPending}
      onClick={() => {
        startTransition(async () => {
          await toggleStructureRecordAction(propertyId, table, recordId, !isActive);
        });
      }}
      className="rounded-md border border-border px-2 py-0.5 text-[11px] font-medium text-foreground disabled:opacity-60"
    >
      {isPending ? '...' : isActive ? 'Desactivar' : 'Activar'}
    </button>
  );
}
