/**
 * Purpose: Render the Request Detail screen (SCR-03) with comments and activity history.
 * Inputs: Dynamic route params `id` (property code or UUID) and `requestId`.
 * Outputs: Server-rendered detail view scoped by Row Level Security.
 */

import { Suspense } from 'react';
import Link from 'next/link';
import { connection } from 'next/server';
import { listRequestComments } from '@/features/requests/queries';
import {
  addRequestCommentAction,
  assignRequestAction,
  changeRequestStatusAction,
} from '@/features/requests/server-actions';
import { resolveProperty } from '@/features/properties/resolve-property';
import {
  ALLOWED_REQUEST_TRANSITIONS,
  canActorResolveRequest,
  REQUEST_ATTACHMENTS_BUCKET,
  REQUEST_STATUS,
  type RequestStatus,
} from '@/lib/constants/requests';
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

const ROLE_LABELS: Record<'es' | 'en', Record<string, string>> = {
  es: { manager: 'Administrador', staff: 'Personal', provider: 'Proveedor' },
  en: { manager: 'Manager', staff: 'Staff', provider: 'Provider' },
};

const EVENT_LABELS: Record<'es' | 'en', Record<string, string>> = {
  es: {
    request_created: 'Solicitud creada',
    request_assigned: 'Responsable asignado',
    request_status_changed: 'Estado actualizado',
    request_comment_added: 'Comentario agregado',
    request_closed: 'Solicitud cerrada',
  },
  en: {
    request_created: 'Request created',
    request_assigned: 'Assignee updated',
    request_status_changed: 'Status updated',
    request_comment_added: 'Comment added',
    request_closed: 'Request closed',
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

  const {
    data: { user },
  } = await supabase.auth.getUser();

  const [{ data: request }, commentsRes, eventsRes, roleRes, assigneesRes, attachmentsRes] =
    await Promise.all([
    supabase
      .from('request')
      .select('*')
      .eq('id', requestId)
      .eq('property_id', propertyId)
      .maybeSingle(),
    listRequestComments(supabase, requestId),
    supabase
      .from('activity_event')
      .select('id, event_type, created_at')
      .eq('property_id', propertyId)
      .eq('ref_type', 'request')
      .eq('ref_id', requestId)
      .order('created_at', { ascending: false }),
    user
      ? supabase
          .from('user_role')
          .select('contact_id, role')
          .eq('property_id', propertyId)
          .eq('user_id', user.id)
          .eq('status', 'active')
          .limit(1)
          .maybeSingle()
      : Promise.resolve({ data: null }),
    supabase
      .from('contact_relationship')
      .select('contact_id, role, contact ( display_name )')
      .eq('property_id', propertyId)
      .in('role', ['manager', 'staff', 'provider'])
      .is('valid_to', null),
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

  const actorRole = roleRes.data?.role ?? '';
  const actorContactId = roleRes.data?.contact_id ?? '';
  const canManage = actorRole === 'manager' || actorRole === 'staff';
  const canPostInternal = canManage;
  const comments = commentsRes.data ?? [];
  const events = eventsRes.data ?? [];
  const rawAttachments = attachmentsRes.data ?? [];
  const attachmentUrls = await Promise.all(
    rawAttachments.map(async (att) => {
      const { data } = await supabase.storage
        .from(REQUEST_ATTACHMENTS_BUCKET)
        .createSignedUrl(att.storage_path, 3600);
      return {
        id: att.id,
        url: data?.signedUrl ?? null,
        createdAt: att.created_at,
      };
    }),
  );

  const seenAssignees = new Set<string>();
  const assigneeOptions = (assigneesRes.data ?? []).reduce<
    { id: string; role: string; name: string }[]
  >((acc, row) => {
    if (seenAssignees.has(row.contact_id)) {
      return acc;
    }
    seenAssignees.add(row.contact_id);
    const contactRel = row.contact as { display_name: string } | null;
    acc.push({
      id: row.contact_id,
      role: row.role,
      name: contactRel?.display_name ?? row.contact_id,
    });
    return acc;
  }, []);

  const currentStatus = request.status as RequestStatus;
  const nextStatuses = ALLOWED_REQUEST_TRANSITIONS[currentStatus].filter((target) => {
    if (target === REQUEST_STATUS.CLOSED_RESOLVED) {
      return canActorResolveRequest(actorRole, actorContactId, request.assigned_to);
    }
    return true;
  });

  return (
    <main className="mx-auto max-w-4xl space-y-6 p-6">
      <div>
        <Link href={`/properties/${segment}/requests`} className="text-sm text-primary hover:underline">
          ← {isEs ? 'Volver a solicitudes' : 'Back to requests'}
        </Link>
      </div>

      <section className="space-y-3 rounded-lg border border-border bg-surface-card p-6">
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
                      className="h-24 w-24 object-cover"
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

      {canManage ? (
        <section
          id="assign"
          className="grid gap-4 rounded-lg border border-border bg-surface-card p-6 sm:grid-cols-2"
        >
          <form action={assignRequestAction} className="space-y-3">
            <input type="hidden" name="propertySegment" value={segment} />
            <input type="hidden" name="requestId" value={request.id} />
            <input type="hidden" name="unitId" value={request.unit_id ?? ''} />
            <label className="block space-y-1 text-xs font-medium text-foreground">
              <span>{isEs ? 'Responsable asignado' : 'Assigned to'}</span>
              <select
                name="assignedTo"
                defaultValue={request.assigned_to ?? ''}
                className="w-full rounded-lg border border-border bg-surface-card px-3 py-2 text-sm"
              >
                <option value="">{isEs ? 'Sin asignar' : 'Unassigned'}</option>
                {assigneeOptions.map((opt) => (
                  <option key={`${opt.id}-${opt.role}`} value={opt.id}>
                    {opt.name} ({ROLE_LABELS[locale][opt.role] ?? opt.role})
                  </option>
                ))}
              </select>
            </label>
            <button
              type="submit"
              className="inline-flex h-9 items-center justify-center rounded-lg border border-border bg-surface-card px-3.5 text-xs font-semibold text-foreground hover:bg-surface-subtle"
            >
              {isEs ? 'Guardar asignación' : 'Save assignment'}
            </button>
          </form>

          {nextStatuses.length > 0 ? (
            <form action={changeRequestStatusAction} className="space-y-3">
              <input type="hidden" name="propertySegment" value={segment} />
              <input type="hidden" name="requestId" value={request.id} />
              <input type="hidden" name="unitId" value={request.unit_id ?? ''} />
              <input type="hidden" name="currentStatus" value={request.status} />
              <input type="hidden" name="assignedTo" value={request.assigned_to ?? ''} />
              <label className="block space-y-1 text-xs font-medium text-foreground">
                <span>{isEs ? 'Cambiar estado' : 'Change status'}</span>
                <select
                  name="nextStatus"
                  defaultValue={nextStatuses[0]}
                  className="w-full rounded-lg border border-border bg-surface-card px-3 py-2 text-sm"
                >
                  {nextStatuses.map((st) => (
                    <option key={st} value={st}>
                      {STATUS_LABELS[locale][st] ?? st}
                    </option>
                  ))}
                </select>
              </label>
              <button
                type="submit"
                className="inline-flex h-9 items-center justify-center rounded-lg bg-primary px-3.5 text-xs font-semibold text-primary-foreground hover:bg-primary-hover"
              >
                {isEs ? 'Actualizar estado' : 'Update status'}
              </button>
            </form>
          ) : null}
        </section>
      ) : null}

      <section className="space-y-4 rounded-lg border border-border bg-surface-card p-6">
        <h2 className="text-lg font-medium">{isEs ? 'Comentarios y notas' : 'Comments & notes'}</h2>

        {comments.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            {isEs ? 'Sin comentarios aún.' : 'No comments yet.'}
          </p>
        ) : (
          <ul className="space-y-3">
            {comments.map((comment) => (
              <li
                key={comment.id}
                className={`rounded-lg border p-3 text-sm ${
                  comment.isInternal
                    ? 'border-amber-200 bg-amber-50/70'
                    : 'border-border bg-surface-subtle/50'
                }`}
              >
                <div className="mb-1 flex items-center justify-between text-xs text-muted-foreground">
                  <span className="font-medium">
                    {comment.isInternal
                      ? isEs
                        ? 'Nota interna'
                        : 'Internal note'
                      : isEs
                        ? 'Comentario público'
                        : 'Public comment'}
                  </span>
                  <span>{formatDateTime(comment.createdAt, locale)}</span>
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

          <div className="flex items-center justify-between gap-3">
            {canPostInternal ? (
              <label className="flex items-center gap-2 text-xs text-foreground">
                <input type="checkbox" name="isInternal" />
                <span>
                  {isEs ? 'Nota interna (solo manager/staff)' : 'Internal note (manager/staff only)'}
                </span>
              </label>
            ) : (
              <span />
            )}

            <button
              type="submit"
              className="inline-flex h-9 items-center justify-center rounded-lg bg-primary px-4 text-sm font-semibold text-primary-foreground hover:bg-primary-hover"
            >
              {isEs ? 'Enviar' : 'Send'}
            </button>
          </div>
        </form>
      </section>

      <section className="space-y-3 rounded-lg border border-border bg-surface-card p-6">
        <h2 className="text-lg font-medium">{isEs ? 'Historial de actividad' : 'Activity history'}</h2>
        {events.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            {isEs ? 'Sin eventos registrados.' : 'No activity recorded.'}
          </p>
        ) : (
          <ul className="divide-y divide-border text-sm">
            {events.map((ev) => (
              <li key={ev.id} className="flex items-center justify-between py-2">
                <span className="text-xs font-medium text-foreground">
                  {EVENT_LABELS[locale][ev.event_type] ?? ev.event_type}
                </span>
                <span className="text-xs text-muted-foreground">
                  {formatDateTime(ev.created_at, locale)}
                </span>
              </li>
            ))}
          </ul>
        )}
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
