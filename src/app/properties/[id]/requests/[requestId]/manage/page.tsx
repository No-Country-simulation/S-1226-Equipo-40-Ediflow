/**
 * Purpose: Render the Request Management & Assignment screen for manager/staff.
 * Inputs: Dynamic route params `id` (property code or UUID) and `requestId`.
 * Outputs: Server-rendered screen with assignment, due_at, status transitions, public/internal notes, and activity history.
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
  REQUEST_STATUS,
  type RequestStatus,
} from '@/lib/constants/requests';
import { getServerLocale } from '@/lib/i18n/server';
import { createClient } from '@/lib/supabase/server';

interface ManageRequestPageProps {
  params: Promise<{ id: string; requestId: string }>;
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

function formatDateTime(iso: string | null, locale: 'es' | 'en'): string {
  if (!iso) return '—';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return new Intl.DateTimeFormat(locale === 'es' ? 'es-ES' : 'en-US', {
    dateStyle: 'short',
    timeStyle: 'short',
  }).format(date);
}

function toDateTimeLocal(iso: string | null): string {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return d.toISOString().slice(0, 16);
}

async function ManageRequestContent({ params }: ManageRequestPageProps) {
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

  const [{ data: request }, commentsRes, eventsRes, roleRes, assigneesRes] = await Promise.all([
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
  ]);

  const actorRole = roleRes.data?.role ?? '';
  const actorContactId = roleRes.data?.contact_id ?? '';
  if (!request || (actorRole !== 'manager' && actorRole !== 'staff')) {
    return (
      <main className="mx-auto max-w-4xl space-y-4 p-6">
        <Link href={`/properties/${segment}/requests`} className="text-sm text-primary hover:underline">
          ← {isEs ? 'Volver a solicitudes' : 'Back to requests'}
        </Link>
        <p className="text-sm text-muted-foreground">
          {isEs ? 'Sin permisos para gestionar esta solicitud.' : 'You do not have permission to manage this request.'}
        </p>
      </main>
    );
  }

  const seenAssignees = new Set<string>();
  const assigneeOptions = (assigneesRes.data ?? []).reduce<
    { id: string; role: string; name: string }[]
  >((acc, row) => {
    if (seenAssignees.has(row.contact_id)) return acc;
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

  const comments = commentsRes.data ?? [];
  const events = eventsRes.data ?? [];

  return (
    <main className="mx-auto max-w-4xl space-y-6 p-6">
      <div className="flex items-center justify-between">
        <Link href={`/properties/${segment}/requests`} className="text-sm text-primary hover:underline">
          ← {isEs ? 'Volver a solicitudes' : 'Back to requests'}
        </Link>
        <Link
          href={`/properties/${segment}/requests/${request.id}`}
          className="text-sm text-muted-foreground hover:text-foreground hover:underline"
        >
          {isEs ? 'Ver detalle' : 'View details'}
        </Link>
      </div>

      <header className="space-y-1">
        <h1 className="text-2xl font-semibold text-foreground">
          {isEs ? 'Gestionar solicitud' : 'Manage request'}: {request.title}
        </h1>
        <p className="text-xs text-muted-foreground">
          {STATUS_LABELS[locale][request.status] ?? request.status}
        </p>
      </header>

      <section className="grid gap-4 rounded-lg border border-border bg-surface-card p-6 sm:grid-cols-2">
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
                <option key={opt.id} value={opt.id}>
                  {opt.name} ({ROLE_LABELS[locale][opt.role] ?? opt.role})
                </option>
              ))}
            </select>
          </label>

          <label className="block space-y-1 text-xs font-medium text-foreground">
            <span>{isEs ? 'Fecha estimada de resolución' : 'Estimated resolution date'}</span>
            <input
              type="datetime-local"
              name="dueAt"
              defaultValue={toDateTimeLocal(request.due_at)}
              className="w-full rounded-lg border border-border bg-surface-card px-3 py-2 text-sm"
            />
          </label>

          <button
            type="submit"
            className="inline-flex h-9 items-center justify-center rounded-lg border border-border bg-surface-card px-3.5 text-xs font-semibold text-foreground hover:bg-surface-subtle"
          >
            {isEs ? 'Guardar asignación y fecha' : 'Save assignment & date'}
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

      <section className="space-y-4 rounded-lg border border-border bg-surface-card p-6">
        <h2 className="text-lg font-medium">
          {isEs ? 'Actualizaciones y notas internas' : 'Updates & internal notes'}
        </h2>
        {comments.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            {isEs ? 'Sin notas aún.' : 'No notes yet.'}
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
                        ? 'Nota interna (solo manager/staff)'
                        : 'Internal note (manager/staff only)'
                      : isEs
                        ? 'Actualización visible para usuarios'
                        : 'Public update'}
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
            placeholder={isEs ? 'Escribe una actualización o nota interna...' : 'Write an update or internal note...'}
            className="w-full rounded-lg border border-border bg-surface-card px-3 py-2 text-sm"
          />
          <div className="flex items-center justify-between gap-3">
            <label className="flex items-center gap-2 text-xs text-foreground">
              <input type="checkbox" name="isInternal" />
              <span>
                {isEs ? 'Nota interna (solo manager/staff)' : 'Internal note (manager/staff only)'}
              </span>
            </label>
            <button
              type="submit"
              className="inline-flex h-9 items-center justify-center rounded-lg bg-primary px-4 text-sm font-semibold text-primary-foreground hover:bg-primary-hover"
            >
              {isEs ? 'Guardar nota' : 'Save note'}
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

export default function ManageRequestPage({ params }: ManageRequestPageProps) {
  return (
    <Suspense fallback={<main className="p-6 text-sm text-muted-foreground">...</main>}>
      <ManageRequestContent params={params} />
    </Suspense>
  );
}
