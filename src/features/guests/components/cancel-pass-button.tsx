/**
 * Purpose: Button to cancel an active guest_pass from the pass detail view (FL-03, BR-07, AC-05).
 * Inputs: propertyId, passId, and localized button label.
 * Outputs: Calls cancelGuestPassAction and refreshes the page on success.
 */

'use client';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { cancelGuestPassAction } from '@/features/guests/actions';

interface CancelPassButtonProps {
  propertyId: string;
  passId: string;
  label: string;
  cancellingLabel: string;
  errorLabel: string;
}

/**
 * Renders a button that cancels an active guest_pass without deleting the record.
 * @param props - Property id, pass id, and i18n labels.
 * @returns Cancel pass button with inline error feedback.
 */
export function CancelPassButton({
  propertyId,
  passId,
  label,
  cancellingLabel,
  errorLabel,
}: CancelPassButtonProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  const handleCancel = () => {
    setError(null);
    startTransition(async () => {
      const res = await cancelGuestPassAction(propertyId, passId);
      if (!res.ok) {
        setError(res.error ?? errorLabel);
        return;
      }
      router.refresh();
    });
  };

  return (
    <div className="flex flex-col items-end gap-1">
      <button
        type="button"
        onClick={handleCancel}
        disabled={isPending}
        className="rounded-md border border-red-300 bg-surface-card px-3 py-1.5 text-xs font-medium text-red-700 transition hover:bg-red-50 disabled:opacity-50"
      >
        {isPending ? cancellingLabel : label}
      </button>
      {error ? <p className="text-xs text-red-600">{errorLabel}</p> : null}
    </div>
  );
}
