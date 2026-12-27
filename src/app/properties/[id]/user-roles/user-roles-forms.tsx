'use client';

/**
 * Purpose: Client forms for granting access and transitioning user_role statuses on SCR-05.
 * Inputs: Property id, contacts list, private units list, and current user_role status.
 * Outputs: Interactive controls invoking Server Actions with inline feedback.
 */

import { useActionState, useState, useTransition } from 'react';
import { Card } from '@/components/ui/card';
import {
  grantAccessAction,
  transitionUserRoleStatusAction,
  type UserRoleActionState,
} from '@/features/user-roles/user-role-actions';
import type { Dictionary } from '@/lib/i18n';
import type { UserRoleStatus } from '@/lib/constants/statuses';

const INITIAL_STATE: UserRoleActionState = { status: 'idle', message: '' };

interface OptionItem {
  id: string;
  label: string;
}

interface GrantAccessFormProps {
  propertyId: string;
  contacts: OptionItem[];
  units: OptionItem[];
  copy: Dictionary['forms']['grantAccess'];
  roleLabels: Record<string, string>;
  savingLabel: string;
}

/**
 * Form to grant a new pending user_role.
 * @param props - Property id, available contacts, private units, and localized copy.
 * @returns Rendered grant access form.
 */
export function GrantAccessForm({
  propertyId,
  contacts,
  units,
  copy,
  roleLabels,
  savingLabel,
}: GrantAccessFormProps) {
  const boundAction = grantAccessAction.bind(null, propertyId);
  const [state, formAction, isPending] = useActionState(boundAction, INITIAL_STATE);
  const [role, setRole] = useState('resident');
  const needsUnit = role !== 'manager' && role !== 'staff';

  return (
    <Card className="p-4">
      <form action={formAction} className="space-y-3">
        <h3 className="text-sm font-semibold text-foreground">{copy.heading}</h3>
        <div className="grid gap-2.5 sm:grid-cols-3">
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
            {(['resident', 'owner', 'tenant', 'staff', 'manager'] as const).map((r) => (
              <option key={r} value={r}>
                {roleLabels[r] ?? r}
              </option>
            ))}
          </select>
          {needsUnit ? (
            <select
              name="unit_id"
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
              {copy.entireProperty}
            </div>
          )}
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

interface UserRoleActionsProps {
  propertyId: string;
  userRoleId: string;
  status: UserRoleStatus;
  copy: Dictionary['forms']['userRoleActions'];
}

/**
 * Action buttons to transition a user_role status according to the state machine.
 * @param props - Property id, user_role id, current status, and localized copy.
 * @returns Rendered transition buttons or empty indicator for revoked rows.
 */
export function UserRoleActions({ propertyId, userRoleId, status, copy }: UserRoleActionsProps) {
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  if (status === 'revoked') {
    return <span className="text-xs text-muted-foreground">{copy.final}</span>;
  }

  const runTransition = (nextStatus: UserRoleStatus) => {
    setError(null);
    startTransition(async () => {
      const res = await transitionUserRoleStatusAction(propertyId, userRoleId, nextStatus);
      if (res.status === 'error') {
        setError(res.message);
      }
    });
  };

  return (
    <div className="flex flex-col items-end gap-1">
      <div className="flex flex-wrap justify-end gap-1.5">
        {status === 'pending' ? (
          <button
            type="button"
            disabled={isPending}
            onClick={() => runTransition('active')}
            className="rounded-md border border-border px-2 py-0.5 text-[11px] font-medium text-foreground disabled:opacity-60"
          >
            {copy.activate}
          </button>
        ) : null}
        {status === 'active' ? (
          <button
            type="button"
            disabled={isPending}
            onClick={() => runTransition('suspended')}
            className="rounded-md border border-border px-2 py-0.5 text-[11px] font-medium text-foreground disabled:opacity-60"
          >
            {copy.suspend}
          </button>
        ) : null}
        {status === 'suspended' ? (
          <button
            type="button"
            disabled={isPending}
            onClick={() => runTransition('active')}
            className="rounded-md border border-border px-2 py-0.5 text-[11px] font-medium text-foreground disabled:opacity-60"
          >
            {copy.restore}
          </button>
        ) : null}
        <button
          type="button"
          disabled={isPending}
          onClick={() => runTransition('revoked')}
          className="rounded-md border border-border px-2 py-0.5 text-[11px] font-medium text-foreground disabled:opacity-60"
        >
          {copy.revoke}
        </button>
      </div>
      {error ? <span className="text-[11px] text-muted-foreground">{error}</span> : null}
    </div>
  );
}
