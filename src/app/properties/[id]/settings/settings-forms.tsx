'use client';

/**
 * Purpose: Client forms for editing property metadata, property_config, and config_option on SCR-02.
 * Inputs: Current property, config rows, and config_option rows.
 * Outputs: Interactive forms invoking Server Actions with inline feedback.
 */

import { useActionState, useState, useTransition } from 'react';
import { uploadPropertyImage } from '@/app/select-property/property-image-upload';
import { createClient } from '@/lib/supabase/client';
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
    image_url?: string | null;
  };
  copy: Dictionary['forms']['property'];
  savingLabel: string;
  imageLabel: string;
  imageHint: string;
}

/**
 * Form to edit property code, name, address, and optional building image.
 * @param props - Current property fields and localized copy.
 * @returns Rendered property edit form.
 */
export function PropertyInfoForm({
  property,
  copy,
  savingLabel,
  imageLabel,
  imageHint,
}: PropertyInfoFormProps) {
  const boundAction = updatePropertyAction.bind(null, property.id);
  const [state, formAction, isPending] = useActionState(boundAction, INITIAL_STATE);
  const [imageUrl, setImageUrl] = useState(property.image_url ?? '');
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);

  const handleFileChange = async (file: File | null) => {
    if (!file) {
      return;
    }
    setUploadError(null);
    setUploading(true);
    try {
      const supabase = createClient();
      const publicUrl = await uploadPropertyImage(supabase, property.code, file);
      setImageUrl(publicUrl);
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : 'Upload failed');
    } finally {
      setUploading(false);
    }
  };

  return (
    <form action={formAction} className="space-y-4">
      <input type="hidden" name="image_url" value={imageUrl} />
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="space-y-1 text-sm">
          <span className="font-medium text-foreground">{copy.code}</span>
          <input
            name="code"
            defaultValue={property.code}
            required
            className="w-full rounded-lg border border-border bg-surface-card px-3 py-2 text-sm text-foreground outline-none focus:border-primary"
          />
        </label>
        <label className="space-y-1 text-sm">
          <span className="font-medium text-foreground">{copy.name}</span>
          <input
            name="name"
            defaultValue={property.name}
            required
            className="w-full rounded-lg border border-border bg-surface-card px-3 py-2 text-sm text-foreground outline-none focus:border-primary"
          />
        </label>
      </div>
      <label className="block space-y-1 text-sm">
        <span className="font-medium text-foreground">{copy.address}</span>
        <input
          name="address"
          defaultValue={property.address ?? ''}
          className="w-full rounded-lg border border-border bg-surface-card px-3 py-2 text-sm text-foreground outline-none focus:border-primary"
        />
      </label>
      <div className="space-y-1 text-sm">
        <label htmlFor={`settings-image-${property.id}`} className="block font-medium text-foreground">
          {imageLabel}
        </label>
        <input
          id={`settings-image-${property.id}`}
          type="file"
          accept="image/*"
          onChange={(event) => handleFileChange(event.target.files?.[0] ?? null)}
          className="block w-full rounded-lg border border-border bg-surface-card px-3 py-2 text-xs text-foreground file:mr-3 file:rounded-md file:border-0 file:bg-primary-soft file:px-2.5 file:py-1 file:text-xs file:font-medium file:text-primary-soft-foreground"
        />
        <p className="text-xs text-muted-foreground">{uploadError ?? imageHint}</p>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
        <p className="text-xs text-muted-foreground">
          {state.status !== 'idle' ? state.message : ''}
        </p>
        <button
          type="submit"
          disabled={isPending || uploading}
          className="rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary-hover disabled:opacity-60"
        >
          {isPending || uploading ? savingLabel : copy.submit}
        </button>
      </div>
    </form>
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
  displayLabel: string;
  displayDescription?: string;
  saveLabel: string;
  yesLabel: string;
  noLabel: string;
}

/**
 * Form to update a single property_config entry and log config_changed without exposing internal keys.
 * @param props - Property id, current config row, localized label/description, and button labels.
 * @returns Rendered config edit card.
 */
