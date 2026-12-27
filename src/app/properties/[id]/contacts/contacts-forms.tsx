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
  type ContactActionState,
} from '@/features/contacts/contact-actions';

const INITIAL_STATE: ContactActionState = { status: 'idle', message: '' };

interface OptionItem {
  id: string;
  label: string;
}

interface CreateContactFormProps {
  propertyId: string;
}

/**
 * Form to register a new contact (deduplicated by doc_num on the server).
 * @param props - Property id.
 * @returns Rendered contact creation form.
 */
export function CreateContactForm({ propertyId }: CreateContactFormProps) {
  const boundAction = createContactAction.bind(null, propertyId);
  const [state, formAction, isPending] = useActionState(boundAction, INITIAL_STATE);

  return (
    <Card className="p-4">
      <form action={formAction} className="space-y-3">
        <h3 className="text-sm font-semibold text-foreground">Registrar contacto</h3>
        <div className="grid gap-2.5 sm:grid-cols-4">
          <input
            name="code"
            placeholder="Código (C-01)"
            required
            className="rounded-lg border border-border bg-surface px-3 py-1.5 text-sm text-foreground"
          />
          <input
            name="first_name"
            placeholder="Nombre"
            required
            className="rounded-lg border border-border bg-surface px-3 py-1.5 text-sm text-foreground"
          />
          <input
            name="display_name"
            placeholder="Nombre visible"
            required
            className="rounded-lg border border-border bg-surface px-3 py-1.5 text-sm text-foreground"
          />
          <select
            name="type"
            defaultValue="person"
            className="rounded-lg border border-border bg-surface px-3 py-1.5 text-sm text-foreground"
          >
            <option value="person">Persona</option>
            <option value="company">Empresa</option>
          </select>
        </div>
        <div className="grid gap-2.5 sm:grid-cols-4">
          <input
            name="last_name"
            placeholder="Apellido (opcional)"
            className="rounded-lg border border-border bg-surface px-3 py-1.5 text-sm text-foreground"
          />
          <input
            name="doc_num"
            placeholder="Documento (opcional)"
            className="rounded-lg border border-border bg-surface px-3 py-1.5 text-sm text-foreground"
          />
          <input
            name="phone"
            placeholder="Teléfono (opcional)"
            className="rounded-lg border border-border bg-surface px-3 py-1.5 text-sm text-foreground"
          />
          <input
            name="email"
            type="email"
            placeholder="Email (opcional)"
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
            {isPending ? 'Guardando...' : 'Registrar'}
          </button>
        </div>
      </form>
    </Card>
  );
}

interface StartRelationshipFormProps {
  propertyId: string;
  contacts: OptionItem[];
  units: OptionItem[];
}

/**
 * Form to create a new contact_relationship.
 * @param props - Property id, available contacts, and private units.
 * @returns Rendered relationship form.
 */
export function StartRelationshipForm({
  propertyId,
  contacts,
  units,
}: StartRelationshipFormProps) {
  const boundAction = startRelationshipAction.bind(null, propertyId);
  const [state, formAction, isPending] = useActionState(boundAction, INITIAL_STATE);
  const [role, setRole] = useState('resident');
  const today = new Date().toISOString().slice(0, 10);
  const needsUnit = role !== 'manager' && role !== 'staff' && role !== 'provider';

  return (
    <Card className="p-4">
      <form action={formAction} className="space-y-3">
        <h3 className="text-sm font-semibold text-foreground">Crear vínculo</h3>
        <div className="grid gap-2.5 sm:grid-cols-4">
          <select
            name="contact_id"
            required
            className="rounded-lg border border-border bg-surface px-3 py-1.5 text-sm text-foreground"
          >
            <option value="">Contacto...</option>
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
            <option value="owner">Propietario (owner)</option>
            <option value="tenant">Inquilino (tenant)</option>
            <option value="resident">Residente (resident)</option>
            <option value="guest">Invitado (guest)</option>
            <option value="manager">Administrador (manager)</option>
            <option value="staff">Personal (staff)</option>
            <option value="provider">Proveedor (provider)</option>
          </select>
          {needsUnit ? (
            <select
              name="ref_id"
              required
              className="rounded-lg border border-border bg-surface px-3 py-1.5 text-sm text-foreground"
            >
              <option value="">Unidad...</option>
              {units.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.label}
                </option>
              ))}
            </select>
          ) : (
            <div className="flex items-center rounded-lg border border-dashed border-border px-3 py-1.5 text-xs text-muted-foreground">
              A nivel de propiedad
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
            {isPending ? 'Guardando...' : 'Iniciar vínculo'}
          </button>
        </div>
      </form>
    </Card>
  );
}

interface DeactivateContactButtonProps {
  propertyId: string;
  contactId: string;
}

/**
 * Button to soft-deactivate a contact when it has no active relationships.
 * @param props - Property id and contact id.
 * @returns Rendered button.
 */
export function DeactivateContactButton({ propertyId, contactId }: DeactivateContactButtonProps) {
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
            const res = await deactivateContactAction(propertyId, contactId);
            if (res.status === 'error') {
              setError(res.message);
            }
          });
        }}
        className="rounded-md border border-border px-2.5 py-1 text-xs font-medium text-foreground disabled:opacity-60"
      >
        {isPending ? '...' : 'Desactivar'}
      </button>
      {error ? <span className="text-[11px] text-muted-foreground">{error}</span> : null}
    </div>
  );
}

interface EndRelationshipButtonProps {
  propertyId: string;
  relationshipId: string;
}

/**
 * Button to end an active contact_relationship.
 * @param props - Property id and relationship id.
 * @returns Rendered button.
 */
export function EndRelationshipButton({
  propertyId,
  relationshipId,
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
        {isPending ? '...' : 'Finalizar'}
      </button>
      {error ? <span className="text-[11px] text-muted-foreground">{error}</span> : null}
    </div>
  );
}
