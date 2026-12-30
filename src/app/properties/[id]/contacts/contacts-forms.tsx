'use client';

/**
 * Purpose: Client forms for creating/deactivating contacts and managing relationships on SCR-04.
 * Inputs: Property id, contacts list, and private units list.
 * Outputs: Interactive forms invoking Server Actions with inline feedback.
 */

import { useActionState, useState, useTransition } from 'react';
import { Card } from '@/components/ui/card';
import {
  createContactAction,
  deactivateContactAction,
  endRelationshipAction,
  startRelationshipAction,
  updateContactAction,
  type ContactActionState,
} from '@/features/contacts/contact-actions';

import type { Dictionary } from '@/lib/i18n';

const INITIAL_STATE: ContactActionState = { status: 'idle', message: '' };

interface OptionItem {
  id: string;
  label: string;
}

interface CreateContactFormProps {
  propertyId: string;
  copy: Dictionary['forms']['contact'];
  savingLabel: string;
}

/**
 * Form to register a new contact (deduplicated by doc_num on the server).
 * @param props - Property id and localized copy.
 * @returns Rendered contact creation form.
 */
function toTitleCase(value: string): string {
  return value.replace(/\S+/g, (word) => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase());
}

export function CreateContactForm({ propertyId, copy, savingLabel }: CreateContactFormProps) {
  const boundAction = createContactAction.bind(null, propertyId);
  const [state, formAction, isPending] = useActionState(boundAction, INITIAL_STATE);
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [type, setType] = useState<'person' | 'company'>('person');

  const displayName = toTitleCase([firstName.trim(), lastName.trim()].filter(Boolean).join(' '));

  return (
    <Card className="p-5">
      <form action={formAction} className="space-y-4">
        <input type="hidden" name="code" value="" />
        <input type="hidden" name="display_name" value={displayName} />

        <h3 className="text-sm font-semibold text-foreground">{copy.heading}</h3>

        {/* Row 1: first and last name */}
        <div className="grid gap-3 sm:grid-cols-2">
          <input
            name="first_name"
            placeholder={copy.firstNamePlaceholder}
            value={firstName}
            onChange={(event) => setFirstName(toTitleCase(event.target.value))}
            required
            className="h-10 rounded-lg border border-border bg-surface-card px-3 text-sm text-foreground outline-none focus:border-primary"
          />
          <input
            name="last_name"
            placeholder={copy.lastNamePlaceholder}
            value={lastName}
            onChange={(event) => setLastName(toTitleCase(event.target.value))}
            className="h-10 rounded-lg border border-border bg-surface-card px-3 text-sm text-foreground outline-none focus:border-primary"
          />
        </div>

        {displayName ? (
          <p className="rounded-lg bg-surface-subtle px-3 py-1.5 text-xs text-muted-foreground">
            {displayName}
          </p>
        ) : null}

        {/* Row 2: type, document type, and document number */}
        <div className="grid gap-3 sm:grid-cols-3">
          <select
            name="type"
            value={type}
            onChange={(event) => setType(event.target.value === 'company' ? 'company' : 'person')}
            className="h-10 rounded-lg border border-border bg-surface-card px-3 text-sm text-foreground outline-none focus:border-primary"
          >
            <option value="person">{copy.person}</option>
            <option value="company">{copy.company}</option>
          </select>
          <select
            name="doc_type"
            defaultValue="national_id"
            className="h-10 rounded-lg border border-border bg-surface-card px-3 text-sm text-foreground outline-none focus:border-primary"
          >
            <option value="national_id">DNI / ID</option>
            <option value="passport">Passport</option>
            <option value="tax_id">RUC / NIT</option>
            <option value="other">Other</option>
          </select>
          <input
            name="doc_num"
            placeholder={copy.docNumPlaceholder}
            className="h-10 rounded-lg border border-border bg-surface-card px-3 text-sm text-foreground outline-none focus:border-primary"
          />
        </div>

        {/* Row 3: phone and email */}
        <div className="grid gap-3 sm:grid-cols-2">
          <input
            name="phone"
            placeholder={copy.phonePlaceholder}
            className="h-10 rounded-lg border border-border bg-surface-card px-3 text-sm text-foreground outline-none focus:border-primary"
          />
          <input
            name="email"
            type="email"
            placeholder={copy.emailPlaceholder}
            className="h-10 rounded-lg border border-border bg-surface-card px-3 text-sm text-foreground outline-none focus:border-primary"
          />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
          <p className="text-xs text-muted-foreground">
            {state.status !== 'idle' ? state.message : ''}
          </p>
          <button
            type="submit"
            disabled={isPending}
            className="inline-flex h-9 items-center justify-center rounded-lg bg-primary px-4 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary-hover disabled:opacity-60"
          >
            {isPending ? savingLabel : copy.submit}
          </button>
        </div>
      </form>
    </Card>
  );
}

