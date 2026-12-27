'use client';

/**
 * Purpose: Client forms for editing property metadata, property_config, and config_option on SCR-02.
 * Inputs: Current property, config rows, and config_option rows.
 * Outputs: Interactive forms invoking Server Actions with inline feedback.
 */

import { useActionState, useTransition } from 'react';
import { Badge } from '@/components/ui/badge';
import { Card } from '@/components/ui/card';
import {
  createConfigOptionAction,
  toggleConfigOptionAction,
  updatePropertyAction,
  updatePropertyConfigAction,
  type SettingsActionState,
} from '@/features/properties/settings-actions';

import type { Dictionary } from '@/lib/i18n';

const INITIAL_STATE: SettingsActionState = { status: 'idle', message: '' };

interface PropertyInfoFormProps {
  property: {
    id: string;
    code: string;
    name: string;
    address: string | null;
  };
  copy: Dictionary['forms']['property'];
  savingLabel: string;
}

/**
 * Form to edit property code, name, and address.
 * @param props - Current property fields and localized copy.
 * @returns Rendered property edit form.
 */
export function PropertyInfoForm({ property, copy, savingLabel }: PropertyInfoFormProps) {
  const boundAction = updatePropertyAction.bind(null, property.id);
  const [state, formAction, isPending] = useActionState(boundAction, INITIAL_STATE);

  return (
    <Card className="p-5">
      <form action={formAction} className="space-y-4">
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="space-y-1 text-sm">
            <span className="font-medium text-foreground">{copy.code}</span>
            <input
              name="code"
              defaultValue={property.code}
              required
              className="w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm text-foreground"
            />
          </label>
          <label className="space-y-1 text-sm">
            <span className="font-medium text-foreground">{copy.name}</span>
            <input
              name="name"
              defaultValue={property.name}
              required
              className="w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm text-foreground"
            />
          </label>
        </div>
        <label className="block space-y-1 text-sm">
          <span className="font-medium text-foreground">{copy.address}</span>
          <input
            name="address"
            defaultValue={property.address ?? ''}
            className="w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm text-foreground"
          />
        </label>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-xs text-muted-foreground">
            {state.status !== 'idle' ? state.message : ''}
          </p>
          <button
            type="submit"
            disabled={isPending}
            className="rounded-lg bg-foreground px-4 py-2 text-sm font-medium text-background disabled:opacity-60"
          >
            {isPending ? savingLabel : copy.submit}
          </button>
        </div>
      </form>
    </Card>
  );
}

interface PropertyConfigFormProps {
  propertyId: string;
  config: {
    cfg_key: string;
    cfg_val: string;
    cfg_type: string;
    description: string | null;
  };
  saveLabel: string;
}

/**
 * Form to update a single property_config entry and log config_changed.
 * @param props - Property id, current config row, and save label.
 * @returns Rendered config edit card.
 */
export function PropertyConfigForm({ propertyId, config, saveLabel }: PropertyConfigFormProps) {
  const boundAction = updatePropertyConfigAction.bind(null, propertyId);
  const [state, formAction, isPending] = useActionState(boundAction, INITIAL_STATE);

  return (
    <Card className="p-4">
      <form action={formAction} className="space-y-2.5">
        <input type="hidden" name="cfg_key" value={config.cfg_key} />
        <input type="hidden" name="cfg_type" value={config.cfg_type} />
        <input type="hidden" name="previous_val" value={config.cfg_val} />
        <input type="hidden" name="description" value={config.description ?? ''} />

        <div className="flex items-center justify-between gap-2">
          <code className="text-sm font-semibold text-foreground">{config.cfg_key}</code>
          <Badge variant="neutral">{config.cfg_type}</Badge>
        </div>
        {config.description ? (
          <p className="text-xs text-muted-foreground">{config.description}</p>
        ) : null}

        <div className="flex items-center gap-2">
          {config.cfg_type === 'bool' ? (
            <select
              name="cfg_val"
              defaultValue={config.cfg_val}
              className="flex-1 rounded-lg border border-border bg-surface px-3 py-1.5 text-sm text-foreground"
            >
              <option value="true">true</option>
              <option value="false">false</option>
            </select>
          ) : (
            <input
              name="cfg_val"
              type={config.cfg_type === 'int' ? 'number' : 'text'}
              min={config.cfg_type === 'int' ? 1 : undefined}
              defaultValue={config.cfg_val}
              required
              className="flex-1 rounded-lg border border-border bg-surface px-3 py-1.5 text-sm text-foreground"
            />
          )}
          <button
            type="submit"
            disabled={isPending}
            className="rounded-lg border border-border bg-surface-subtle px-3 py-1.5 text-sm font-medium text-foreground disabled:opacity-60"
          >
            {isPending ? '...' : saveLabel}
          </button>
        </div>

        {state.status !== 'idle' ? (
          <p className="text-xs text-muted-foreground">{state.message}</p>
        ) : null}
      </form>
    </Card>
  );
}

