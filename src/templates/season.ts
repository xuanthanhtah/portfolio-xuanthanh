/**
 * Seasonal calendar: which template the "auto" mode shows on a given day.
 *
 * Plain, dependency-free data so it can be used both by template-store (client)
 * and, serialised, by the pre-paint inline script (template-script.ts).
 * Days are "YYYY-MM-DD" strings in the visitor's local time, so they compare
 * correctly with < and >.
 */

import type { Template } from "./names";

/** Christmas: every year, the whole of December ("MM-DD", inclusive). */
const XMAS = { from: "12-01", to: "12-31" };

/**
 * Mùng 1 Tết in the Vietnamese calendar. It can differ from Chinese New Year
 * (e.g. 2030: 2 Feb in Vietnam, 3 Feb in China), so this is a table rather than
 * Intl's Chinese calendar. Extend it before 2037.
 */
const TET_DAYS = [
  "2027-02-06",
  "2028-01-26",
  "2029-02-13",
  "2030-02-02",
  "2031-01-23",
  "2032-02-11",
  "2033-01-31",
  "2034-02-19",
  "2035-02-08",
  "2036-01-28",
];
const TET_DAYS_BEFORE = 21; // the run-up, when the city starts decorating
const TET_DAYS_AFTER = 14; // through Rằm tháng Giêng (the 15th day)

function addDays(day: string, n: number) {
  const d = new Date(`${day}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

/** Tết windows as inclusive [from, to] day pairs. */
export const TET_RANGES: [string, string][] = TET_DAYS.map((day) => [
  addDays(day, -TET_DAYS_BEFORE),
  addDays(day, TET_DAYS_AFTER),
]);
export const XMAS_RANGE = XMAS;

export function localDay(date: Date) {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

export function seasonalTemplate(date: Date = new Date()): Template {
  const day = localDay(date);
  const monthDay = day.slice(5);
  if (monthDay >= XMAS.from && monthDay <= XMAS.to) return "xmas";
  if (TET_RANGES.some(([from, to]) => day >= from && day <= to)) return "tet";
  return "default";
}
