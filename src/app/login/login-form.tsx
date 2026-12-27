/**
 * Purpose: Client login form using Supabase Auth email and password sign-in.
 * Inputs: Optional nextPath query destination after successful sign-in.
 * Outputs: Authenticates the user and navigates to the destination route.
 */

"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

interface LoginFormProps {
  nextPath?: string;
}

const DEFAULT_REDIRECT = "/select-property";

function getSafeRedirect(nextPath?: string): string {
  if (!nextPath || !nextPath.startsWith("/") || nextPath.startsWith("//")) {
    return DEFAULT_REDIRECT;
  }
  return nextPath;
}

/**
 * Renders the email/password login form backed by Supabase Auth.
 *
 * @param props - Component props including optional post-login redirect path.
 * @returns The rendered login form.
 */
export function LoginForm({ nextPath }: LoginFormProps) {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMessage(null);
    setIsSubmitting(true);

    try {
      const supabase = createClient();
      const { error } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });

      if (error) {
        setErrorMessage("Correo o contraseña incorrectos.");
        return;
      }

      router.replace(getSafeRedirect(nextPath));
      router.refresh();
    } catch {
      setErrorMessage("No se pudo iniciar sesión. Intenta nuevamente.");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="space-y-1.5">
        <label htmlFor="email" className="block text-sm font-medium text-foreground">
          Correo electrónico
        </label>
        <input
          id="email"
          name="email"
          type="email"
          autoComplete="email"
          required
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          placeholder="usuario@ediflow.com"
          className="h-10 w-full rounded-lg border border-border bg-surface-card px-3 text-sm text-foreground outline-none transition-colors focus:border-primary"
        />
      </div>

      <div className="space-y-1.5">
        <label htmlFor="password" className="block text-sm font-medium text-foreground">
          Contraseña
        </label>
        <input
          id="password"
          name="password"
          type="password"
          autoComplete="current-password"
          required
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          placeholder="••••••••"
          className="h-10 w-full rounded-lg border border-border bg-surface-card px-3 text-sm text-foreground outline-none transition-colors focus:border-primary"
        />
      </div>

      {errorMessage ? (
        <p role="alert" className="rounded-lg border border-border bg-surface-subtle px-3 py-2 text-sm text-foreground">
          {errorMessage}
        </p>
      ) : null}

      <button
        type="submit"
        disabled={isSubmitting}
        className="inline-flex h-10 w-full items-center justify-center rounded-lg bg-primary px-4 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary-hover disabled:cursor-not-allowed disabled:opacity-60"
      >
        {isSubmitting ? "Ingresando..." : "Iniciar sesión"}
      </button>
    </form>
  );
}
