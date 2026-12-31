/**
 * Purpose: Modal form to record a manual entry exception when no valid QR pass is available (FL-02).
 * Inputs: propertyId, selectable units and contacts, and localized labels.
 * Outputs: Interactive button, modal dialog, and table refresh after check-in.
 */

'use client';

import { useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { createManualEntryAction } from '@/features/entries/actions';

export interface SelectableOption {
  id: string;
  label: string;
}

export interface ManualEntryModalLabels {
  button: string;
  heading: string;
  unitLabel: string;
  guestLabel: string;
  docNumLabel: string;
  docNumPlaceholder: string;
  approverLabel: string;
  inAtLabel: string;
  noteLabel: string;
  notePlaceholder: string;
  submit: string;
  submitting: string;
  cancel: string;
  error: string;
}

interface ManualEntryModalProps {
  propertyId: string;
  units: SelectableOption[];
  contacts: SelectableOption[];
  labels: ManualEntryModalLabels;
}

function toLocalDateTimeInput(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

/**
 * Renders the Manual entry button and modal form for reception exceptions.
 * @param props - Property id, dropdown options, and i18n copy.
 * @returns Button and conditional modal overlay.
 */
export function ManualEntryModal({
  propertyId,
  units,
  contacts,
  labels,
}: ManualEntryModalProps) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [unitId, setUnitId] = useState(units[0]?.id ?? '');
  const [guestId, setGuestId] = useState(contacts[0]?.id ?? '');
  const [docNum, setDocNum] = useState('');
  const [apprBy, setApprBy] = useState(contacts[0]?.id ?? '');
  const [inAt, setInAt] = useState(() => toLocalDateTimeInput(new Date()));
  const [inAtEdited, setInAtEdited] = useState(false);
  const [note, setNote] = useState('');

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setSubmitting(true);
    setError(null);

    const res = await createManualEntryAction(propertyId, {
      unitId,
      guestId,
      apprBy,
      docNum: docNum.trim() || undefined,
      inAt: inAtEdited ? inAt : undefined,
      inAtEdited,
      note: note.trim() || undefined,
    });

    setSubmitting(false);

    if (!res.ok) {
      setError(res.errors?.join(', ') ?? labels.error);
      return;
    }

    setOpen(false);
    setDocNum('');
    setInAt(toLocalDateTimeInput(new Date()));
    setInAtEdited(false);
    setNote('');
    router.refresh();
  };

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        disabled={units.length === 0 || contacts.length === 0}
        className="rounded-md border border-border bg-surface-card px-4 py-2 text-sm font-medium text-foreground transition hover:bg-surface-subtle disabled:opacity-50"
      >
        {labels.button}
      </button>

      {open ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-md rounded-lg border border-border bg-surface-card p-6 shadow-xl">
            <div className="flex items-center justify-between border-b border-border pb-3">
              <h2 className="text-lg font-semibold text-foreground">{labels.heading}</h2>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="text-sm text-muted-foreground hover:text-foreground"
                aria-label={labels.cancel}
              >
                ✕
              </button>
            </div>

            <form onSubmit={(e) => void handleSubmit(e)} className="mt-4 space-y-4">
              <div>
                <label
                  htmlFor="manual-entry-unit"
                  className="block text-xs font-medium uppercase text-muted-foreground"
                >
                  {labels.unitLabel}
                </label>
                <select
                  id="manual-entry-unit"
                  required
                  value={unitId}
                  onChange={(e) => setUnitId(e.target.value)}
                  className="mt-1 w-full rounded-md border border-border bg-background px-3 py-2 text-sm text-foreground"
                >
                  {units.map((u) => (
                    <option key={u.id} value={u.id}>
                      {u.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="manual-entry-guest"
                  className="block text-xs font-medium uppercase text-muted-foreground"
                >
                  {labels.guestLabel}
                </label>
                <select
                  id="manual-entry-guest"
                  required
                  value={guestId}
                  onChange={(e) => setGuestId(e.target.value)}
                  className="mt-1 w-full rounded-md border border-border bg-background px-3 py-2 text-sm text-foreground"
                >
                  {contacts.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="manual-entry-doc"
                  className="block text-xs font-medium uppercase text-muted-foreground"
                >
                  {labels.docNumLabel}
                </label>
                <input
                  id="manual-entry-doc"
                  type="text"
                  value={docNum}
                  onChange={(e) => setDocNum(e.target.value)}
                  placeholder={labels.docNumPlaceholder}
                  className="mt-1 w-full rounded-md border border-border bg-background px-3 py-2 text-sm text-foreground"
                />
              </div>

              <div>
                <label
                  htmlFor="manual-entry-approver"
                  className="block text-xs font-medium uppercase text-muted-foreground"
                >
                  {labels.approverLabel}
                </label>
                <select
                  id="manual-entry-approver"
                  required
                  value={apprBy}
                  onChange={(e) => setApprBy(e.target.value)}
                  className="mt-1 w-full rounded-md border border-border bg-background px-3 py-2 text-sm text-foreground"
                >
                  {contacts.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="manual-entry-in-at"
                  className="block text-xs font-medium uppercase text-muted-foreground"
                >
                  {labels.inAtLabel}
                </label>
                <input
                  id="manual-entry-in-at"
                  type="datetime-local"
                  value={inAt}
                  onChange={(e) => {
                    setInAt(e.target.value);
                    setInAtEdited(true);
                  }}
                  className="mt-1 w-full rounded-md border border-border bg-background px-3 py-2 text-sm text-foreground"
                />
              </div>

              <div>
                <label
                  htmlFor="manual-entry-note"
                  className="block text-xs font-medium uppercase text-muted-foreground"
                >
                  {labels.noteLabel}
                </label>
                <input
                  id="manual-entry-note"
                  type="text"
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder={labels.notePlaceholder}
                  className="mt-1 w-full rounded-md border border-border bg-background px-3 py-2 text-sm text-foreground"
                />
              </div>

              {error ? (
                <p className="rounded-md bg-red-500/10 p-2 text-xs text-red-600 dark:text-red-400">
                  {error}
                </p>
              ) : null}

              <div className="flex justify-end gap-2 border-t border-border pt-3">
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  className="rounded-md border border-border bg-surface-card px-4 py-2 text-sm font-medium text-foreground hover:bg-surface-subtle"
                >
                  {labels.cancel}
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="rounded-md bg-foreground px-4 py-2 text-sm font-medium text-background hover:opacity-90 disabled:opacity-50"
                >
                  {submitting ? labels.submitting : labels.submit}
                </button>
              </div>
            </form>
          </div>
        </div>
      ) : null}
    </>
  );
}
