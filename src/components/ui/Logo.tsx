/** Original placeholder mark (lotus + flame). Replace with the temple's approved logo later. */
export function Logo({ className = "h-12 w-12", label }: { className?: string; label: string }) {
  return (
    <svg viewBox="0 0 64 64" className={className} role="img" aria-label={label}>
      <circle cx="32" cy="32" r="30" fill="#6b1d2a" stroke="#b8892b" strokeWidth="2" />
      <g fill="none" stroke="#e7cf94" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <path d="M32 46c-9-3-14-9-15-16 6 1 11 4 15 10 4-6 9-9 15-10-1 7-6 13-15 16z" />
        <path d="M32 42c-4-3-6-8-6-13 3 2 5 5 6 8 1-3 3-6 6-8 0 5-2 10-6 13z" />
      </g>
      <path d="M32 12c3 4 5 6 5 10a5 5 0 0 1-10 0c0-4 2-6 5-10z" fill="#d9b35c" />
    </svg>
  );
}
