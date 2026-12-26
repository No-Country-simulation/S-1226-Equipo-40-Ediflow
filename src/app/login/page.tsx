/**
 * Purpose: Login page for Ediflow users authenticated through Supabase Auth.
 * Inputs: Optional `next` search parameter specifying the destination after login.
 * Outputs: Centered authentication card containing the email/password login form.
 */

import { Suspense } from "react";
import Link from "next/link";
import { Card } from "@/components/ui/card";
import { Logo } from "@/components/ui/logo";
import { DEFAULT_LOCALE, getDictionary } from "@/lib/i18n";
import { LoginForm } from "./login-form";

interface LoginPageProps {
  searchParams: Promise<{ next?: string }>;
}

async function LoginFormWithParams({ searchParams }: LoginPageProps) {
  const { next } = await searchParams;
  return <LoginForm nextPath={next} />;
}

/**
 * Renders the sign-in screen for Ediflow.
 *
 * @param props - Next.js page props containing searchParams.
 * @returns The rendered login page.
 */
export default function LoginPage({ searchParams }: LoginPageProps) {
  const t = getDictionary(DEFAULT_LOCALE);

  return (
    <main className="mx-auto flex min-h-[calc(100vh-4rem)] w-full max-w-md flex-col justify-center px-6 py-12">
      <Card className="space-y-6 p-6 sm:p-8">
        <div className="space-y-2 text-center">
          <div className="flex justify-center">
            <Logo label={t.common.appName} />
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">
            Iniciar sesión
          </h1>
          <p className="text-sm text-muted-foreground">
            Ingresa con tu correo y contraseña para acceder a tus propiedades.
          </p>
        </div>

        <Suspense fallback={<LoginForm />}>
          <LoginFormWithParams searchParams={searchParams} />
        </Suspense>

        <p className="text-center text-xs text-muted-foreground">
          <Link href="/" className="underline underline-offset-4 hover:text-foreground">
            Volver al inicio
          </Link>
        </p>
      </Card>
    </main>
  );
}