interface EditContactFormProps {
  propertyId: string;
  contact: {
    id: string;
    first_name?: string | null;
    last_name?: string | null;
    display_name: string;
    type: string;
    doc_type?: string | null;
    doc_num?: string | null;
    phone?: string | null;
    email?: string | null;
  };
  copy: Dictionary['forms']['contact'];
  savingLabel: string;
}

/**
 * Form to edit basic fields of an existing contact.
 * @param props - Property id, contact summary, and localized copy.
 * @returns Rendered contact edit form.
 */
export function EditContactForm({
  propertyId,
  contact,
  copy,
  savingLabel,
}: EditContactFormProps) {
  const boundAction = updateContactAction.bind(null, propertyId, contact.id);
  const [state, formAction, isPending] = useActionState(boundAction, INITIAL_STATE);
  const parts = contact.display_name.trim().split(/\s+/);
  const [firstName, setFirstName] = useState(contact.first_name ?? parts[0] ?? '');
  const [lastName, setLastName] = useState(contact.last_name ?? parts.slice(1).join(' '));
  const [type, setType] = useState<'person' | 'company'>(
    contact.type === 'company' ? 'company' : 'person',
  );

  const displayName = toTitleCase([firstName.trim(), lastName.trim()].filter(Boolean).join(' '));

  return (
    <form action={formAction} className="space-y-4">
      <input type="hidden" name="display_name" value={displayName} />

      <div className="grid gap-3 sm:grid-cols-2">
        <input
          name="first_name"
          placeholder={copy.firstNamePlaceholder}
          value={firstName}
          onChange={(event) => setFirstName(toTitleCase(event.target.value))}
          required
          className="h-10 rounded-lg border border-border bg-surface-card px-3 text-sm text-foreground outline-none focus:border-primary"
        />
        <input
          name="last_name"
          placeholder={copy.lastNamePlaceholder}
          value={lastName}
          onChange={(event) => setLastName(toTitleCase(event.target.value))}
          className="h-10 rounded-lg border border-border bg-surface-card px-3 text-sm text-foreground outline-none focus:border-primary"
        />
      </div>

      {displayName ? (
        <p className="rounded-lg bg-surface-subtle px-3 py-1.5 text-xs text-muted-foreground">
          {displayName}
        </p>
      ) : null}

      <div className="grid gap-3 sm:grid-cols-3">
        <select
          name="type"
          value={type}
          onChange={(event) => setType(event.target.value === 'company' ? 'company' : 'person')}
          className="h-10 rounded-lg border border-border bg-surface-card px-3 text-sm text-foreground outline-none focus:border-primary"
        >
          <option value="person">{copy.person}</option>
          <option value="company">{copy.company}</option>
        </select>
        <select
          name="doc_type"
          defaultValue={contact.doc_type ?? 'national_id'}
          className="h-10 rounded-lg border border-border bg-surface-card px-3 text-sm text-foreground outline-none focus:border-primary"
        >
          <option value="national_id">DNI / ID</option>
          <option value="passport">Passport</option>
          <option value="tax_id">RUC / NIT</option>
          <option value="other">Other</option>
        </select>
        <input
          name="doc_num"
          defaultValue={contact.doc_num ?? ''}
          placeholder={copy.docNumPlaceholder}
          className="h-10 rounded-lg border border-border bg-surface-card px-3 text-sm text-foreground outline-none focus:border-primary"
        />
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <input
          name="phone"
          defaultValue={contact.phone ?? ''}
          placeholder={copy.phonePlaceholder}
          className="h-10 rounded-lg border border-border bg-surface-card px-3 text-sm text-foreground outline-none focus:border-primary"
        />
        <input
          name="email"
          type="email"
          defaultValue={contact.email ?? ''}
          placeholder={copy.emailPlaceholder}
          className="h-10 rounded-lg border border-border bg-surface-card px-3 text-sm text-foreground outline-none focus:border-primary"
        />
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
        <p className="text-xs text-muted-foreground">
          {state.status !== 'idle' ? state.message : ''}
        </p>
        <button
          type="submit"
          disabled={isPending}
          className="inline-flex h-9 items-center justify-center rounded-lg bg-primary px-4 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary-hover disabled:opacity-60"
        >
          {isPending ? savingLabel : copy.submit}
        </button>
      </div>
    </form>
  );
}

interface StartRelationshipFormProps {
  propertyId: string;
  contacts: OptionItem[];
  units: OptionItem[];
  copy: Dictionary['forms']['relationship'];
  roleLabels: Record<string, string>;
  savingLabel: string;
}

/**
 * Form to create a new contact_relationship.
 * @param props - Property id, available contacts, private units, and localized copy.
 * @returns Rendered relationship form.
 */
