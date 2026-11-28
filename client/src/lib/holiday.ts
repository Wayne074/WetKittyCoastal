/**
 * Christmas order-by date, from the shop's own stated 5–12 business days to
 * make and ship. Conservative: 12 business days (Mon–Fri) before Dec 24.
 * For 2026 that is Tuesday, December 8.
 */
function orderByDate(year: number) {
  const date = new Date(year, 11, 24);
  let businessDays = 0;
  while (businessDays < 12) {
    date.setDate(date.getDate() - 1);
    const day = date.getDay();
    if (day !== 0 && day !== 6) businessDays += 1;
  }
  // An order placed that day starts its 12 business days the next morning,
  // so the 12th lands on Dec 24 at the latest.
  return date;
}

/** Short note shown from Nov 1 until Dec 24, or null outside that window. */
export function holidayNote(now = new Date()): string | null {
  const year = now.getFullYear();
  const month = now.getMonth();
  if (month < 10 || (month === 11 && now.getDate() > 24)) return null;
  const by = orderByDate(year);
  const label = by.toLocaleDateString("en-US", {
    weekday: "long",
    month: "long",
    day: "numeric",
  });
  if (now <= new Date(year, by.getMonth(), by.getDate(), 23, 59, 59)) {
    return `Christmas gifts: everything is made to order and takes about 5–12 business days to make and ship. For the best chance of delivery by December 24, order by ${label}.`;
  }
  return "Christmas gifts: everything is made to order and takes about 5–12 business days to make and ship, so orders placed now may arrive after Christmas.";
}
