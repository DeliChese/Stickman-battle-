import type { ReactNode } from 'react';

/** Presentation only: balances and prices continue to use the saved `souls` field. */
export function GoldAmount({ children }: { children: ReactNode }) {
  return (
    <span className="gold-amount">
      <svg className="gold-coin" viewBox="0 0 24 24" role="img" aria-label="Xu Vàng">
        <circle cx="12" cy="12" r="10.5" fill="#a86312" />
        <circle cx="12" cy="11" r="9.5" fill="#f6c453" stroke="#ffe6a0" />
        <circle cx="12" cy="11" r="6.8" fill="#dfa329" stroke="#aa7019" />
        <path d="m12 5 4 6-4 6-4-6Z" fill="#ffe6a0" />
      </svg>
      <span>{children}</span>
    </span>
  );
}
