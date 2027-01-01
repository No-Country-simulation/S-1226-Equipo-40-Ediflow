/**
 * Purpose: Render the clean Request Detail screen (SCR-03) identical for all users.
 * Inputs: Dynamic route params `id` (property code or UUID) and `requestId`.
 * Outputs: Request info, description, attached photos, and public comments only.
 */

import { Suspense } from 'react';
import Link from 'next/link';
import { connection } from 'next/server';
import { listRequestComments } from '@/features/requests/queries';
import { addRequestCommentAction } from '@/features/requests/server-actions';
import { resolveProperty } from '@/features/properties/resolve-property';
import { REQUEST_ATTACHMENTS_BUCKET } from '@/lib/constants/requests';
import { getServerLocale } from '@/lib/i18n/server';
import { createClient } from '@/lib/supabase/server';

interface RequestDetailPageProps {
  params: Promise<{ id: string; requestId: string }>;
}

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

function formatDateTime(iso: string | null, locale: 'es' | 'en'): string {
  if (!iso) return '—';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return new Intl.DateTimeFormat(locale === 'es' ? 'es-ES' : 'en-US', {
    dateStyle: 'short',
    timeStyle: 'short',
  }).format(date);
}

async function RequestDetailContent({ params }: RequestDetailPageProps) {
  await connection();
  const { id: segment, requestId } = await params;
  const locale = await getServerLocale();
  const isEs = locale === 'es';
  const supabase = await createClient();

  const propertyRes = await resolveProperty(supabase, segment);
  if (propertyRes.error || !propertyRes.data) {
    return (
      <main className="p-6 text-sm text-red-600">
        {isEs ? 'Propiedad no encontrada.' : 'Property not found.'}
      </main>
    );
  }
  const propertyId = propertyRes.data.id;

  const [{ data: request }, commentsRes, attachmentsRes] = await Promise.all([
    supabase
      .from('request')
      .select('*')
      .eq('id', requestId)
      .eq('property_id', propertyId)
      .maybeSingle(),
    listRequestComments(supabase, requestId),
    supabase
      .from('request_attachment')
      .select('id, storage_path, created_at')
      .eq('property_id', propertyId)
      .eq('request_id', requestId)
      .order('created_at', { ascending: true }),
  ]);

  if (!request) {
    return (
      <main className="mx-auto max-w-4xl space-y-4 p-6">
        <Link href={`/properties/${segment}/requests`} className="text-sm text-primary hover:underline">
          ← {isEs ? 'Volver a solicitudes' : 'Back to requests'}
        </Link>
        <p className="text-sm text-muted-foreground">
          {isEs ? 'Solicitud no encontrada o sin acceso.' : 'Request not found or inaccessible.'}
        </p>
      </main>
    );
  }

  // Only public comments are shown in the shared detail view.
  const publicComments = (commentsRes.data ?? []).filter((c) => !c.isInternal);
  const rawAttachments = attachmentsRes.data ?? [];
  const attachmentUrls = await Promise.all(
    rawAttachments.map(async (att) => {
      const { data } = await supabase.storage
        .from(REQUEST_ATTACHMENTS_BUCKET)
        .createSignedUrl(att.storage_path, 3600);
      return {
        id: att.id,
        url: data?.signedUrl ?? null,
      };
    }),
  );

  return (
    <main className="mx-auto max-w-4xl space-y-6 p-6">
      <div>
        <Link href={`/properties/${segment}/requests`} className="text-sm text-primary hover:underline">
          ← {isEs ? 'Volver a solicitudes' : 'Back to requests'}
        </Link>
      </div>

      <section className="space-y-4 rounded-lg border border-border bg-surface-card p-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h1 className="text-2xl font-semibold text-foreground">{request.title}</h1>
            <p className="text-xs text-muted-foreground">
              {TYPE_LABELS[locale][request.req_type] ?? request.req_type} ·{' '}
              {CATEGORY_LABELS[locale][request.category] ?? request.category} ·{' '}
              {PRIORITY_LABELS[locale][request.priority] ?? request.priority}
            </p>
          </div>
          <span className="rounded-full border border-border bg-surface-subtle px-3 py-1 text-xs font-medium">
            {STATUS_LABELS[locale][request.status] ?? request.status}
          </span>
        </div>

        <p className="whitespace-pre-wrap text-sm text-foreground">{request.description}</p>

        {attachmentUrls.length > 0 ? (
          <div className="space-y-2 border-t border-border pt-4">
            <h2 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              {isEs ? 'Fotografías adjuntas' : 'Attached photos'}
            </h2>
            <div className="flex flex-wrap gap-3">
              {attachmentUrls.map((att) =>
                att.url ? (
                  <a
                    key={att.id}
                    href={att.url}
                    target="_blank"
                    rel="noreferrer"
                    className="block overflow-hidden rounded-lg border border-border hover:border-primary"
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={att.url}
                      alt={isEs ? 'Adjunto de solicitud' : 'Request attachment'}
                      className="h-28 w-28 object-cover"
                    />
                  </a>
                ) : null,
              )}
            </div>
          </div>
        ) : null}

        <dl className="grid grid-cols-2 gap-3 border-t border-border pt-4 text-xs text-muted-foreground sm:grid-cols-3">
          <div>
            <dt className="font-semibold text-foreground">{isEs ? 'Creada' : 'Created'}</dt>
            <dd>{formatDateTime(request.created_at, locale)}</dd>
          </div>
          <div>
            <dt className="font-semibold text-foreground">
              {isEs ? 'Resolución est.' : 'Est. resolution'}
            </dt>
            <dd>{formatDateTime(request.due_at, locale)}</dd>
          </div>
          {request.cancel_reason ? (
            <div>
              <dt className="font-semibold text-foreground">
                {isEs ? 'Motivo cancelación' : 'Cancellation reason'}
              </dt>
              <dd>{request.cancel_reason}</dd>
            </div>
          ) : null}
        </dl>
      </section>

      <section className="space-y-4 rounded-lg border border-border bg-surface-card p-6">
        <h2 className="text-lg font-medium">
          {isEs ? 'Actualizaciones y comentarios' : 'Updates & comments'}
        </h2>

        {publicComments.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            {isEs ? 'Sin comentarios aún.' : 'No comments yet.'}
          </p>
        ) : (
          <ul className="space-y-3">
            {publicComments.map((comment) => (
              <li
                key={comment.id}
                className="rounded-lg border border-border bg-surface-subtle/50 p-3 text-sm"
              >
                <div className="mb-1 text-right text-xs text-muted-foreground">
                  {formatDateTime(comment.createdAt, locale)}
                </div>
                <p className="whitespace-pre-wrap text-foreground">{comment.body}</p>
              </li>
            ))}
          </ul>
        )}

        <form action={addRequestCommentAction} className="space-y-3 border-t border-border pt-4">
          <input type="hidden" name="propertySegment" value={segment} />
          <input type="hidden" name="requestId" value={request.id} />
          <input type="hidden" name="unitId" value={request.unit_id ?? ''} />
          <textarea
            name="body"
            required
            rows={2}
            placeholder={isEs ? 'Escribe un comentario...' : 'Write a comment...'}
            className="w-full rounded-lg border border-border bg-surface-card px-3 py-2 text-sm"
          />
          <div className="flex justify-end">
            <button
              type="submit"
              className="inline-flex h-9 items-center justify-center rounded-lg bg-primary px-4 text-sm font-semibold text-primary-foreground hover:bg-primary-hover"
            >
              {isEs ? 'Enviar' : 'Send'}
            </button>
          </div>
        </form>
      </section>
    </main>
  );
}

export default function RequestDetailPage({ params }: RequestDetailPageProps) {
  return (
    <Suspense fallback={<main className="p-6 text-sm text-muted-foreground">...</main>}>
      <RequestDetailContent params={params} />
    </Suspense>
  );
}