interface CreateConfigOptionFormProps {
  propertyId: string;
  copy: Dictionary['forms']['configOption'];
}

/**
 * Form to add a new option to config_option.
 * @param props - Property id and localized copy.
 * @returns Rendered creation form.
 */
export function CreateConfigOptionForm({ propertyId, copy }: CreateConfigOptionFormProps) {
  const boundAction = createConfigOptionAction.bind(null, propertyId);
  const [state, formAction, isPending] = useActionState(boundAction, INITIAL_STATE);

  return (
    <Card className="p-4">
      <form action={formAction} className="grid gap-3 sm:grid-cols-4 sm:items-end">
        <label className="space-y-1 text-sm">
          <span className="font-medium text-foreground">{copy.category}</span>
          <input
            name="category"
            placeholder="request_type"
            required
            className="w-full rounded-lg border border-border bg-surface px-3 py-1.5 text-sm text-foreground"
          />
        </label>
        <label className="space-y-1 text-sm">
          <span className="font-medium text-foreground">Código</span>
          <input
            name="code"
            placeholder="maintenance"
            required
            className="w-full rounded-lg border border-border bg-surface px-3 py-1.5 text-sm text-foreground"
          />
        </label>
        <label className="space-y-1 text-sm">
          <span className="font-medium text-foreground">Nombre</span>
          <input
            name="name"
            placeholder="Mantenimiento"
            required
            className="w-full rounded-lg border border-border bg-surface px-3 py-1.5 text-sm text-foreground"
          />
        </label>
        <button
          type="submit"
          disabled={isPending}
          className="rounded-lg bg-foreground px-4 py-1.5 text-sm font-medium text-background disabled:opacity-60"
        >
          {isPending ? copy.adding : copy.submit}
        </button>
        {state.status !== 'idle' ? (
          <p className="text-xs text-muted-foreground sm:col-span-4">{state.message}</p>
        ) : null}
      </form>
    </Card>
  );
}

interface ToggleOptionButtonProps {
  propertyId: string;
  optionId: string;
  isActive: boolean;
  activateLabel: string;
  deactivateLabel: string;
}

/**
 * Button to soft-toggle is_active on a config_option row.
 * @param props - Property id, option id, active state, and labels.
 * @returns Rendered toggle button.
 */
export function ToggleOptionButton({
  propertyId,
  optionId,
  isActive,
  activateLabel,
  deactivateLabel,
}: ToggleOptionButtonProps) {
  const [isPending, startTransition] = useTransition();

  return (
    <button
      type="button"
      disabled={isPending}
      onClick={() => {
        startTransition(async () => {
          await toggleConfigOptionAction(propertyId, optionId, !isActive);
        });
      }}
      className="rounded-md border border-border px-2.5 py-1 text-xs font-medium text-foreground disabled:opacity-60"
    >
      {isPending ? '...' : isActive ? deactivateLabel : activateLabel}
    </button>
  );
}
