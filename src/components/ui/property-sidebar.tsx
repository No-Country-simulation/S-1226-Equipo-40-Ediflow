'use client';

/**
 * Purpose: Collapsible property sidebar with grouped submenus (icons-only when collapsed, full labels when expanded).
 * Inputs: propertyId and localized labels from Dictionary.
 * Outputs: Responsive sidebar navigation (fixed collapsible rail on desktop, slide-over drawer on mobile).
 */

import { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { SignOutButton } from '@/components/ui/sign-out-button';
import type { Dictionary } from '@/lib/i18n';

interface PropertySidebarProps {
  propertyId: string;
  navLabels: Dictionary['nav'];
  sidebarLabels: Dictionary['sidebar'];
  signOutLabel: string;
  signingOutLabel: string;
}

type GroupKey = 'structure' | 'people';

interface SubMenuItem {
  key: string;
  href: string;
  label: string;
  icon: 'settings' | 'locations' | 'contacts' | 'user-roles';
}

function NavIcon({ name }: { name: 'dashboard' | 'structure' | 'people' | 'switch' | 'back' | SubMenuItem['icon'] }) {
  switch (name) {
    case 'dashboard':
      return (
        <svg className="h-4 w-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <rect x="3" y="3" width="7" height="9" rx="1.5" />
          <rect x="14" y="3" width="7" height="5" rx="1.5" />
          <rect x="14" y="12" width="7" height="9" rx="1.5" />
          <rect x="3" y="16" width="7" height="5" rx="1.5" />
        </svg>
      );
    case 'structure':
    case 'locations':
      return (
        <svg className="h-4 w-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M3 21h18" />
          <path d="M5 21V7l7-4 7 4v14" />
          <path d="M9 21v-4h6v4" />
        </svg>
      );
    case 'settings':
      return (
        <svg className="h-4 w-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <circle cx="12" cy="12" r="3" />
          <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09a1.65 1.65 0 0 0-1-1.51 1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09a1.65 1.65 0 0 0 1.51-1 1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9c0 .66.39 1.26 1 1.51.32.13.66.2 1 .2H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" />
        </svg>
      );
    case 'people':
    case 'contacts':
      return (
        <svg className="h-4 w-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
          <circle cx="9" cy="7" r="4" />
          <path d="M22 21v-2a4 4 0 0 0-3-3.87" />
          <path d="M16 3.13a4 4 0 0 1 0 7.75" />
        </svg>
      );
    case 'user-roles':
      return (
        <svg className="h-4 w-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M12 3l7 4v5c0 4.5-3 7.8-7 9-4-1.2-7-4.5-7-9V7l7-4z" />
          <path d="M9.5 12l1.8 1.8 3.7-3.8" />
        </svg>
      );
    case 'switch':
      return (
        <svg className="h-4 w-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M16 3h5v5" />
          <path d="M4 20 21 3" />
          <path d="M21 16v5h-5" />
          <path d="M15 15l6 6" />
          <path d="M4 4l5 5" />
        </svg>
      );
    case 'back':
      return (
        <svg className="h-4 w-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M19 12H5" />
          <path d="M12 19l-7-7 7-7" />
        </svg>
      );
  }
}

/**
 * Renders the single collapsible sidebar with submenus for a property workspace.
 *
 * @param props - Property id and localized navigation/sidebar strings.
 * @returns Desktop collapsible sidebar and mobile drawer toggle.
 */
export function PropertySidebar({
  propertyId,
  navLabels,
  sidebarLabels,
  signOutLabel,
  signingOutLabel,
}: PropertySidebarProps) {
  const pathname = usePathname();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [openGroups, setOpenGroups] = useState<Record<GroupKey, boolean>>({
    structure: true,
    people: true,
  });

  const base = `/properties/${propertyId}`;
  const groups: { key: GroupKey; label: string; icon: 'structure' | 'people'; items: SubMenuItem[] }[] = [
    {
      key: 'structure',
      label: sidebarLabels.groups.structure,
      icon: 'structure',
      items: [
        { key: 'settings', href: `${base}/settings`, label: navLabels.settings, icon: 'settings' },
        { key: 'locations', href: `${base}/locations`, label: navLabels.locations, icon: 'locations' },
      ],
    },
    {
      key: 'people',
      label: sidebarLabels.groups.people,
      icon: 'people',
      items: [
        { key: 'contacts', href: `${base}/contacts`, label: navLabels.contacts, icon: 'contacts' },
        { key: 'user-roles', href: `${base}/user-roles`, label: navLabels.userRoles, icon: 'user-roles' },
        { key: 'guests', href: `${base}/guests`, label: navLabels.guests, icon: 'contacts' },
        { key: 'entries', href: `${base}/entries`, label: navLabels.entries, icon: 'user-roles' },
        { key: 'requests', href: `${base}/requests`, label: navLabels.requests, icon: 'settings' },
      ],
    },
  ];

  const toggleGroup = (key: GroupKey) => {
    setOpenGroups((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const linkClass = (active: boolean) =>
    `flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm font-medium transition-colors ${
      active
        ? 'bg-primary text-primary-foreground'
        : 'text-foreground hover:bg-surface-subtle'
    } ${collapsed ? 'justify-center' : ''}`;

  const sidebarContent = (
    <div className="flex h-full flex-col justify-between gap-4 p-3">
      <div className="space-y-4">
        <div className="border-b border-border pb-3">
          <Link
            href="/select-property"
            title={sidebarLabels.switchProperty}
            onClick={() => setMobileOpen(false)}
            className={`flex items-center gap-2.5 rounded-lg border border-border bg-surface-subtle/60 px-2.5 py-2 text-xs font-semibold text-foreground transition-colors hover:border-primary hover:bg-primary-soft hover:text-primary-soft-foreground ${
              collapsed ? 'justify-center px-0' : ''
            }`}
          >
            <NavIcon name="switch" />
            {!collapsed ? <span className="truncate">{sidebarLabels.switchProperty}</span> : null}
          </Link>
        </div>

        <nav className="space-y-2">
          <Link
            href={base}
            title={sidebarLabels.dashboard}
            onClick={() => setMobileOpen(false)}
            className={linkClass(pathname === base)}
          >
            <NavIcon name="dashboard" />
            {!collapsed ? <span>{sidebarLabels.dashboard}</span> : null}
          </Link>

          {groups.map((group) => {
            const isOpen = openGroups[group.key];
            return (
              <div key={group.key} className="space-y-1 pt-2">
                {collapsed ? (
                  <div className="my-1 border-t border-border" />
                ) : (
                  <button
                    type="button"
                    onClick={() => toggleGroup(group.key)}
                    className="flex w-full items-center justify-between rounded-md px-2.5 py-1 text-xs font-semibold uppercase tracking-wide text-muted-foreground transition-colors hover:text-foreground"
                  >
                    <span className="flex items-center gap-2">
                      <NavIcon name={group.icon} />
                      <span>{group.label}</span>
                    </span>
                    <svg
                      className={`h-3.5 w-3.5 transition-transform ${isOpen ? 'rotate-180' : ''}`}
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      aria-hidden="true"
                    >
                      <path d="M6 9l6 6 6-6" />
                    </svg>
                  </button>
                )}

                {collapsed || isOpen ? (
                  <div className={`space-y-0.5 ${collapsed ? '' : 'pl-2'}`}>
                    {group.items.map((item) => (
                      <Link
                        key={item.key}
                        href={item.href}
                        title={item.label}
                        onClick={() => setMobileOpen(false)}
                        className={linkClass(pathname.startsWith(item.href))}
                      >
                        <NavIcon name={item.icon} />
                        {!collapsed ? <span className="truncate">{item.label}</span> : null}
                      </Link>
                    ))}
                  </div>
                ) : null}
              </div>
            );
          })}
        </nav>
      </div>

      <div className={`border-t border-border pt-3 ${collapsed ? 'flex justify-center' : ''}`}>
        {collapsed ? (
          <Link
            href="/select-property"
            title={signOutLabel}
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-border text-muted-foreground hover:bg-surface-subtle hover:text-foreground"
          >
            <NavIcon name="back" />
          </Link>
        ) : (
          <SignOutButton
            label={signOutLabel}
            pendingLabel={signingOutLabel}
            className="w-full justify-center"
          />
        )}
      </div>
    </div>
  );

  return (
    <>
      <div className="border-b border-border bg-surface-card px-4 py-2 lg:hidden">
        <button
          type="button"
          onClick={() => setMobileOpen(true)}
          aria-label={sidebarLabels.openMenu}
          className="inline-flex h-9 items-center gap-2 rounded-lg border border-border px-3 text-sm font-medium text-foreground"
        >
          <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M3 6h18M3 12h18M3 18h18" />
          </svg>
          <span>{sidebarLabels.openMenu}</span>
        </button>
      </div>

      {mobileOpen ? (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-foreground/20 backdrop-blur-[1px]"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative z-10 flex w-64 flex-col border-r border-border bg-surface-card shadow-lg">
            <div className="flex justify-end px-3 pt-3">
              <button
                type="button"
                onClick={() => setMobileOpen(false)}
                aria-label={sidebarLabels.closeMenu}
                className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-border text-muted-foreground hover:text-foreground"
              >
                ×
              </button>
            </div>
            <div className="flex-1 overflow-y-auto">{sidebarContent}</div>
          </aside>
        </div>
      ) : null}

      <aside
        className={`relative hidden shrink-0 border-r border-border bg-surface-card transition-[width] duration-200 lg:block ${
          collapsed ? 'w-16' : 'w-60'
        }`}
      >
        <div className="sticky top-16 h-[calc(100vh-4rem)] overflow-y-auto">
          {sidebarContent}
        </div>
        <button
          type="button"
          onClick={() => setCollapsed((prev) => !prev)}
          title={collapsed ? sidebarLabels.expand : sidebarLabels.collapse}
          aria-label={collapsed ? sidebarLabels.expand : sidebarLabels.collapse}
          className="fixed top-1/2 z-30 inline-flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-full border border-border bg-surface-card text-muted-foreground shadow-sm transition-all hover:border-primary hover:text-foreground"
          style={{ left: collapsed ? 'calc(4rem - 0.875rem)' : 'calc(15rem - 0.875rem)' }}
        >
          <svg className="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            {collapsed ? <path d="M9 18l6-6-6-6" /> : <path d="M15 18l-6-6 6-6" />}
          </svg>
        </button>
      </aside>
    </>
  );
}
