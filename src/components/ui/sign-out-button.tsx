/**
 * Purpose: Client button that signs out the current Supabase Auth user.
 * Inputs: Optional label and className overrides.
 * Outputs: Ends the session and redirects the user to /login.
 */

"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

interface SignOutButtonProps {
  label?: string;
  pendingLabel?: string;
  className?: string;
}

/**
 * Renders a button that signs out the authenticated user via Supabase Auth.
 *
 * @param props - Optional button label, pending label, and className overrides.
 * @returns The sign-out button element.
 */
export function SignOutButton({
  label = "Cerrar sesión",
  pendingLabel = "Saliendo...",
  className = "",
}: SignOutButtonProps) {
  const router = useRouter();
  const [isPending, setIsPending] = useState(false);

  async function handleSignOut() {
    setIsPending(true);
    try {
      const supabase = createClient();
      await supabase.auth.signOut();
      router.replace("/login");
      router.refresh();
    } finally {
      setIsPending(false);
    }
  }

  return (
    <button
      type="button"
      onClick={handleSignOut}
      disabled={isPending}
      className={`inline-flex h-9 items-center justify-center rounded-lg border border-border bg-surface-card px-3.5 text-sm font-medium text-foreground transition-colors hover:border-border-strong hover:bg-surface-subtle disabled:cursor-not-allowed disabled:opacity-60 ${className}`}
    >
      {isPending ? pendingLabel : label}
    </button>
  );
}
