/**
 * Pure counting maths. No DOM, no clock: callers pass `today` in.
 */

/** A "how many a day" choice: the average drives the best guess, min/max drive the range. */
export interface Rate {
  readonly id: string;
  readonly label: string;
  readonly avg: number;
  readonly min: number;
  readonly max: number;
}

export const RATES = [
  { id: '1', label: '1 a day', avg: 1, min: 1, max: 1 },
  { id: '1-2-mostly-1', label: '1–2 · mostly 1', avg: 1.25, min: 1, max: 2 },
  { id: '1-2-even', label: '1–2 · half & half', avg: 1.5, min: 1, max: 2 },
  { id: '1-2-mostly-2', label: '1–2 · mostly 2', avg: 1.75, min: 1, max: 2 },
  { id: '2', label: '2 a day', avg: 2, min: 2, max: 2 },
  { id: '2-3-even', label: '2–3 · half & half', avg: 2.5, min: 2, max: 3 },
  { id: '3', label: '3 a day', avg: 3, min: 3, max: 3 },
] as const satisfies readonly Rate[];

export type RateId = (typeof RATES)[number]['id'];

export function findRate(id: string): Rate | undefined {
  return RATES.find((rate) => rate.id === id);
}

export function isRateId(id: unknown): id is RateId {
  return typeof id === 'string' && findRate(id) !== undefined;
}

/** Whole cans: at least `low`, most likely `best`, at most `high`. */
export interface Range {
  readonly low: number;
  readonly best: number;
  readonly high: number;
}

const MS_PER_DAY = 86_400_000;
const ISO_DATE = /^(\d{4})-(\d{2})-(\d{2})$/;

/**
 * Turns "YYYY-MM-DD" into a day number (days since 1970-01-01), or null if it
 * isn't a real calendar date. Working in whole days keeps DST out of the maths.
 */
export function parseIsoDate(iso: string): number | null {
  const match = ISO_DATE.exec(iso);
  if (!match) return null;
  const [year, month, day] = [Number(match[1]), Number(match[2]), Number(match[3])];
  const utc = new Date(Date.UTC(year, month - 1, day));
  const roundTrips =
    utc.getUTCFullYear() === year && utc.getUTCMonth() === month - 1 && utc.getUTCDate() === day;
  return roundTrips ? utc.getTime() / MS_PER_DAY : null;
}

/** The day number of a moment's local calendar date. */
export function localDayNumber(moment: Date): number {
  return Date.UTC(moment.getFullYear(), moment.getMonth(), moment.getDate()) / MS_PER_DAY;
}

/** A moment's local calendar date as "YYYY-MM-DD". */
export function toIsoDate(moment: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${moment.getFullYear()}-${pad(moment.getMonth() + 1)}-${pad(moment.getDate())}`;
}

/**
 * Days counted from the start date through today, both included.
 * Null for an unreadable date, 0 for a date in the future.
 */
export function countDays(startIso: string, today: Date): number | null {
  const start = parseIsoDate(startIso);
  if (start === null) return null;
  return Math.max(0, localDayNumber(today) - start + 1);
}

/** One person's cans over `days` days at the given rate. */
export function estimate(days: number, rate: Rate): Range {
  return {
    low: days * rate.min,
    best: Math.round(days * rate.avg),
    high: days * rate.max,
  };
}

/** Adds ranges field by field, so a total always equals the sum of the parts shown. */
export function sumRanges(ranges: readonly Range[]): Range {
  return ranges.reduce(
    (sum, r) => ({ low: sum.low + r.low, best: sum.best + r.best, high: sum.high + r.high }),
    { low: 0, best: 0, high: 0 },
  );
}

/** The can wall: how many cans one icon stands for, and how many icons of each kind. */
export interface Wall {
  readonly perIcon: number;
  /** Cans you've definitely had. */
  readonly sure: number;
  /** Extra cans the best guess adds on top. */
  readonly guess: number;
  /** Cans you might have had, up to the maximum. */
  readonly maybe: number;
}

/** 1, 2, 5, 10, 20, 50, 100, … */
function* niceSteps(): Generator<number> {
  for (let magnitude = 1; ; magnitude *= 10) {
    yield magnitude;
    yield magnitude * 2;
    yield magnitude * 5;
  }
}

/** Picks the smallest nice scale that keeps the whole wall at or under `maxIcons`. */
export function canWall(total: Range, maxIcons = 200): Wall {
  let perIcon = 1;
  for (const step of niceSteps()) {
    perIcon = step;
    if (Math.round(total.high / step) <= maxIcons) break;
  }
  const sure = Math.round(total.low / perIcon);
  const best = Math.max(sure, Math.round(total.best / perIcon));
  const high = Math.max(best, Math.round(total.high / perIcon));
  return { perIcon, sure, guess: best - sure, maybe: high - best };
}

/** A standard 250 ml can. */
export const CAN = {
  litres: 0.25,
  caffeineGrams: 0.08,
  heightMetres: 0.134,
} as const;

export interface Stats {
  readonly litres: number;
  readonly caffeineGrams: number;
  readonly stackMetres: number;
  readonly perWeek: number;
}

/** Fun facts for a number of cans drunk over a number of days. */
export function stats(cans: number, days: number): Stats {
  return {
    litres: cans * CAN.litres,
    caffeineGrams: cans * CAN.caffeineGrams,
    stackMetres: cans * CAN.heightMetres,
    perWeek: days > 0 ? (cans / days) * 7 : 0,
  };
}
