/**
 * Purpose: Render the Requests and Incidents list screen (SCR-01) for a property.
 * Inputs: Dynamic route parameter `id` (property code or UUID).
 * Outputs: Server-rendered page displaying scoped requests and limited general summaries.
 */

import { Suspense } from 'react';
import Link from 'next/link';
import { connection } from 'next/server';
import { listGeneralRequestSummaries, listRequests } from '@/features/requests/queries';
import { CreateRequestModal } from '@/features/requests/components/create-request-modal';
import { EditRequestModal } from '@/features/requests/components/edit-request-modal';
import { resolveProperty } from '@/features/properties/resolve-property';
import { REQUEST_CATEGORY_CONFIG } from '@/lib/constants/requests';
import { getDictionary } from '@/lib/i18n';
import { getServerLocale } from '@/lib/i18n/server';
import { createClient } from '@/lib/supabase/server';

interface RequestsPageProps {
  params: Promise<{ id: string }>;
}

const STATUS_LABELS: Record<'es' | 'en', Record<string, string>> = {
  es: {
    open: 'Abierta',
    in_progress: 'En progreso',
    closed_resolved: 'Cerrada (resuelta)',
    closed_derived: 'Cerrada (derivada)',
    cancelled: 'Cancelada',
  },
  en: {
    open: 'Open',
    in_progress: 'In progress',
    closed_resolved: 'Closed (resolved)',
    closed_derived: 'Closed (derived)',
    cancelled: 'Cancelled',
  },
};

const TYPE_LABELS: Record<'es' | 'en', Record<string, string>> = {
  es: { request: 'Solicitud', incident: 'Incidente' },
  en: { request: 'Request', incident: 'Incident' },
};

const PRIORITY_LABELS: Record<'es' | 'en', Record<string, string>> = {
  es: { low: 'Baja', medium: 'Media', high: 'Alta', urgent: 'Urgente' },
  en: { low: 'Low', medium: 'Medium', high: 'High', urgent: 'Urgent' },
};

const CATEGORY_LABELS: Record<'es' | 'en', Record<string, string>> = {
  es: {
    maintenance: 'Mantenimiento',
    utilities: 'Servicios básicos',
    coexistence: 'Convivencia',
    cleaning: 'Limpieza',
    security: 'Seguridad',
    general: 'General',
    other: 'Otros',
  },
  en: {
    maintenance: 'Maintenance',
    utilities: 'Utilities',
    coexistence: 'Coexistence',
    cleaning: 'Cleaning',
    security: 'Security',
    general: 'General',
    other: 'Other',
  },
};

const PRIORITY_BADGE: Record<string, string> = {
  urgent: 'bg-red-100 text-red-700 border-red-200',
  high: 'bg-amber-100 text-amber-800 border-amber-200',
  medium: 'bg-blue-100 text-blue-700 border-blue-200',
  low: 'bg-zinc-100 text-zinc-700 border-zinc-200',
};

const STATUS_BADGE: Record<string, string> = {
  open: 'bg-sky-100 text-sky-700 border-sky-200',
  in_progress: 'bg-amber-100 text-amber-800 border-amber-200',
  closed_resolved: 'bg-emerald-100 text-emerald-700 border-emerald-200',
  closed_derived: 'bg-purple-100 text-purple-700 border-purple-200',
  cancelled: 'bg-zinc-100 text-zinc-600 border-zinc-200',
};

function formatDateTime(iso: string | null, locale: 'es' | 'en'): string {
  if (!iso) return '—';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return new Intl.DateTimeFormat(locale === 'es' ? 'es-ES' : 'en-US', {
    dateStyle: 'short',
    timeStyle: 'short',
  }).format(date);
}

/**
 * Loads and renders the requests list and limited general summary inside Suspense.
 * @param props - Route params containing the property code or UUID.
 * @returns Requests list content.
 */
