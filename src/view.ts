import {
  RATES,
  canWall,
  countDays,
  estimate,
  findRate,
  stats,
  sumRanges,
  type Range,
  type Rate,
  type Stats,
  type Wall,
} from './counter';
import { PEOPLE } from './settings';

export interface PersonView {
  readonly name: string;
  readonly rate: Rate;
  readonly range: Range;
}

/** Everything a page needs to draw, worked out from the controls. */
export interface View {
  /** 'no-date' when the date can't be read, 'future' when it hasn't happened yet. */
  readonly status: 'ok' | 'no-date' | 'future';
  readonly days: number;
  readonly people: readonly PersonView[];
  readonly total: Range;
  /** True when low = best = high, so there's no range to show. */
  readonly exact: boolean;
  /** Where the best guess sits between low (0) and high (1); 0.5 when exact. */
  readonly position: number;
  readonly wall: Wall;
  readonly stats: Stats;
}

export function buildView(startIso: string, rateIds: readonly string[], today: Date): View {
  const counted = countDays(startIso, today);
  const days = counted ?? 0;
  const people = PEOPLE.map((name, index) => {
    const rate = findRate(rateIds[index] ?? '') ?? RATES[0];
    return { name, rate, range: estimate(days, rate) };
  });
  const total = sumRanges(people.map((person) => person.range));
  const exact = total.low === total.high;
  return {
    status: counted === null ? 'no-date' : counted === 0 ? 'future' : 'ok',
    days,
    people,
    total,
    exact,
    position: exact ? 0.5 : (total.best - total.low) / (total.high - total.low),
    wall: canWall(total),
    stats: stats(total.best, days),
  };
}
