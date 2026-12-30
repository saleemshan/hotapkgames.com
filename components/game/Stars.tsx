interface StarsProps {
  /** Stars to fill, 0-5. Halves allowed. */
  filled: number;
  /** Star edge in px. */
  size?: number;
}

/**
 * Five stars drawn by one CSS-masked element (`.stars` in globals.css).
 * Inline SVG stars cost ~5 nodes per rating, sent twice (HTML + RSC payload).
 */
export function Stars({ filled, size = 14 }: StarsProps) {
  const pct = Math.min(5, Math.max(0, filled)) * 20;
  return (
    <span
      aria-hidden="true"
      className="stars"
      style={{ fontSize: size, "--fill": `${pct}%` } as React.CSSProperties}
    />
  );
}
