/**
 * Purpose: Reusable PageHeader component for consistent page titles and subtitles.
 * Inputs: title, optional description, and optional right-side action slot.
 * Outputs: Structured header layout for module screens.
 */

import type { ReactNode } from 'react';

export interface PageHeaderProps {
  title: string;
  description?: string;
  action?: ReactNode;
}

/**
 * Renders a consistent top header block for Ediflow pages.
 *
 * @param props - Title, optional description, and optional action element.
 * @returns Header section element.
 */
export function PageHeader({ title, description, action }: PageHeaderProps) {
  return (
    <header className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
      <div className="space-y-1">
        <h1 className="text-2xl font-semibold tracking-tight text-foreground">{title}</h1>
        {description ? <p className="text-sm text-muted-foreground">{description}</p> : null}
      </div>
      {action ? <div className="shrink-0">{action}</div> : null}
    </header>
  );
}
