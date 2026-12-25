/**
 * Purpose: Reusable Card container component using Ediflow semantic surface and border tokens.
 * Inputs: Standard HTML div props and optional className.
 * Outputs: Styled card container element compatible with all color palettes.
 */

import type { HTMLAttributes } from 'react';

/**
 * Renders a themed rounded surface card with a subtle border.
 *
 * @param props - HTML div attributes passed to the card container.
 * @returns Styled card div element.
 */
export function Card({ className = '', ...props }: HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={`rounded-2xl border border-border bg-surface-card p-6 transition-colors ${className}`}
      {...props}
    />
  );
}
