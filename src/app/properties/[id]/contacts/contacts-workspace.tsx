'use client';

/**
 * Purpose: Tabbed workspace for SCR-04 Contacts separating Directory and Relationships with search, sorting, and modal forms.
 * Inputs: Property id, fetched contacts/relationships/options, and localized labels.
 * Outputs: Interactive tabbed table view with client-side search, column sorting, and modal creation triggers.
 */

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { Badge } from '@/components/ui/badge';
import { Card } from '@/components/ui/card';
import { ModalTrigger } from '@/components/ui/modal';
import type { Dictionary } from '@/lib/i18n';
import {
  CreateContactForm,
  DeactivateContactButton,
  EditContactForm,
  EndRelationshipButton,
  StartRelationshipForm,
} from './contacts-forms';

export interface ContactListItem {
  id: string;
  code: string;
  first_name?: string | null;
  last_name?: string | null;
  display_name: string;
  type: string;
  doc_type?: string | null;
  doc_num?: string | null;
  phone?: string | null;
  email?: string | null;
  is_active: boolean;
  roles: string[];
}

export interface RelationshipListItem {
  id: string;
  contact_id: string;
  contact_name: string;
  role: string;
  ref_type: string;
  scope_label: string;
  valid_from: string;
  valid_to: string | null;
  is_active: boolean;
}

interface OptionItem {
  id: string;
  label: string;
}

interface ContactsWorkspaceProps {
  propertyId: string;
  contacts: ContactListItem[];
  relationships: RelationshipListItem[];
  contactOptions: OptionItem[];
  unitOptions: OptionItem[];
  copy: Dictionary['contacts'];
  commonCopy: Dictionary['common'];
  formsCopy: Dictionary['forms'];
  roleLabels: Record<string, string>;
  contactTypeLabels: Record<string, string>;
}

type TabKey = 'directory' | 'relationships';
type ContactSortKey = 'code' | 'display_name' | 'type' | 'is_active';
type RelSortKey = 'contact_name' | 'role' | 'scope_label' | 'valid_from';

function SortArrow({ active, dir }: { active: boolean; dir: 'asc' | 'desc' }) {
  if (!active) {
    return <span className="ml-1 text-muted-foreground/50">↕</span>;
  }
  return <span className="ml-1 text-foreground">{dir === 'asc' ? '↑' : '↓'}</span>;
}

/**
 * Renders the tabbed Contacts directory and Relationships view with search, sort, and modals.
 *
 * @param props - Server-fetched lists, selector options, and localized copy.
 * @returns Interactive workspace component.
 */
