'use client';

/**
 * Purpose: Modal form for platform admins to assign a manager to a property from /select-property.
 * Inputs: Property id/name and localized UI labels.
 * Outputs: ModalTrigger creating contact, contact_relationship (manager), and pending user_role records.
 */

import { useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { ModalTrigger } from '@/components/ui/modal';
import { createClient } from '@/lib/supabase/client';

interface AssignManagerModalProps {
  propertyId: string;
  propertyName: string;
  triggerLabel: string;
  title: string;
  fullNameLabel: string;
  emailLabel: string;
  submitLabel: string;
  savingLabel: string;
  successLabel: string;
}

/**
 * Renders an Assign button that opens a modal to assign a manager to the given property.
 *
 * @param props - Target property metadata and localized labels.
 * @returns ModalTrigger with the assign-manager form.
 */
export function AssignManagerModal({
  propertyId,
  propertyName,
  triggerLabel,
  title,
  fullNameLabel,
  emailLabel,
  submitLabel,
  savingLabel,
  successLabel,
}: AssignManagerModalProps) {
  const router = useRouter();
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);
    setSuccess(null);

    const trimmedName = fullName.trim();
    const trimmedEmail = email.trim().toLowerCase();
    if (!trimmedName || !trimmedEmail) {
      return;
    }

    setSubmitting(true);
    const supabase = createClient();

    try {
      // Reuse existing contact in the same property if the email is already registered.
      const { data: existingContact } = await supabase
        .from('contact')
        .select('id')
        .eq('property_id', propertyId)
        .eq('email', trimmedEmail)
        .maybeSingle();

      let contactId = existingContact?.id ?? null;

      if (!contactId) {
        const { data: createdContact, error: contactError } = await supabase
          .from('contact')
          .insert({
            property_id: propertyId,
            type: 'person',
            full_name: trimmedName,
            email: trimmedEmail,
          })
          .select('id')
          .single();

        if (contactError || !createdContact) {
          setError(contactError?.message ?? 'Could not create contact');
          return;
        }
        contactId = createdContact.id;
      }

      const validFrom = new Date().toISOString().slice(0, 10);
      const { error: relError } = await supabase.from('contact_relationship').insert({
        property_id: propertyId,
        contact_id: contactId,
        ref_type: 'property',
        ref_id: propertyId,
        role: 'manager',
        valid_from: validFrom,
      });

      if (relError) {
        setError(relError.message);
        return;
      }

      const { error: roleError } = await supabase.from('user_role').insert({
        property_id: propertyId,
        contact_id: contactId,
        role: 'manager',
        status: 'pending',
      });

      if (roleError) {
        setError(roleError.message);
        return;
      }

      setFullName('');
      setEmail('');
      setSuccess(successLabel);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unexpected error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <ModalTrigger
      triggerLabel={triggerLabel}
      title={`${title} · ${propertyName}`}
      variant="secondary"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="space-y-1.5">
          <label
            htmlFor={`assign-name-${propertyId}`}
            className="block text-sm font-medium text-foreground"
          >
            {fullNameLabel}
          </label>
          <input
            id={`assign-name-${propertyId}`}
            type="text"
            required
            value={fullName}
            onChange={(event) => setFullName(event.target.value)}
            className="h-10 w-full rounded-lg border border-border bg-surface-card px-3 text-sm text-foreground focus:border-primary focus:outline-none"
          />
        </div>

        <div className="space-y-1.5">
          <label
            htmlFor={`assign-email-${propertyId}`}
            className="block text-sm font-medium text-foreground"
          >
            {emailLabel}
          </label>
          <input
            id={`assign-email-${propertyId}`}
            type="email"
            required
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            className="h-10 w-full rounded-lg border border-border bg-surface-card px-3 text-sm text-foreground focus:border-primary focus:outline-none"
          />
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
