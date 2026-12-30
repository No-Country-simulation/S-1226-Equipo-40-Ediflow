'use client';

/**
 * Purpose: Modal form for platform admins to assign an existing or new manager to a property.
 * Inputs: Property id/name, deduplicated list of existing managers across properties, and localized labels.
 * Outputs: ModalTrigger creating/reusing contact, contact_relationship (manager), and user_role (manager).
 */

import { useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { ModalTrigger } from '@/components/ui/modal';
import { createClient } from '@/lib/supabase/client';

export interface AssignableManager {
  key: string;
  userId: string | null;
  displayName: string;
  email: string | null;
}

interface AssignManagerModalProps {
  propertyId: string;
  propertyName: string;
  managers: AssignableManager[];
  triggerLabel: string;
  title: string;
  existingModeLabel: string;
  newModeLabel: string;
  selectContactLabel: string;
  selectPlaceholder: string;
  noContactsLabel: string;
  fullNameLabel: string;
  emailLabel: string;
  submitLabel: string;
  savingLabel: string;
  successLabel: string;
}

/**
 * Renders an Assign button that opens a modal to assign a manager to the given property.
 *
 * @param props - Target property metadata, existing managers, and localized labels.
 * @returns ModalTrigger with the assign-manager form.
 */
export function AssignManagerModal({
  propertyId,
  propertyName,
  managers,
  triggerLabel,
  title,
  existingModeLabel,
  newModeLabel,
  selectContactLabel,
  selectPlaceholder,
  noContactsLabel,
  fullNameLabel,
  emailLabel,
  submitLabel,
  savingLabel,
  successLabel,
}: AssignManagerModalProps) {
  const router = useRouter();
  const [mode, setMode] = useState<'existing' | 'new'>(managers.length > 0 ? 'existing' : 'new');
  const [selectedManagerKey, setSelectedManagerKey] = useState('');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);
    setSuccess(null);

    setSubmitting(true);
    const supabase = createClient();

    try {
      let targetName = '';
      let targetEmail: string | null = null;
      let targetUserId: string | null = null;

      if (mode === 'existing') {
        const selected = managers.find((manager) => manager.key === selectedManagerKey);
        if (!selected) {
          return;
        }
        targetName = selected.displayName;
        targetEmail = selected.email;
        targetUserId = selected.userId;
      } else {
        const trimmedName = fullName.trim();
        const trimmedEmail = email.trim().toLowerCase();
        if (!trimmedName || !trimmedEmail) {
          return;
        }
        targetName = trimmedName;
        targetEmail = trimmedEmail;
      }

      // Reuse existing contact in the target property if the email is already registered.
      let contactId: string | null = null;
      if (targetEmail) {
        const { data: existingContact } = await supabase
          .from('contact')
          .select('id')
          .eq('property_id', propertyId)
          .eq('email', targetEmail)
          .maybeSingle();

        contactId = existingContact?.id ?? null;
      }

      if (!contactId) {
        const contactCode = `MGR-${Date.now().toString(36).toUpperCase()}`;
        const { data: createdContact, error: contactError } = await supabase
          .from('contact')
          .insert({
            property_id: propertyId,
            code: contactCode,
            type: 'person',
            first_name: targetName,
            display_name: targetName,
            email: targetEmail,
          })
          .select('id')
          .single();

        if (contactError || !createdContact) {
          setError(contactError?.message ?? 'Could not create manager record');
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
        user_id: targetUserId,
        role: 'manager',
        status: targetUserId ? 'active' : 'pending',
      });

      if (roleError) {
        setError(roleError.message);
        return;
      }

      setSelectedManagerKey('');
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
        <div className="grid grid-cols-2 gap-2 rounded-lg border border-border bg-surface-subtle p-1">
          <button
            type="button"
            onClick={() => {
              setMode('existing');
              setError(null);
              setSuccess(null);
            }}
            className={`rounded-md px-3 py-1.5 text-xs font-semibold transition-colors ${
              mode === 'existing'
                ? 'bg-surface-card text-foreground shadow-sm'
                : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            {existingModeLabel}
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('new');
              setError(null);
              setSuccess(null);
            }}
            className={`rounded-md px-3 py-1.5 text-xs font-semibold transition-colors ${
              mode === 'new'
                ? 'bg-surface-card text-foreground shadow-sm'
                : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            {newModeLabel}
          </button>
        </div>

        {mode === 'existing' ? (
          <div className="space-y-1.5">
            <label
              htmlFor={`assign-manager-${propertyId}`}
              className="block text-sm font-medium text-foreground"
            >
              {selectContactLabel}
            </label>
            {managers.length === 0 ? (
              <p className="rounded-lg bg-surface-subtle px-3 py-2 text-xs text-muted-foreground">
                {noContactsLabel}
              </p>
            ) : (
              <select
                id={`assign-manager-${propertyId}`}
                required
                value={selectedManagerKey}
                onChange={(event) => setSelectedManagerKey(event.target.value)}
                className="h-10 w-full rounded-lg border border-border bg-surface-card px-3 text-sm text-foreground focus:border-primary focus:outline-none"
              >
                <option value="">{selectPlaceholder}</option>
                {managers.map((manager) => (
                  <option key={manager.key} value={manager.key}>
                    {manager.email ? `${manager.displayName} (${manager.email})` : manager.displayName}
                  </option>
                ))}
              </select>
            )}
          </div>
        ) : (
          <>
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
          </>
        )}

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
            disabled={submitting || (mode === 'existing' && managers.length === 0)}
            className="inline-flex h-9 items-center justify-center rounded-lg bg-primary px-4 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary-hover disabled:opacity-60"
          >
            {submitting ? savingLabel : submitLabel}
          </button>
        </div>
      </form>
    </ModalTrigger>
  );
}
