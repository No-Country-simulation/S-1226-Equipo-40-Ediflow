/**
 * Purpose: Reusable Ediflow brand logo component so swapping the final logo asset updates the entire app.
 * Inputs: Optional showWordmark flag, app label, and className.
 * Outputs: Styled brand mark with optional text wordmark.
 */

export interface LogoProps {
  label?: string;
  showWordmark?: boolean;
  className?: string;
}

/**
 * Renders the Ediflow logo mark and optional wordmark.
 * Replace the SVG mark with an <Image src="/images/logo.svg" ... /> once the final logo is chosen.
 *
 * @param props - Display options for the brand logo.
 * @returns The logo element.
 */
export function Logo({ label = 'Ediflow', showWordmark = true, className = '' }: LogoProps) {
  return (
    <span className={`inline-flex items-center gap-2.5 ${className}`}>
      <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary text-primary-foreground shadow-xs">
        <svg
          width="18"
          height="18"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="M4 21h16" />
          <path d="M6 21V7a1 1 0 0 1 1-1h6a1 1 0 0 1 1 1v14" />
          <path d="M14 11h3a1 1 0 0 1 1 1v9" />
          <path d="M9 10h2" />
          <path d="M9 14h2" />
          <path d="M9 18h2" />
        </svg>
      </span>
      {showWordmark ? (
        <span className="text-base font-bold tracking-tight text-foreground">{label}</span>
      ) : null}
    </span>
  );
}