async function RequestsContent({ params }: RequestsPageProps) {
  await connection();
  const { id: segment } = await params;
  const locale = await getServerLocale();
  const dict = getDictionary(locale);
  const supabase = await createClient();

  const propertyRes = await resolveProperty(supabase, segment);
  if (propertyRes.error || !propertyRes.data) {
    return (
      <main className="p-6">
        <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          {dict.requests.loadError}
        </div>
      </main>
    );
  }

  const propertyId = propertyRes.data.id;
  const [requestsResult, generalResult, unitsRes, areasRes, categoriesRes, subcategoriesRes] =
    await Promise.all([
      listRequests(supabase, propertyId),
      listGeneralRequestSummaries(supabase, propertyId),
      supabase
        .from('private_unit')
        .select('id, name')
        .eq('property_id', propertyId)
        .eq('is_active', true)
        .order('name', { ascending: true }),
      supabase
        .from('common_area')
        .select('id, name')
        .eq('property_id', propertyId)
        .eq('is_active', true)
        .order('name', { ascending: true }),
      supabase
        .from('config_option')
        .select('code, name')
        .eq('property_id', propertyId)
        .eq('category', REQUEST_CATEGORY_CONFIG)
        .eq('is_active', true)
        .order('sort_order', { ascending: true }),
      supabase
        .from('config_option')
        .select('code, name')
        .eq('property_id', propertyId)
        .eq('category', 'request_subcategory')
        .eq('is_active', true)
        .order('sort_order', { ascending: true }),
    ]);

  const requests = requestsResult.data ?? [];
  const generalSummaries = generalResult.data ?? [];
  const units = unitsRes.data ?? [];
  const areas = areasRes.data ?? [];
  const categories = categoriesRes.data ?? [];
  const subcategories = subcategoriesRes.data ?? [];

  return (
    <main className="mx-auto max-w-5xl space-y-6 p-6">
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-2xl font-semibold">{dict.requests.title}</h1>
          <p className="text-sm text-muted-foreground">{dict.requests.subtitle}</p>
        </div>
        <CreateRequestModal
          propertySegment={segment}
          units={units}
          areas={areas}
          categories={categories}
          subcategories={subcategories}
          locale={locale}
        />
      </header>

      <section className="space-y-3">
        <h2 className="text-lg font-medium">{dict.requests.visibleTitle}</h2>
        {requestsResult.error ? (
          <p className="text-sm text-red-600">{requestsResult.error}</p>
        ) : requests.length === 0 ? (
          <p className="text-sm text-muted-foreground">{dict.requests.empty}</p>
        ) : (
          <div className="overflow-x-auto rounded-lg border border-border bg-surface-card">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-border bg-surface-subtle text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                <tr>
                  <th className="px-4 py-3">{locale === 'es' ? 'Solicitud / Incidente' : 'Request / Incident'}</th>
                  <th className="px-4 py-3">{locale === 'es' ? 'Categoría' : 'Category'}</th>
                  <th className="px-4 py-3">{locale === 'es' ? 'Prioridad' : 'Priority'}</th>
                  <th className="px-4 py-3">{locale === 'es' ? 'Estado' : 'Status'}</th>
                  <th className="px-4 py-3">{locale === 'es' ? 'Fecha y hora' : 'Date & time'}</th>
                  <th className="px-4 py-3">{locale === 'es' ? 'Resolución est.' : 'Est. resolution'}</th>
                  <th className="px-4 py-3">{locale === 'es' ? 'Acciones' : 'Actions'}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {requests.map((item) => (
                  <tr key={item.id} className="hover:bg-surface-subtle/50">
                    <td className="px-4 py-3">
                      <Link
                        href={`/properties/${segment}/requests/${item.id}`}
                        className="font-medium text-foreground hover:text-primary hover:underline"
                      >
                        {item.title}
                      </Link>
                      <p className="text-xs text-muted-foreground">
                        {TYPE_LABELS[locale][item.reqType] ?? item.reqType}
                      </p>
                    </td>
                    <td className="px-4 py-3 text-muted-foreground">
                      <p>{CATEGORY_LABELS[locale][item.category] ?? item.category}</p>
                      {item.subcategory ? (
                        <p className="text-xs text-muted-foreground">{item.subcategory}</p>
                      ) : null}
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`inline-flex rounded-full border px-2.5 py-0.5 text-xs font-medium ${
                          PRIORITY_BADGE[item.priority] ?? 'bg-zinc-100 text-zinc-700 border-zinc-200'
                        }`}
                      >
                        {PRIORITY_LABELS[locale][item.priority] ?? item.priority}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`inline-flex rounded-full border px-2.5 py-0.5 text-xs font-medium ${
                          STATUS_BADGE[item.status] ?? 'bg-zinc-100 text-zinc-700 border-zinc-200'
                        }`}
                      >
                        {STATUS_LABELS[locale][item.status] ?? item.status}
                      </span>
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-xs text-muted-foreground">
                      {formatDateTime(item.createdAt, locale)}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-xs text-muted-foreground">
                      {formatDateTime(item.dueAt, locale)}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3">
                      {item.status === 'open' ? (
                        <EditRequestModal
                          propertySegment={segment}
                          item={item}
                          categories={categories}
                          subcategories={subcategories}
                          locale={locale}
                        />
                      ) : (
                        <span className="text-xs text-muted-foreground">—</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className="space-y-3">
        <h2 className="text-lg font-medium">{dict.requests.generalTitle}</h2>
        {generalSummaries.length === 0 ? (
          <p className="text-sm text-muted-foreground">{dict.requests.generalEmpty}</p>
        ) : (
          <div className="overflow-x-auto rounded-lg border border-border bg-surface-card">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-border bg-surface-subtle text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                <tr>
                  <th className="px-4 py-3">{locale === 'es' ? 'Reporte' : 'Report'}</th>
                  <th className="px-4 py-3">{locale === 'es' ? 'Categoría' : 'Category'}</th>
                  <th className="px-4 py-3">{locale === 'es' ? 'Estado' : 'Status'}</th>
                  <th className="px-4 py-3">{locale === 'es' ? 'Fecha y hora' : 'Date & time'}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {generalSummaries.map((item) => (
                  <tr key={item.id ?? item.title} className="hover:bg-surface-subtle/50">
                    <td className="px-4 py-3">
                      <p className="font-medium text-foreground">{item.title}</p>
                      <p className="text-xs text-muted-foreground">
                        {item.reqType ? (TYPE_LABELS[locale][item.reqType] ?? item.reqType) : ''}
                      </p>
                    </td>
                    <td className="px-4 py-3 text-muted-foreground">
                      {item.category ? (CATEGORY_LABELS[locale][item.category] ?? item.category) : '—'}
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`inline-flex rounded-full border px-2.5 py-0.5 text-xs font-medium ${
                          item.status
                            ? (STATUS_BADGE[item.status] ?? 'bg-zinc-100 text-zinc-700 border-zinc-200')
                            : 'bg-zinc-100 text-zinc-700 border-zinc-200'
                        }`}
                      >
                        {item.status ? (STATUS_LABELS[locale][item.status] ?? item.status) : '—'}
                      </span>
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-xs text-muted-foreground">
                      {formatDateTime(item.createdAt, locale)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </main>
  );
}

export default function RequestsPage({ params }: RequestsPageProps) {
  return (
    <Suspense fallback={<main className="p-6 text-sm text-muted-foreground">...</main>}>
      <RequestsContent params={params} />
    </Suspense>
  );
}
