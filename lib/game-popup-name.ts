/** Short brand label from primaryKeyword, e.g. "pkr365 game" → "PKR365 Game". */
export function formatGamePopupName(
  primaryKeyword: string | undefined,
  fallback: string,
): string {
  const raw = primaryKeyword?.trim();
  if (!raw) return fallback;
  return raw
    .split(/\s+/)
    .map((w) =>
      /[0-9]/.test(w)
        ? w.toUpperCase()
        : w.charAt(0).toUpperCase() + w.slice(1),
    )
    .join(" ");
}
