'use client';

/**
 * Purpose: Compact header user menu showing the signed-in user's email, property switcher link, and sign-out action.
 * Inputs: User email and localized labels.
 * Outputs: Interactive dropdown button in the top bar.
 */

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';

interface UserMenuProps {
  email: string;
  selectPropertyLabel: string;
  signOutLabel: string;
  signingOutLabel: string;
}

/**
 * Renders a user icon button with a dropdown menu for authenticated users.
 *
 * @param props - Authenticated user's email and localized menu labels.
 * @returns Dropdown menu trigger and panel.
 */
export function UserMenu({
  email,
  selectPropertyLabel,
  signOutLabel,
  signingOutLabel,
}: UserMenuProps) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [isPending, setIsPending] = useState(false);

  async function handleSignOut() {
    setIsPending(true);
    try {
      const supabase = createClient();
      await supabase.auth.signOut();
      setOpen(false);
      router.replace('/login');
      router.refresh();
    } finally {
      setIsPending(false);
    }
  }

  const initial = email.trim().charAt(0).toUpperCase() || 'U';

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
        aria-label={email}
        title={email}
        className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-border bg-primary-soft text-sm font-semibold text-primary-soft-foreground transition-colors hover:border-primary"
      >
        {initial}
      </button>

      {open ? (
        <>
          <div className="fixed inset-0 z-40" onClick={() => setOpen(false)} />
          <div className="absolute right-0 z-50 mt-2 w-60 rounded-xl border border-border bg-surface-card p-2 shadow-lg">
            <div className="border-b border-border px-2.5 py-2">
              <p className="truncate text-xs font-medium text-foreground">{email}</p>
            </div>
            <div className="mt-1 space-y-0.5">
              <Link
                href="/select-property"
                onClick={() => setOpen(false)}
                className="block rounded-lg px-2.5 py-2 text-sm text-foreground transition-colors hover:bg-surface-subtle"
              >
                {selectPropertyLabel}
              </Link>
              <button
                type="button"
                disabled={isPending}
                onClick={handleSignOut}
                className="w-full rounded-lg px-2.5 py-2 text-left text-sm text-foreground transition-colors hover:bg-surface-subtle disabled:opacity-60"
              >
                {isPending ? signingOutLabel : signOutLabel}
              </button>
            </div>
          </div>
        </>
      ) : null}
    </div>
  );
}
