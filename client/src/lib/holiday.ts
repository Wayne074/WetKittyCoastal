/**
 * Holiday gift note, shown from Nov 1 through Dec 31.
 *
 * Dec 8, 2026: the dated "order by" line was removed because the date had
 * passed. This version has no date.
 */
export function holidayNote(now = new Date()): string | null {
  const month = now.getMonth();
  if (month < 10) return null;
  return "Gifting this season? We've got you covered.";
}
