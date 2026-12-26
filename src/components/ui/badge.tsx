/**
 * Purpose: Reusable Badge component for displaying semantic statuses and labels across all themes.
 * Inputs: Badge variant ('neutral' | 'info' | 'accent' | 'success' | 'warning' | 'danger') and children.
 * Outputs: Styled pill span element.
 */

import type { HTMLAttributes } from 'react';

export type BadgeVariant = 'neutral' | 'info' | 'accent' | 'success' | 'warning' | 'danger';

const VARIANT_CLASSES: Record<BadgeVariant, string> = {
  neutral: 'bg-surface-subtle text-muted-foreground border-border',
  info: 'bg-primary-soft text-primary-soft-foreground border-transparent',
  accent: 'bg-accent-soft text-accent-soft-foreground border-transparent',
  success: 'bg-success-soft text-success-soft-foreground border-transparent',
  warning: 'bg-warning-soft text-warning-soft-foreground border-transparent',
  danger: 'bg-error-soft text-error-soft-foreground border-transparent',
};

export interface BadgeProps extends HTMLAttributes<HTMLSpanElement> {
  variant?: BadgeVariant;
}

/**
 * Renders a compact status badge using Ediflow semantic theme colors.
 *
 * @param props - Badge variant and standard span props.
 * @returns Styled badge span element.
 */
export function Badge({ variant = 'neutral', className = '', ...props }: BadgeProps) {
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium ${VARIANT_CLASSES[variant]} ${className}`}
      {...props}
    />
  );
}
