/**
 * Purpose: Landing page presenting Ediflow with the Stitch design system layout and theme tokens.
 * Inputs: Default locale dictionary and /images/landing-hero.png asset.
 * Outputs: Corporate home screen with hero section, feature cards, and footer.
 */

import Image from 'next/image';
import Link from 'next/link';
import { Card } from '@/components/ui/card';
import { Logo } from '@/components/ui/logo';
import { DEFAULT_LOCALE, getDictionary } from '@/lib/i18n';

interface FeatureItem {
  title: string;
  description: string;
  tone: 'primary' | 'accent';
}

const FEATURES: FeatureItem[] = [
  {
    title: 'Información centralizada',
    description:
      'Consulta residentes, contactos, accesos e incidentes de cada unidad en una sola ficha ordenada.',
    tone: 'primary',
  },
  {
    title: 'Trazabilidad',
    description:
      'Historial cronológico de cada ingreso, entrega, reserva, mudanza o solicitud con fecha y responsable.',
    tone: 'primary',
  },
  {
    title: 'Control de ingresos',
    description:
      'Autorización ágil de visitantes, códigos QR temporales, deliveries y correspondencia desde portería.',
    tone: 'primary',
  },
  {
    title: 'Reservas sin cruces',
    description:
      'Agenda clara de espacios comunes y ventanas de mudanza con validación automática de disponibilidad.',
    tone: 'accent',
  },
];

/**
 * Ediflow home page serving as a clean entry point to the application.
 *
 * @returns The rendered landing page.
 */
export default function HomePage() {
  const t = getDictionary(DEFAULT_LOCALE);

  return (
    <div className="flex min-h-[calc(100vh-4rem)] flex-col">
      <main className="mx-auto w-full max-w-6xl flex-1 px-6 py-12 sm:py-16">
        <section className="grid items-center gap-10 lg:grid-cols-12">
          <div className="space-y-6 lg:col-span-6">
            <h1 className="text-4xl leading-tight font-bold tracking-tight text-foreground sm:text-[44px]">
              {t.home.title}
            </h1>
            <p className="max-w-xl text-base leading-relaxed text-muted-foreground">
              {t.home.subtitle}
            </p>
            <div className="flex flex-wrap items-center gap-3 pt-1">
              <Link
                href="/select-property"
                className="inline-flex h-11 items-center justify-center gap-2 rounded-lg bg-primary px-6 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary-hover"
              >
                <span>{t.home.openApp}</span>
                <span aria-hidden="true">-&gt;</span>
              </Link>
              <a
                href="#beneficios"
                className="inline-flex h-11 items-center justify-center rounded-lg border border-border bg-surface-card px-5 text-sm font-semibold text-foreground transition-colors hover:border-border-strong hover:bg-surface-subtle"
              >
                Ver beneficios
              </a>
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="overflow-hidden rounded-2xl border border-border bg-surface-card p-2">
              <Image
                src="/images/landing-hero.png"
                alt="Lobby moderno de edificio residencial"
                width={960}
                height={720}
                priority
                className="aspect-[4/3] w-full rounded-xl object-cover"
              />
            </div>
          </div>
        </section>

        <section id="beneficios" className="mt-20 space-y-6">
          <div className="space-y-1.5">
            <h2 className="text-2xl font-bold tracking-tight text-foreground">
              Diseñado para la operación diaria
            </h2>
            <p className="max-w-2xl text-sm text-muted-foreground">
              Cada acción queda registrada por unidad y edificio para que administración, portería y
              residentes trabajen con la misma información.
            </p>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {FEATURES.map((feature) => (
              <Card key={feature.title} className="space-y-3 p-5 hover:border-border-strong">
                <div
                  className={`inline-flex h-10 w-10 items-center justify-center rounded-xl ${
                    feature.tone === 'accent'
                      ? 'bg-accent-soft text-accent-soft-foreground'
                      : 'bg-primary-soft text-primary-soft-foreground'
                  }`}
                >
                  <span className="h-2.5 w-2.5 rounded-full bg-current" aria-hidden="true" />
                </div>
                <h3 className="text-base font-semibold text-foreground">{feature.title}</h3>
                <p className="text-sm leading-relaxed text-muted-foreground">
                  {feature.description}
                </p>
              </Card>
            ))}
          </div>
        </section>
      </main>

      <footer className="border-t border-border bg-surface-card">
        <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-2 px-6 py-5 text-xs text-muted-foreground sm:flex-row sm:items-center">
          <div className="flex items-center gap-2">
            <Logo label={t.common.appName} className="scale-90" />
            <span>· {t.common.appTagline}</span>
          </div>
          <span>{t.home.demoNote}</span>
        </div>
      </footer>
    </div>
  );
}
