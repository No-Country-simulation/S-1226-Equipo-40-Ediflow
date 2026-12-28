/**
 * Purpose: Shared layout for all routes under /properties/[id] providing the single collapsible sidebar.
 * Inputs: Dynamic route parameter id (property id) and child route content.
 * Outputs: Two-column responsive shell with PropertySidebar on the left and page content on the right.
 */

import { Suspense, type ReactNode } from 'react';
import { PropertySidebar } from '@/components/ui/property-sidebar';
import { getDictionary } from '@/lib/i18n';
import { getServerLocale } from '@/lib/i18n/server';

interface PropertyLayoutProps {
  params: Promise<{ id: string }>;
  children: ReactNode;
}

async function SidebarLoader({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const locale = await getServerLocale();
  const t = getDictionary(locale);

  return (
    <PropertySidebar
      propertyId={encodeURIComponent(id)}
      navLabels={t.nav}
      sidebarLabels={t.sidebar}
      signOutLabel={t.common.signOut}
      signingOutLabel={t.common.signingOut}
    />
  );
}

/**
 * Property workspace layout wrapping Trunk and future operational routes.
 *
 * @param props - Route params containing property id and child nodes.
 * @returns Responsive workspace shell with a single collapsible sidebar.
 */
export default function PropertyLayout({ params, children }: PropertyLayoutProps) {
  return (
    <div className="flex min-h-[calc(100vh-4rem)] flex-col lg:flex-row">
      <Suspense fallback={<aside className="hidden w-60 shrink-0 border-r border-border bg-surface-card lg:block" />}>
        <SidebarLoader params={params} />
      </Suspense>
      <div className="min-w-0 flex-1">{children}</div>
    </div>
  );
}
