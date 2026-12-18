import { isRateId, parseIsoDate, type RateId } from './counter';

export const PEOPLE = ['Petter', 'Lene'] as const;

export interface Settings {
  /** Shared start date, "YYYY-MM-DD". */
  readonly start: string;
  /** One rate per person, in the same order as PEOPLE. */
  readonly rates: readonly [RateId, RateId];
}

export const STORAGE_KEY = 'can-counter:v1';

/** Counting from 1 January this year, at the rates we usually drink. */
export function defaultSettings(today: Date): Settings {
  return { start: `${today.getFullYear()}-01-01`, rates: ['1-2-even', '1-2-mostly-1'] };
}

/** Reads saved settings, keeping each valid field and replacing the rest with defaults. */
export function parseSettings(raw: string | null, today: Date): Settings {
  const fallback = defaultSettings(today);
  if (raw === null) return fallback;

  let data: unknown;
  try {
    data = JSON.parse(raw);
  } catch {
    return fallback;
  }
  if (typeof data !== 'object' || data === null) return fallback;

  const { start, rates } = data as { start?: unknown; rates?: unknown };
  const savedRates = Array.isArray(rates) ? rates : [];
  return {
    start: typeof start === 'string' && parseIsoDate(start) !== null ? start : fallback.start,
    rates: [
      isRateId(savedRates[0]) ? savedRates[0] : fallback.rates[0],
      isRateId(savedRates[1]) ? savedRates[1] : fallback.rates[1],
    ],
  };
}

type Store = Pick<Storage, 'getItem' | 'setItem'>;

/** Storage can be missing or throw (private mode, blocked cookies); fall back to defaults. */
export function loadSettings(store: Store | undefined, today: Date): Settings {
  try {
    return parseSettings(store?.getItem(STORAGE_KEY) ?? null, today);
  } catch {
    return defaultSettings(today);
  }
}

export function saveSettings(store: Store | undefined, settings: Settings): void {
  try {
    store?.setItem(STORAGE_KEY, JSON.stringify(settings));
  } catch {
    // Not being able to remember is fine; the page still works.
  }
}
