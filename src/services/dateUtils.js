/**
 * Local-date safe ISO formatting and arithmetic utilities (YYYY-MM-DD).
 * Avoids UTC midnight shifts across timezones.
 */

export function parseISODate(dateStr) {
  if (!dateStr || typeof dateStr !== 'string') return null;
  const parts = dateStr.split('-').map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) return null;
  const [y, m, d] = parts;
  const dt = new Date(y, m - 1, d);
  if (dt.getFullYear() !== y || dt.getMonth() !== m - 1 || dt.getDate() !== d) {
    return null;
  }
  return dt;
}

export function formatISODate(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function todayISO() {
  return formatISODate(new Date());
}

export function addDaysISO(dateStr, deltaDays) {
  const base = parseISODate(dateStr) || new Date();
  const next = new Date(base.getFullYear(), base.getMonth(), base.getDate() + deltaDays);
  return formatISODate(next);
}

export function diffDaysISO(startStr, endStr) {
  const a = parseISODate(startStr);
  const b = parseISODate(endStr);
  if (!a || !b) return 0;
  const msPerDay = 24 * 60 * 60 * 1000;
  return Math.round((b.getTime() - a.getTime()) / msPerDay);
}

export function enumerateNights(checkInStr, checkOutStr) {
  const nights = diffDaysISO(checkInStr, checkOutStr);
  if (nights <= 0) return [];
  const dates = [];
  for (let i = 0; i < nights; i += 1) {
    dates.push(addDaysISO(checkInStr, i));
  }
  return dates;
}

export function getUpcomingWeekendRange(baseStr = todayISO()) {
  const base = parseISODate(baseStr) || new Date();
  const day = base.getDay(); // 0 Sun .. 6 Sat
  // Next Friday (or today if Friday)
  const daysToFriday = (5 - day + 7) % 7;
  const checkIn = addDaysISO(baseStr, daysToFriday === 0 ? 0 : daysToFriday);
  const checkOut = addDaysISO(checkIn, 2);
  return { checkIn, checkOut };
}

export function formatDisplayDate(dateStr) {
  const d = parseISODate(dateStr);
  if (!d) return dateStr || '—';
  return d.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

export function formatINR(amount) {
  const num = Number(amount || 0);
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(num);
}
