/**
 * Purpose: Reusable Badge component for displaying semantic statuses and labels.
 * Inputs: Badge variant ('neutral' | 'info' | 'success' | 'warning' | 'danger') and children.
 * Outputs: Styled pill span element.
 */

import type { HTMLAttributes } from 'react';

export type BadgeVariant = 'neutral' | 'info' | 'success' | 'warning' | 'danger';

const VARIANT_CLASSES: Record<BadgeVariant, string> = {
  neutral: 'bg-slate-100 text-slate-700 ring-slate-200',
  info: 'bg-indigo-50 text-indigo-700 ring-indigo-200',
  success: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
  warning: 'bg-amber-50 text-amber-700 ring-amber-200',
  danger: 'bg-red-50 text-red-700 ring-red-200',
};

export interface BadgeProps extends HTMLAttributes<HTMLSpanElement> {
  variant?: BadgeVariant;
}

/**
 * Renders a compact status badge using Ediflow semantic colors.
 *
 * @param props - Badge variant and standard span props.
 * @returns Styled badge span element.
 */
export function Badge({ variant = 'neutral', className = '', ...props }: BadgeProps) {
  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset ${VARIANT_CLASSES[variant]} ${className}`}
      {...props}
    />
  );
}
