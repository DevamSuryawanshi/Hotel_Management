import { diffDaysISO, parseISODate, todayISO } from './dateUtils.js';

/**
 * Indian Hospitality Peak & Gazetted Holiday calendar (MM-DD).
 * Used by HolidayPricingStrategy (h_d = 1.5).
 */
const HOLIDAY_MMDD = new Set([
  '01-01', // New Year's Day
  '01-26', // Republic Day
  '03-14', // Holi Window
  '08-15', // Independence Day
  '10-02', // Gandhi Jayanti
  '10-20', // Festive Dussehra / Diwali Window
  '11-01', // Festive Long Weekend
  '12-24', // Christmas Eve
  '12-25', // Christmas Day
  '12-31', // New Year's Eve
]);

export function isHolidayDate(dateStr) {
  if (!dateStr || dateStr.length < 10) return false;
  const mmdd = dateStr.slice(5, 10);
  if (HOLIDAY_MMDD.has(mmdd)) return true;
  const dt = parseISODate(dateStr);
  if (!dt) return false;
  // Also mark 15th of next festive months? Keep strictly explicit dates so pricing is transparent & deterministic.
  return false;
}

/**
 * Assignment 2 Decorator / Strategy Pricing Formula:
 * Price = BasePrice * s_d (surge) * o_d (1.2 if >80% booked) * u_d (1.15 if <=7 days) * h_d (1.5 holiday)
 */
export function calculateDynamicPrice(inventoryRow, basePrice, referenceDate = todayISO()) {
  const base = Number(basePrice || 0);
  const totalCount = Math.max(1, Number(inventoryRow.totalCount || 1));
  const booked = Number(inventoryRow.bookedCount || 0) + Number(inventoryRow.reservedCount || 0);
  const bookedRatio = booked / totalCount;

  const s_d = Number(inventoryRow.surgeFactor || 1.0);
  const o_d = bookedRatio > 0.8 ? 1.2 : 1.0;

  const daysOut = diffDaysISO(referenceDate, inventoryRow.date);
  const u_d = daysOut >= 0 && daysOut <= 7 ? 1.15 : 1.0;

  const isHoliday = isHolidayDate(inventoryRow.date);
  const h_d = isHoliday ? 1.5 : 1.0;

  const raw = base * s_d * o_d * u_d * h_d;
  const finalPrice = Math.round(raw);

  return {
    basePrice: base,
    s_d,
    o_d,
    u_d,
    h_d,
    bookedRatio: Number((bookedRatio * 100).toFixed(1)),
    daysOut,
    isHoliday,
    finalPrice,
  };
}

export function getAvailableUnits(inventoryRow) {
  if (!inventoryRow || inventoryRow.closed) return 0;
  return Math.max(
    0,
    Number(inventoryRow.totalCount) -
      Number(inventoryRow.bookedCount) -
      Number(inventoryRow.reservedCount)
  );
}
