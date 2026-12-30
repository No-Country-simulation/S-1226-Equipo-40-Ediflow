'use client';

/**
 * Purpose: Interactive workspace for SCR-05 User Roles with search, sorting, bounded scroll, and modal grant form.
 * Inputs: Property id, fetched user_role rows, selector options, and localized labels.
 * Outputs: Clean searchable, sortable, scrollable table with a modal trigger for granting access.
 */

import { useMemo, useState } from 'react';
import { Badge } from '@/components/ui/badge';
import { Card } from '@/components/ui/card';
import { ModalTrigger } from '@/components/ui/modal';
import type { UserRoleStatus } from '@/lib/constants/statuses';
import type { Dictionary } from '@/lib/i18n';
import { GrantAccessForm, UserRoleActions } from './user-roles-forms';

export interface UserRoleListItem {
  id: string;
  contact_name: string;
  role: string;
  unit_label: string;
  status: string;
  is_linked: boolean;
}

interface OptionItem {
  id: string;
  label: string;
}

interface UserRolesWorkspaceProps {
  propertyId: string;
  roles: UserRoleListItem[];
  contactOptions: OptionItem[];
  unitOptions: OptionItem[];
  copy: Dictionary['userRoles'];
  commonCopy: Dictionary['common'];
  formsCopy: Dictionary['forms'];
  roleLabels: Record<string, string>;
  statusLabels: Record<string, string>;
  defaultContactId?: string;
}

type SortKey = 'contact_name' | 'role' | 'unit_label' | 'status' | 'is_linked';

function SortArrow({ active, dir }: { active: boolean; dir: 'asc' | 'desc' }) {
  if (!active) {
    return <span className="ml-1 text-muted-foreground/50">↕</span>;
  }
  return <span className="ml-1 text-foreground">{dir === 'asc' ? '↑' : '↓'}</span>;
}

/**
 * Renders the User Roles table with search, column sorting, bounded scroll, and modal grant form.
 *
 * @param props - Server-fetched user_role items, selector options, and localized copy.
 * @returns Interactive workspace component.
 */
export function UserRolesWorkspace({
  propertyId,
  roles,
  contactOptions,
  unitOptions,
  copy,
  commonCopy,
  formsCopy,
  roleLabels,
  statusLabels,
  defaultContactId,
}: UserRolesWorkspaceProps) {
  const [search, setSearch] = useState('');
  const [sort, setSort] = useState<{ key: SortKey; dir: 'asc' | 'desc' }>({
    key: 'contact_name',
    dir: 'asc',
  });

  const toggleSort = (key: SortKey) => {
    setSort((prev) =>
      prev.key === key ? { key, dir: prev.dir === 'asc' ? 'desc' : 'asc' } : { key, dir: 'asc' },
    );
  };

  const filteredRoles = useMemo(() => {
    const query = search.trim().toLowerCase();
    const list = query
      ? roles.filter(
          (r) =>
            r.contact_name.toLowerCase().includes(query) ||
            (roleLabels[r.role] ?? r.role).toLowerCase().includes(query) ||
            r.unit_label.toLowerCase().includes(query) ||
            (statusLabels[r.status] ?? r.status).toLowerCase().includes(query),
        )
      : [...roles];

    list.sort((a, b) => {
      const mul = sort.dir === 'asc' ? 1 : -1;
      if (sort.key === 'is_linked') {
        return (Number(a.is_linked) - Number(b.is_linked)) * mul;
      }
      return String(a[sort.key]).localeCompare(String(b[sort.key])) * mul;
    });
    return list;
  }, [roles, search, sort, roleLabels, statusLabels]);

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative w-full max-w-sm">
          <svg
            className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted-foreground"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <circle cx="11" cy="11" r="8" />
            <path d="m21 21-4.3-4.3" />
          </svg>
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={commonCopy.searchPlaceholder}
            aria-label={commonCopy.searchPlaceholder}
            className="h-9 w-full rounded-lg border border-border bg-surface-card pr-3 pl-9 text-sm text-foreground outline-none transition-colors placeholder:text-muted-foreground focus:border-primary"
          />
        </div>

        <ModalTrigger
          triggerLabel={`+ ${formsCopy.grantAccess.heading}`}
          title={formsCopy.grantAccess.heading}
          maxWidthClass="max-w-xl"
          defaultOpen={Boolean(defaultContactId)}
        >
          <GrantAccessForm
            propertyId={propertyId}
            contacts={contactOptions}
            units={unitOptions}
            copy={formsCopy.grantAccess}
            roleLabels={roleLabels}
            savingLabel={commonCopy.saving}
            defaultContactId={defaultContactId}
          />
        </ModalTrigger>
      </div>

      {filteredRoles.length === 0 ? (
        <Card className="p-6 text-sm text-muted-foreground">{copy.empty}</Card>
      ) : (
        <Card className="overflow-hidden p-0">
          <div className="max-h-[28rem] overflow-auto">
            <table className="w-full text-left text-sm">
              <thead className="sticky top-0 z-10 border-b border-border bg-surface-subtle text-sm text-foreground">
                <tr>
                  <th className="px-4 py-3 font-semibold">
                    <button
                      type="button"
                      onClick={() => toggleSort('contact_name')}
                      className="font-semibold hover:text-primary"
                    >
                      {copy.contact}
                      <SortArrow active={sort.key === 'contact_name'} dir={sort.dir} />
                    </button>
                  </th>
                  <th className="px-4 py-3 font-semibold">
                    <button
                      type="button"
                      onClick={() => toggleSort('role')}
                      className="font-semibold hover:text-primary"
                    >
                      {copy.role}
                      <SortArrow active={sort.key === 'role'} dir={sort.dir} />
                    </button>
                  </th>
                  <th className="px-4 py-3 font-semibold">
                    <button
                      type="button"
                      onClick={() => toggleSort('unit_label')}
                      className="font-semibold hover:text-primary"
                    >
                      {copy.unit}
                      <SortArrow active={sort.key === 'unit_label'} dir={sort.dir} />
                    </button>
                  </th>
                  <th className="px-4 py-3 font-semibold">
                    <button
                      type="button"
                      onClick={() => toggleSort('status')}
                      className="font-semibold hover:text-primary"
                    >
                      {copy.status}
                      <SortArrow active={sort.key === 'status'} dir={sort.dir} />
                    </button>
                  </th>
                  <th className="px-4 py-3 font-semibold">
                    <button
                      type="button"
                      onClick={() => toggleSort('is_linked')}
                      className="font-semibold hover:text-primary"
                    >
                      {copy.auth}
                      <SortArrow active={sort.key === 'is_linked'} dir={sort.dir} />
                    </button>
                  </th>
                  <th className="px-4 py-3 text-right font-semibold">{commonCopy.actions}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border text-sm">
                {filteredRoles.map((row) => (
                  <tr key={row.id}>
                    <td className="px-4 py-3 text-foreground">{row.contact_name}</td>
                    <td className="px-4 py-3">
                      <Badge variant="neutral">{roleLabels[row.role] ?? row.role}</Badge>
                    </td>
                    <td className="px-4 py-3 text-muted-foreground">{row.unit_label}</td>
                    <td className="px-4 py-3">
                      <Badge variant="neutral">{statusLabels[row.status] ?? row.status}</Badge>
                    </td>
                    <td className="px-4 py-3 text-muted-foreground">
                      {row.is_linked ? copy.linked : copy.pending}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <UserRoleActions
                        propertyId={propertyId}
                        userRoleId={row.id}
                        status={row.status as UserRoleStatus}
                        copy={formsCopy.userRoleActions}
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}
    </div>
  );
}
