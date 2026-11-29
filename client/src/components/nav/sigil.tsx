/** Ordo's mark: a four-pointed star inside a double ring, drawn in the current color. */
export function NavSigil({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" aria-hidden="true" className={className} fill="none">
      <circle cx="16" cy="16" r="14.5" stroke="currentColor" strokeWidth="1.5" />
      <circle cx="16" cy="16" r="11.5" stroke="currentColor" strokeWidth="0.75" />
      <path
        d="M16 5.5 18 14 26.5 16 18 18 16 26.5 14 18 5.5 16 14 14Z"
        fill="currentColor"
        fillOpacity="0.9"
      />
      <circle cx="16" cy="16" r="1.6" fill="var(--background, #f5f2f8)" />
    </svg>
  );
}
