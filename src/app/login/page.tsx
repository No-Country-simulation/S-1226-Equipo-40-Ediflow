/**
 * Purpose: Login page for Ediflow users authenticated through Supabase Auth.
 * Inputs: Optional `next` search parameter specifying the destination after login.
 * Outputs: Centered authentication card containing the email/password login form.
 */

import { Suspense } from "react";
import Link from "next/link";
import { Card } from "@/components/ui/card";
import { Logo } from "@/components/ui/logo";
import { getDictionary } from "@/lib/i18n";
import { getServerLocale } from "@/lib/i18n/server";
import { LoginForm, type LoginFormCopy } from "./login-form";

interface LoginPageProps {
  searchParams: Promise<{ next?: string }>;
}

async function LoginFormWithParams({
  searchParams,
  copy,
}: {
  searchParams: LoginPageProps["searchParams"];
  copy: LoginFormCopy;
}) {
  const { next } = await searchParams;
  return <LoginForm nextPath={next} copy={copy} />;
}

/**
 * Renders the sign-in screen for Ediflow.
 *
 * @param props - Next.js page props containing searchParams.
 * @returns The rendered login page.
 */
export default async function LoginPage({ searchParams }: LoginPageProps) {
  const locale = await getServerLocale();
  const t = getDictionary(locale);

  return (
    <main className="mx-auto flex min-h-[calc(100vh-4rem)] w-full max-w-md flex-col justify-center px-6 py-12">
      <Card className="space-y-6 p-6 sm:p-8">
        <div className="space-y-2 text-center">
          <div className="flex justify-center">
            <Logo label={t.common.appName} />
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">
            {t.login.title}
          </h1>
          <p className="text-sm text-muted-foreground">
            {t.login.subtitle}
          </p>
        </div>

        <Suspense fallback={<LoginForm copy={t.login} />}>
          <LoginFormWithParams searchParams={searchParams} copy={t.login} />
        </Suspense>

        <p className="text-center text-xs text-muted-foreground">
          <Link href="/" className="underline underline-offset-4 hover:text-foreground">
            {t.login.backHome}
          </Link>
        </p>
      </Card>
    </main>
  );
}