export function ContactsWorkspace({
  propertyId,
  contacts,
  relationships,
  contactOptions,
  unitOptions,
  copy,
  commonCopy,
  formsCopy,
  roleLabels,
  contactTypeLabels,
}: ContactsWorkspaceProps) {
  const [tab, setTab] = useState<TabKey>('directory');
  const [search, setSearch] = useState('');
  const [contactSort, setContactSort] = useState<{ key: ContactSortKey; dir: 'asc' | 'desc' }>({
    key: 'display_name',
    dir: 'asc',
  });
  const [relSort, setRelSort] = useState<{ key: RelSortKey; dir: 'asc' | 'desc' }>({
    key: 'valid_from',
    dir: 'desc',
  });

  const toggleContactSort = (key: ContactSortKey) => {
    setContactSort((prev) =>
      prev.key === key ? { key, dir: prev.dir === 'asc' ? 'desc' : 'asc' } : { key, dir: 'asc' },
    );
  };

  const toggleRelSort = (key: RelSortKey) => {
    setRelSort((prev) =>
      prev.key === key ? { key, dir: prev.dir === 'asc' ? 'desc' : 'asc' } : { key, dir: 'asc' },
    );
  };

  const filteredContacts = useMemo(() => {
    const query = search.trim().toLowerCase();
    const list = query
      ? contacts.filter(
          (c) =>
            c.display_name.toLowerCase().includes(query) ||
            c.code.toLowerCase().includes(query) ||
            c.roles.some((r) => (roleLabels[r] ?? r).toLowerCase().includes(query)),
        )
      : [...contacts];

    list.sort((a, b) => {
      const mul = contactSort.dir === 'asc' ? 1 : -1;
      if (contactSort.key === 'is_active') {
        return (Number(a.is_active) - Number(b.is_active)) * mul;
      }
      return String(a[contactSort.key]).localeCompare(String(b[contactSort.key])) * mul;
    });
    return list;
  }, [contacts, search, contactSort, roleLabels]);

  const filteredRelationships = useMemo(() => {
    const query = search.trim().toLowerCase();
    const list = query
      ? relationships.filter(
          (r) =>
            r.contact_name.toLowerCase().includes(query) ||
            (roleLabels[r.role] ?? r.role).toLowerCase().includes(query) ||
            r.scope_label.toLowerCase().includes(query),
        )
      : [...relationships];

    list.sort((a, b) => {
      const mul = relSort.dir === 'asc' ? 1 : -1;
      return String(a[relSort.key]).localeCompare(String(b[relSort.key])) * mul;
    });
    return list;
  }, [relationships, search, relSort, roleLabels]);

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 border-b border-border pb-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => {
              setTab('directory');
              setSearch('');
            }}
            className={`inline-flex h-9 items-center gap-2 rounded-lg px-3.5 text-sm font-medium transition-colors ${
              tab === 'directory'
                ? 'bg-primary text-primary-foreground'
                : 'border border-border bg-surface-card text-foreground hover:bg-surface-subtle'
            }`}
          >
            <span>{copy.directoryTitle}</span>
            <span className="text-xs opacity-80">({contacts.length})</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setTab('relationships');
              setSearch('');
            }}
            className={`inline-flex h-9 items-center gap-2 rounded-lg px-3.5 text-sm font-medium transition-colors ${
              tab === 'relationships'
                ? 'bg-primary text-primary-foreground'
                : 'border border-border bg-surface-card text-foreground hover:bg-surface-subtle'
            }`}
          >
            <span>{copy.relationshipsTitle}</span>
            <span className="text-xs opacity-80">({relationships.length})</span>
          </button>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          {tab === 'directory' ? (
            <ModalTrigger
              triggerLabel={`+ ${formsCopy.contact.heading}`}
              title={formsCopy.contact.heading}
              maxWidthClass="max-w-2xl"
            >
              <CreateContactForm
                propertyId={propertyId}
                copy={formsCopy.contact}
                savingLabel={commonCopy.saving}
              />
            </ModalTrigger>
          ) : (
            <ModalTrigger
              triggerLabel={`+ ${formsCopy.relationship.heading}`}
              title={formsCopy.relationship.heading}
              maxWidthClass="max-w-xl"
            >
              <StartRelationshipForm
                propertyId={propertyId}
                contacts={contactOptions}
                units={unitOptions}
                copy={formsCopy.relationship}
                roleLabels={roleLabels}
                savingLabel={commonCopy.saving}
              />
            </ModalTrigger>
          )}
        </div>
      </div>

      <div className="flex items-center justify-between gap-3">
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
      </div>

      {tab === 'directory' ? (
        filteredContacts.length === 0 ? (
          <Card className="p-6 text-sm text-muted-foreground">{copy.directoryEmpty}</Card>
        ) : (
          <Card className="overflow-x-auto p-0">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-border bg-surface-subtle text-sm text-foreground">
                <tr>
                  <th className="px-4 py-3 font-semibold">
                    <button type="button" onClick={() => toggleContactSort('code')} className="font-semibold hover:text-primary">
                      {copy.code}
                      <SortArrow active={contactSort.key === 'code'} dir={contactSort.dir} />
                    </button>
                  </th>
                  <th className="px-4 py-3 font-semibold">
                    <button type="button" onClick={() => toggleContactSort('display_name')} className="font-semibold hover:text-primary">
                      {copy.name}
                      <SortArrow active={contactSort.key === 'display_name'} dir={contactSort.dir} />
                    </button>
                  </th>
                  <th className="px-4 py-3 font-semibold">
                    <button type="button" onClick={() => toggleContactSort('type')} className="font-semibold hover:text-primary">
                      {copy.type}
                      <SortArrow active={contactSort.key === 'type'} dir={contactSort.dir} />
                    </button>
                  </th>
                  <th className="px-4 py-3 font-semibold">{copy.roles}</th>
                  <th className="px-4 py-3 font-semibold">
                    <button type="button" onClick={() => toggleContactSort('is_active')} className="font-semibold hover:text-primary">
                      {copy.status}
                      <SortArrow active={contactSort.key === 'is_active'} dir={contactSort.dir} />
                    </button>
                  </th>
                  <th className="px-4 py-3 text-right font-semibold">{commonCopy.actions}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border text-sm">
                {filteredContacts.map((contact) => (
                  <tr key={contact.id}>
                    <td className="px-4 py-3 text-muted-foreground">{contact.code}</td>
                    <td className="px-4 py-3 text-foreground">{contact.display_name}</td>
                    <td className="px-4 py-3 text-muted-foreground">
                      {contactTypeLabels[contact.type] ?? contact.type}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex flex-wrap gap-1">
                        {contact.roles.length > 0 ? (
                          contact.roles.map((role) => (
                            <Badge key={role} variant="neutral">
                              {roleLabels[role] ?? role}
                            </Badge>
                          ))
                        ) : (
                          <span className="text-sm text-muted-foreground">—</span>
                        )}
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <Badge variant="neutral">
                        {contact.is_active ? commonCopy.active : commonCopy.inactive}
                      </Badge>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex items-center justify-end gap-1.5">
                        <ModalTrigger
                          triggerLabel="✎"
                          title={contact.display_name}
                          variant="secondary"
                          maxWidthClass="max-w-xl"
                        >
                          <EditContactForm
                            propertyId={propertyId}
                            contact={contact}
                            copy={formsCopy.contact}
                            savingLabel={commonCopy.saving}
                          />
                        </ModalTrigger>
                        <Link
                          href={`/properties/${propertyId}/user-roles?contactId=${encodeURIComponent(contact.id)}`}
                          title="User roles"
                          aria-label="User roles"
                          className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-border bg-surface-card text-muted-foreground transition-colors hover:border-primary hover:text-foreground"
                        >
                          <svg
                            className="h-4 w-4"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="1.8"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            aria-hidden="true"
                          >
                            <path d="M12 3l7 4v5c0 4.5-3 7.8-7 9-4-1.2-7-4.5-7-9V7l7-4z" />
                            <path d="M9.5 12l1.8 1.8 3.7-3.8" />
                          </svg>
                        </Link>
                        {contact.is_active ? (
                          <DeactivateContactButton
                            propertyId={propertyId}
                            contactId={contact.id}
                            label={commonCopy.deactivate}
                          />
                        ) : (
                          <span className="text-sm text-muted-foreground">—</span>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Card>
        )
      ) : filteredRelationships.length === 0 ? (
        <Card className="p-6 text-sm text-muted-foreground">{copy.relationshipsEmpty}</Card>
      ) : (
        <Card className="overflow-x-auto p-0">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-border bg-surface-subtle text-sm text-foreground">
              <tr>
                <th className="px-4 py-3 font-semibold">
                  <button type="button" onClick={() => toggleRelSort('contact_name')} className="font-semibold hover:text-primary">
                    {copy.contact}
                    <SortArrow active={relSort.key === 'contact_name'} dir={relSort.dir} />
                  </button>
                </th>
                <th className="px-4 py-3 font-semibold">
                  <button type="button" onClick={() => toggleRelSort('role')} className="font-semibold hover:text-primary">
                    {copy.role}
                    <SortArrow active={relSort.key === 'role'} dir={relSort.dir} />
                  </button>
                </th>
                <th className="px-4 py-3 font-semibold">
                  <button type="button" onClick={() => toggleRelSort('scope_label')} className="font-semibold hover:text-primary">
                    {copy.scope}
                    <SortArrow active={relSort.key === 'scope_label'} dir={relSort.dir} />
                  </button>
                </th>
                <th className="px-4 py-3 font-semibold">
                  <button type="button" onClick={() => toggleRelSort('valid_from')} className="font-semibold hover:text-primary">
                    {copy.validity}
                    <SortArrow active={relSort.key === 'valid_from'} dir={relSort.dir} />
                  </button>
                </th>
                <th className="px-4 py-3 text-right font-semibold">{commonCopy.actions}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border text-sm">
              {filteredRelationships.map((rel) => (
                <tr key={rel.id}>
                  <td className="px-4 py-3 text-foreground">{rel.contact_name}</td>
                  <td className="px-4 py-3">
                    <Badge variant="neutral">{roleLabels[rel.role] ?? rel.role}</Badge>
                  </td>
                  <td className="px-4 py-3 text-muted-foreground">{rel.scope_label}</td>
                  <td className="px-4 py-3 text-muted-foreground">
                    {rel.valid_from} → {rel.valid_to ?? copy.inEffect}
                  </td>
                  <td className="px-4 py-3 text-right">
                    {rel.is_active && rel.valid_to === null ? (
                      <EndRelationshipButton
                        propertyId={propertyId}
                        relationshipId={rel.id}
                        label={formsCopy.relationship.end}
                      />
                    ) : (
                      <span className="text-sm font-semibold text-foreground">{copy.closed}</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      )}
    </div>
  );
}
