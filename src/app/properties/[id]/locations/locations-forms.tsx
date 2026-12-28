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

import type { Dictionary } from '@/lib/i18n';

const INITIAL_STATE: StructureActionState = { status: 'idle', message: '' };

interface LocationOption {
  id: string;
  name: string;
  code: string;
}

interface CreateLocationFormProps {
  propertyId: string;
  locations: LocationOption[];
  copy: Dictionary['forms']['location'];
  savingLabel: string;
}

/**
 * Form to create a hierarchical location.
 * @param props - Property id, available parent locations, and localized copy.
 * @returns Rendered location form.
 */
export function CreateLocationForm({
  propertyId,
  locations,
  copy,
  savingLabel,
}: CreateLocationFormProps) {
  const boundAction = createLocationAction.bind(null, propertyId);
  const [state, formAction, isPending] = useActionState(boundAction, INITIAL_STATE);

  return (
    <form action={formAction} noValidate className="space-y-3">
      <input
        name="name"
        placeholder={copy.namePlaceholder}
        className="w-full rounded-lg border border-border bg-surface-card px-3 py-2 text-sm text-foreground outline-none focus:border-primary"
      />
      <select
        name="parent_id"
        defaultValue=""
        className="w-full rounded-lg border border-border bg-surface-card px-3 py-2 text-sm text-foreground outline-none focus:border-primary"
      >
        <option value="">{copy.noParent}</option>
        {locations.map((loc) => (
          <option key={loc.id} value={loc.id}>
            {loc.name} ({loc.code})
          </option>
        ))}
      </select>
      <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
        <p className="text-xs text-muted-foreground">
          {state.status !== 'idle' ? state.message : ''}
        </p>
        <button
          type="submit"
          disabled={isPending}
          className="rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary-hover disabled:opacity-60"
        >
          {isPending ? savingLabel : copy.submit}
        </button>
      </div>
    </form>
  );
}

interface CreateSpaceFormProps {
  propertyId: string;
  locations: LocationOption[];
  kind: 'private_unit' | 'common_area';
  copy: Dictionary['forms']['space'];
  savingLabel: string;
}

/**
 * Form to create a private unit or common area.
 * @param props - Property id, available locations, target entity kind, and localized copy.
 * @returns Rendered space creation form.
 */
export function CreateSpaceForm({
  propertyId,
  locations,
  kind,
  copy,
  savingLabel,
}: CreateSpaceFormProps) {
  const action =
    kind === 'private_unit'
      ? createPrivateUnitAction.bind(null, propertyId)
      : createCommonAreaAction.bind(null, propertyId);
  const [state, formAction, isPending] = useActionState(action, INITIAL_STATE);

  const namePlaceholder =
    kind === 'private_unit' ? copy.unitNamePlaceholder : copy.areaNamePlaceholder;
  const submitLabel = kind === 'private_unit' ? copy.unitSubmit : copy.areaSubmit;

  return (
    <form action={formAction} noValidate className="space-y-3">
      <input
        name="name"
        placeholder={namePlaceholder}
        className="w-full rounded-lg border border-border bg-surface-card px-3 py-2 text-sm text-foreground outline-none focus:border-primary"
      />
      <select
        name="location_id"
        defaultValue=""
        className="w-full rounded-lg border border-border bg-surface-card px-3 py-2 text-sm text-foreground outline-none focus:border-primary"
      >
        <option value="">{copy.noLocation}</option>
        {locations.map((loc) => (
          <option key={loc.id} value={loc.id}>
            {loc.name} ({loc.code})
          </option>
        ))}
      </select>
      <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
        <p className="text-xs text-muted-foreground">
          {state.status !== 'idle' ? state.message : ''}
        </p>
        <button
          type="submit"
          disabled={isPending}
          className="rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary-hover disabled:opacity-60"
        >
          {isPending ? savingLabel : submitLabel}
        </button>
      </div>
    </form>
  );
}

interface ToggleStructureButtonProps {
  propertyId: string;
  table: 'location' | 'private_unit' | 'common_area';
  recordId: string;
  isActive: boolean;
  activateLabel: string;
  deactivateLabel: string;
}

/**
 * Button to soft-toggle is_active on a structure record (BR-12).
 * @param props - Property id, table name, record id, active state, and labels.
 * @returns Rendered toggle button.
 */
export function ToggleStructureButton({
  propertyId,
  table,
  recordId,
  isActive,
  activateLabel,
  deactivateLabel,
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
      {isPending ? '...' : isActive ? deactivateLabel : activateLabel}
    </button>
  );
}