export function StartRelationshipForm({
  propertyId,
  contacts,
  units,
  copy,
  roleLabels,
  savingLabel,
}: StartRelationshipFormProps) {
  const boundAction = startRelationshipAction.bind(null, propertyId);
  const [state, formAction, isPending] = useActionState(boundAction, INITIAL_STATE);
  const [role, setRole] = useState('resident');
  const today = new Date().toISOString().slice(0, 10);
  const needsUnit = role !== 'manager' && role !== 'staff' && role !== 'provider';

  return (
    <Card className="p-4">
      <form action={formAction} className="space-y-3">
        <h3 className="text-sm font-semibold text-foreground">{copy.heading}</h3>
        <div className="grid gap-2.5 sm:grid-cols-4">
          <select
            name="contact_id"
            required
            className="rounded-lg border border-border bg-surface px-3 py-1.5 text-sm text-foreground"
          >
            <option value="">{copy.contactPlaceholder}</option>
            {contacts.map((c) => (
              <option key={c.id} value={c.id}>
                {c.label}
              </option>
            ))}
          </select>
          <select
            name="role"
            value={role}
            onChange={(e) => setRole(e.target.value)}
            className="rounded-lg border border-border bg-surface px-3 py-1.5 text-sm text-foreground"
          >
            {(['owner', 'tenant', 'resident', 'guest', 'manager', 'staff', 'provider'] as const).map(
              (r) => (
                <option key={r} value={r}>
                  {roleLabels[r] ?? r}
                </option>
              ),
            )}
          </select>
          {needsUnit ? (
            <select
              name="ref_id"
              required
              className="rounded-lg border border-border bg-surface px-3 py-1.5 text-sm text-foreground"
            >
              <option value="">{copy.unitPlaceholder}</option>
              {units.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.label}
                </option>
              ))}
            </select>
          ) : (
            <div className="flex items-center rounded-lg border border-dashed border-border px-3 py-1.5 text-xs text-muted-foreground">
              {copy.propertyLevel}
            </div>
          )}
          <input
            name="valid_from"
            type="date"
            defaultValue={today}
            required
            className="rounded-lg border border-border bg-surface px-3 py-1.5 text-sm text-foreground"
          />
        </div>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-xs text-muted-foreground">
            {state.status !== 'idle' ? state.message : ''}
          </p>
          <button
            type="submit"
            disabled={isPending}
            className="rounded-lg bg-foreground px-4 py-1.5 text-sm font-medium text-background disabled:opacity-60"
          >
            {isPending ? savingLabel : copy.submit}
          </button>
        </div>
      </form>
    </Card>
  );
}

interface DeactivateContactButtonProps {
  propertyId: string;
  contactId: string;
  label: string;
}

/**
 * Button to soft-deactivate a contact when it has no active relationships.
 * @param props - Property id, contact id, and label.
 * @returns Rendered button.
 */
export function DeactivateContactButton({
  propertyId,
  contactId,
  label,
}: DeactivateContactButtonProps) {
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  return (
    <div className="flex flex-col items-end gap-1">
      <button
        type="button"
        disabled={isPending}
        title={label}
        aria-label={label}
        onClick={() => {
          setError(null);
          startTransition(async () => {
            const res = await deactivateContactAction(propertyId, contactId);
            if (res.status === 'error') {
              setError(res.message);
            }
          });
        }}
        className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-border bg-surface-card text-muted-foreground transition-colors hover:border-border-strong hover:text-foreground disabled:opacity-60"
      >
        {isPending ? (
          <span className="text-xs">…</span>
        ) : (
          <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <circle cx="12" cy="12" r="9" />
            <path d="m15 9-6 6" />
          </svg>
        )}
      </button>
      {error ? <span className="text-[11px] text-muted-foreground">{error}</span> : null}
    </div>
  );
}

interface EndRelationshipButtonProps {
  propertyId: string;
  relationshipId: string;
  label: string;
}

/**
 * Button to end an active contact_relationship.
 * @param props - Property id, relationship id, and label.
 * @returns Rendered button.
 */
export function EndRelationshipButton({
  propertyId,
  relationshipId,
  label,
}: EndRelationshipButtonProps) {
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  return (
    <div className="flex flex-col items-end gap-1">
      <button
        type="button"
        disabled={isPending}
        onClick={() => {
          setError(null);
          startTransition(async () => {
            const res = await endRelationshipAction(propertyId, relationshipId);
            if (res.status === 'error') {
              setError(res.message);
            }
          });
        }}
        className="rounded-md border border-border px-2 py-0.5 text-[11px] font-medium text-foreground disabled:opacity-60"
      >
        {isPending ? '...' : label}
      </button>
      {error ? <span className="text-[11px] text-muted-foreground">{error}</span> : null}
    </div>
  );
}
