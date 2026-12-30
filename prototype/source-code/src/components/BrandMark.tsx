import React from 'react';

/** Museum doorway with a sail and a sun. Decorative: the museum name is always written beside it. */
export function BrandMark({ className = 'w-9 h-9' }: { className?: string }) {
  return (
    <svg viewBox="0 0 40 40" className={className} aria-hidden="true" focusable="false">
      <path d="M4 38V18a16 16 0 0 1 32 0v20z" fill="#f4c9bb" />
      <circle cx="26" cy="15" r="4" fill="#e8604a" />
      <path d="M18 26V9q8 8 6 17z" fill="#fff" />
      <path d="M17 26 10 26 17 12z" fill="#e8604a" />
      <path d="M4 28q8-3 16 0t16 0v10H4z" fill="#084650" />
    </svg>
  );
}
