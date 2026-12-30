'use client';

/**
 * Purpose: Lightweight accessible modal dialog for clean create/edit forms without cluttering list pages.
 * Inputs: Trigger button label, modal title, and child form content.
 * Outputs: Button that opens a centered dialog overlay with Escape and backdrop close support.
 */

import { useEffect, useState, type ReactNode } from 'react';

interface ModalTriggerProps {
  triggerLabel: string;
  title: string;
  children: ReactNode;
  variant?: 'primary' | 'secondary';
  maxWidthClass?: string;
  defaultOpen?: boolean;
}

/**
 * Renders a button that opens a modal dialog containing the provided content.
 *
 * @param props - Trigger label, dialog title, variant, max width class, and modal body content.
 * @returns Trigger button and conditional modal overlay.
 */
export function ModalTrigger({
  triggerLabel,
  title,
  children,
  variant = 'primary',
  maxWidthClass = 'max-w-lg',
  defaultOpen = false,
}: ModalTriggerProps) {
  const [open, setOpen] = useState(defaultOpen);

  useEffect(() => {
    if (!open) {
      return;
    }
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open]);

  const triggerClass =
    variant === 'primary'
      ? 'inline-flex h-9 items-center justify-center rounded-lg bg-primary px-3.5 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary-hover'
      : 'inline-flex h-9 items-center justify-center rounded-lg border border-border bg-surface-card px-3.5 text-sm font-medium text-foreground transition-colors hover:border-border-strong hover:bg-surface-subtle';

  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className={triggerClass}>
        {triggerLabel}
      </button>

      {open ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="fixed inset-0 bg-foreground/30 backdrop-blur-[1px]"
            onClick={() => setOpen(false)}
          />
          <div
            role="dialog"
            aria-modal="true"
            aria-label={title}
            className={`relative z-10 w-full ${maxWidthClass} rounded-2xl border border-border bg-surface-card p-6 shadow-xl`}
          >
            <div className="mb-4 flex items-center justify-between gap-3 border-b border-border pb-3">
              <h3 className="text-base font-semibold text-foreground">{title}</h3>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Close"
                className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-border text-muted-foreground transition-colors hover:bg-surface-subtle hover:text-foreground"
              >
                ×
              </button>
            </div>
            {children}
          </div>
        </div>
      ) : null}
    </>
  );
}
