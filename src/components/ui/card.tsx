/**
 * Purpose: Reusable Card container component for consistent surfaces, borders, and spacing.
 * Inputs: Standard HTML div props and optional className.
 * Outputs: Styled card container element.
 */

import type { HTMLAttributes } from 'react';

/**
 * Renders a white rounded surface card with a subtle border and soft shadow.
 *
 * @param props - HTML div attributes passed to the card container.
 * @returns Styled card div element.
 */
export function Card({ className = '', ...props }: HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={`rounded-xl border border-slate-200 bg-white p-6 shadow-sm ${className}`}
      {...props}
    />
  );
}
