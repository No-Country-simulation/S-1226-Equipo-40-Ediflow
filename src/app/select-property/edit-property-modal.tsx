'use client';

/**
 * Purpose: Modal form to edit an existing property (code, name, address, optional image) from /select-property.
 * Inputs: Property data and localized labels for trigger, form fields, and feedback messages.
 * Outputs: ModalTrigger containing an edit form that updates public.property and refreshes the page.
 */

import { useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { ModalTrigger } from '@/components/ui/modal';
import { uploadPropertyImage } from '@/app/select-property/property-image-upload';
import { createClient } from '@/lib/supabase/client';

interface EditPropertyModalProps {
  property: {
    id: string;
    code: string;
    name: string;
    address: string | null;
    image_url: string | null;
  };
  triggerLabel: string;
  title: string;
  codeLabel: string;
  nameLabel: string;
  addressLabel: string;
  imageLabel: string;
  imageHint: string;
  submitLabel: string;
  savingLabel: string;
  successLabel: string;
}

/**
 * Renders a button that opens a modal to edit a property.
 *
 * @param props - Current property fields and localized UI labels.
 * @returns ModalTrigger with the edit-property form.
 */
export function EditPropertyModal({
  property,
  triggerLabel,
  title,
  codeLabel,
  nameLabel,
  addressLabel,
  imageLabel,
  imageHint,
  submitLabel,
  savingLabel,
  successLabel,
}: EditPropertyModalProps) {
  const router = useRouter();
  const [code, setCode] = useState(property.code);
  const [name, setName] = useState(property.name);
  const [address, setAddress] = useState(property.address ?? '');
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);
    setSuccess(null);

    const trimmedCode = code.trim();
    const trimmedName = name.trim();
    if (!trimmedCode || !trimmedName) {
      return;
    }

    setSubmitting(true);
    const supabase = createClient();

    try {
      let imageUrl = property.image_url;
      if (imageFile) {
        imageUrl = await uploadPropertyImage(supabase, trimmedCode, imageFile);
      }

      const { error: updateError } = await supabase
        .from('property')
        .update({
          code: trimmedCode,
          name: trimmedName,
          address: address.trim() || null,
          image_url: imageUrl,
        })
        .eq('id', property.id);

      if (updateError) {
        setError(updateError.message);
        return;
      }

      setImageFile(null);
      setSuccess(successLabel);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unexpected error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <ModalTrigger triggerLabel={triggerLabel} title={title} variant="secondary">
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="space-y-1.5">
          <label htmlFor={`edit-code-${property.id}`} className="block text-sm font-medium text-foreground">
            {codeLabel}
          </label>
          <input
            id={`edit-code-${property.id}`}
            type="text"
            required
            value={code}
            onChange={(event) => setCode(event.target.value)}
            className="h-10 w-full rounded-lg border border-border bg-surface-card px-3 text-sm text-foreground focus:border-primary focus:outline-none"
          />
        </div>

        <div className="space-y-1.5">
          <label htmlFor={`edit-name-${property.id}`} className="block text-sm font-medium text-foreground">
            {nameLabel}
          </label>
          <input
            id={`edit-name-${property.id}`}
            type="text"
            required
            value={name}
            onChange={(event) => setName(event.target.value)}
            className="h-10 w-full rounded-lg border border-border bg-surface-card px-3 text-sm text-foreground focus:border-primary focus:outline-none"
          />
        </div>

        <div className="space-y-1.5">
          <label htmlFor={`edit-address-${property.id}`} className="block text-sm font-medium text-foreground">
            {addressLabel}
          </label>
          <input
            id={`edit-address-${property.id}`}
            type="text"
            value={address}
            onChange={(event) => setAddress(event.target.value)}
            className="h-10 w-full rounded-lg border border-border bg-surface-card px-3 text-sm text-foreground focus:border-primary focus:outline-none"
          />
        </div>

        <div className="space-y-1.5">
          <label htmlFor={`edit-image-${property.id}`} className="block text-sm font-medium text-foreground">
            {imageLabel}
          </label>
          <input
            id={`edit-image-${property.id}`}
            type="file"
            accept="image/*"
            onChange={(event) => setImageFile(event.target.files?.[0] ?? null)}
            className="block w-full rounded-lg border border-border bg-surface-card px-3 py-2 text-xs text-foreground file:mr-3 file:rounded-md file:border-0 file:bg-primary-soft file:px-2.5 file:py-1 file:text-xs file:font-medium file:text-primary-soft-foreground"
          />
          <p className="text-xs text-muted-foreground">{imageHint}</p>
        </div>

        {error ? (
          <p className="rounded-lg bg-surface-subtle px-3 py-2 text-xs text-foreground">
            {error}
          </p>
        ) : null}

        {success ? (
          <p className="rounded-lg bg-primary-soft px-3 py-2 text-xs text-primary-soft-foreground">
            {success}
          </p>
        ) : null}

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={submitting}
            className="inline-flex h-9 items-center justify-center rounded-lg bg-primary px-4 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary-hover disabled:opacity-60"
          >
            {submitting ? savingLabel : submitLabel}
          </button>
        </div>
      </form>
    </ModalTrigger>
  );
}
