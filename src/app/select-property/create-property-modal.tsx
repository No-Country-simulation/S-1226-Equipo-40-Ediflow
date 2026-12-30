'use client';

/**
 * Purpose: Modal form for platform admins to create a new property with an optional building image.
 * Inputs: Localized labels for the modal trigger, form fields, and feedback messages.
 * Outputs: ModalTrigger containing a form that inserts a row into public.property and refreshes the page.
 */

import { useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { ModalTrigger } from '@/components/ui/modal';
import { uploadPropertyImage } from '@/app/select-property/property-image-upload';
import { createClient } from '@/lib/supabase/client';

interface CreatePropertyModalProps {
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
 * Renders a button that opens a modal to create a new property.
 *
 * @param props - Localized UI labels for the trigger and form.
 * @returns ModalTrigger with the create-property form.
 */
export function CreatePropertyModal({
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
}: CreatePropertyModalProps) {
  const router = useRouter();
  const [code, setCode] = useState('');
  const [name, setName] = useState('');
  const [address, setAddress] = useState('');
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
      let imageUrl: string | null = null;
      if (imageFile) {
        imageUrl = await uploadPropertyImage(supabase, trimmedCode, imageFile);
      }

      const { error: insertError } = await supabase.from('property').insert({
        code: trimmedCode,
        name: trimmedName,
        address: address.trim() || null,
        image_url: imageUrl,
      });

      if (insertError) {
        setError(insertError.message);
        return;
      }

      setCode('');
      setName('');
      setAddress('');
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
    <ModalTrigger triggerLabel={triggerLabel} title={title} variant="primary">
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="space-y-1.5">
          <label htmlFor="new-property-code" className="block text-sm font-medium text-foreground">
            {codeLabel}
          </label>
          <input
            id="new-property-code"
            type="text"
            required
            value={code}
            onChange={(event) => setCode(event.target.value)}
            className="h-10 w-full rounded-lg border border-border bg-surface-card px-3 text-sm text-foreground focus:border-primary focus:outline-none"
          />
        </div>

        <div className="space-y-1.5">
          <label htmlFor="new-property-name" className="block text-sm font-medium text-foreground">
            {nameLabel}
          </label>
          <input
            id="new-property-name"
            type="text"
            required
            value={name}
            onChange={(event) => setName(event.target.value)}
            className="h-10 w-full rounded-lg border border-border bg-surface-card px-3 text-sm text-foreground focus:border-primary focus:outline-none"
          />
        </div>

        <div className="space-y-1.5">
          <label htmlFor="new-property-address" className="block text-sm font-medium text-foreground">
            {addressLabel}
          </label>
          <input
            id="new-property-address"
            type="text"
            value={address}
            onChange={(event) => setAddress(event.target.value)}
            className="h-10 w-full rounded-lg border border-border bg-surface-card px-3 text-sm text-foreground focus:border-primary focus:outline-none"
          />
        </div>

        <div className="space-y-1.5">
          <label htmlFor="new-property-image" className="block text-sm font-medium text-foreground">
            {imageLabel}
          </label>
          <input
            id="new-property-image"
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