export function PropertyConfigForm({
  propertyId,
  config,
  displayLabel,
  displayDescription,
  saveLabel,
  yesLabel,
  noLabel,
}: PropertyConfigFormProps) {
  const boundAction = updatePropertyConfigAction.bind(null, propertyId);
  const [state, formAction, isPending] = useActionState(boundAction, INITIAL_STATE);

  return (
    <form
      action={formAction}
      className="flex flex-col gap-3 py-4 first:pt-0 last:pb-0 sm:flex-row sm:items-center sm:justify-between"
    >
      <input type="hidden" name="cfg_key" value={config.cfg_key} />
      <input type="hidden" name="cfg_type" value={config.cfg_type} />
      <input type="hidden" name="previous_val" value={config.cfg_val} />
      <input type="hidden" name="description" value={config.description ?? ''} />

      <div className="min-w-0 space-y-0.5">
        <p className="text-sm font-semibold text-foreground">{displayLabel}</p>
        {displayDescription ? (
          <p className="text-xs text-muted-foreground">{displayDescription}</p>
        ) : null}
        {state.status !== 'idle' ? (
          <p className="text-xs text-muted-foreground">{state.message}</p>
        ) : null}
      </div>

      <div className="flex shrink-0 items-center gap-2">
        {config.cfg_type === 'bool' ? (
          <select
            name="cfg_val"
            defaultValue={config.cfg_val}
            className="h-9 w-28 rounded-lg border border-border bg-surface-card px-3 text-sm text-foreground outline-none focus:border-primary"
          >
            <option value="true">{yesLabel}</option>
            <option value="false">{noLabel}</option>
          </select>
        ) : (
          <input
            name="cfg_val"
            type={config.cfg_type === 'int' ? 'number' : 'text'}
            min={config.cfg_type === 'int' ? 1 : undefined}
            defaultValue={config.cfg_val}
            required
            className="h-9 w-28 rounded-lg border border-border bg-surface-card px-3 text-sm text-foreground outline-none focus:border-primary"
          />
        )}
        <button
          type="submit"
          disabled={isPending}
          className="inline-flex h-9 items-center justify-center rounded-lg bg-primary px-3.5 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary-hover disabled:opacity-60"
        >
          {isPending ? '...' : saveLabel}
        </button>
      </div>
    </form>
  );
}

interface CreateConfigOptionFormProps {
  propertyId: string;
  copy: Dictionary['forms']['configOption'];
  categoryLabels: Record<string, string>;
}

/**
 * Form to add a new option to config_option with a category dropdown and auto-generated code.
 * @param props - Property id, localized copy, and category labels.
 * @returns Rendered creation form.
 */
export function CreateConfigOptionForm({
  propertyId,
  copy,
  categoryLabels,
}: CreateConfigOptionFormProps) {
  const boundAction = createConfigOptionAction.bind(null, propertyId);
  const [state, formAction, isPending] = useActionState(boundAction, INITIAL_STATE);
  const categories = Object.entries(categoryLabels);

  return (
    <form action={formAction} className="space-y-3">
      <label className="block space-y-1 text-sm">
        <span className="font-medium text-foreground">{copy.category}</span>
        <select
          name="category"
          required
          defaultValue={categories[0]?.[0] ?? 'doc_type'}
          className="w-full rounded-lg border border-border bg-surface-card px-3 py-2 text-sm text-foreground outline-none focus:border-primary"
        >
          {categories.map(([key, label]) => (
            <option key={key} value={key}>
              {label}
            </option>
          ))}
        </select>
      </label>
      <label className="block space-y-1 text-sm">
        <span className="font-medium text-foreground">{copy.name}</span>
        <input
          name="name"
          placeholder="Pasaporte"
          required
          className="w-full rounded-lg border border-border bg-surface-card px-3 py-2 text-sm text-foreground outline-none focus:border-primary"
        />
      </label>
      <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
        <p className="text-xs text-muted-foreground">
          {state.status !== 'idle' ? state.message : ''}
        </p>
        <button
          type="submit"
          disabled={isPending}
          className="rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary-hover disabled:opacity-60"
        >
          {isPending ? copy.adding : copy.submit}
        </button>
      </div>
    </form>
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
