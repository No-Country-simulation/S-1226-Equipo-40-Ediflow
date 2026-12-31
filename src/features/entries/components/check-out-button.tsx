/**
 * Purpose: Button to record check-out time (out_at) for an open entry_log record.
 * Inputs: propertyId, entryId, and localized button labels.
 * Outputs: Calls recordCheckOutAction and refreshes the entries log table.
 */

'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { recordCheckOutAction } from '@/features/entries/actions';

interface CheckOutButtonProps {
  propertyId: string;
  entryId: string;
  label: string;
  loadingLabel: string;
}

/**
 * Renders a compact check-out action button for an active entry_log row.
 * @param props - Property/entry IDs and i18n labels.
 * @returns Check-out button.
 */
export function CheckOutButton({
  propertyId,
  entryId,
  label,
  loadingLabel,
}: CheckOutButtonProps) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  const handleClick = async () => {
    setLoading(true);
    const res = await recordCheckOutAction(propertyId, entryId);
    setLoading(false);
    if (res.ok) {
      router.refresh();
    }
  };

  return (
    <button
      type="button"
      disabled={loading}
      onClick={() => void handleClick()}
      className="rounded-md border border-border bg-surface-card px-2 py-1 text-xs font-medium text-foreground transition hover:bg-surface-subtle disabled:opacity-50"
    >
      {loading ? loadingLabel : label}
    </button>
  );
}
