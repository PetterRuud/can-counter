import { describe, expect, it } from 'vitest';
import {
  RATES,
  canWall,
  countDays,
  estimate,
  findRate,
  parseIsoDate,
  stats,
  sumRanges,
  toIsoDate,
  type Rate,
} from './counter';

function rate(id: string): Rate {
  const found = findRate(id);
  if (!found) throw new Error(`unknown rate ${id}`);
  return found;
}

describe('parseIsoDate', () => {
  it('reads a real date', () => {
    expect(parseIsoDate('1970-01-02')).toBe(1);
  });

  it.each(['', '2026-02-30', '2026-13-01', '18.12.2026', '2026-1-1'])('rejects %j', (bad) => {
    expect(parseIsoDate(bad)).toBeNull();
  });
});

describe('countDays', () => {
  const today = new Date(2026, 11, 18, 15, 30); // 18 Dec 2026, mid-afternoon

  it('counts the start day and today', () => {
    expect(countDays('2026-12-18', today)).toBe(1);
    expect(countDays('2026-12-17', today)).toBe(2);
  });

  it('counts 1 Jan to 18 Dec as 352 days', () => {
    expect(countDays('2026-01-01', today)).toBe(352);
  });

  it('includes 29 February in a leap year', () => {
    expect(countDays('2028-02-28', new Date(2028, 2, 1))).toBe(3);
  });

  it('gives 0 for a start date in the future', () => {
    expect(countDays('2026-12-19', today)).toBe(0);
  });

  it('gives null for an unreadable date', () => {
    expect(countDays('', today)).toBeNull();
  });

  it('is not thrown off by a short day when clocks go forward', () => {
    // Europe/Oslo (set in vite.config.ts) springs forward on 29 Mar 2026.
    const justAfterMidnight = new Date(2026, 2, 30, 0, 30);
    expect(new Date(2026, 2, 28).getTimezoneOffset()).not.toBe(justAfterMidnight.getTimezoneOffset());
    expect(countDays('2026-03-28', justAfterMidnight)).toBe(3);
  });

  it('is not thrown off by a long day when clocks go back', () => {
    expect(countDays('2026-10-24', new Date(2026, 9, 26, 23, 59))).toBe(3);
  });
});

describe('estimate', () => {
  it('gives an exact count for a fixed rate', () => {
    expect(estimate(10, rate('2'))).toEqual({ low: 20, best: 20, high: 20 });
  });

  it('spreads a mixed rate between its min and max', () => {
    expect(estimate(352, rate('1-2-even'))).toEqual({ low: 352, best: 528, high: 704 });
    expect(estimate(352, rate('1-2-mostly-1'))).toEqual({ low: 352, best: 440, high: 704 });
  });

  it('rounds the best guess to whole cans', () => {
    expect(estimate(351, rate('1-2-mostly-1')).best).toBe(439); // 438.75
  });

  it('has nothing for zero days', () => {
    expect(estimate(0, rate('3'))).toEqual({ low: 0, best: 0, high: 0 });
  });

  it('keeps every rate ordered min <= avg <= max', () => {
    for (const r of RATES) {
      expect(r.min).toBeLessThanOrEqual(r.avg);
      expect(r.avg).toBeLessThanOrEqual(r.max);
    }
  });
});

describe('sumRanges', () => {
  it('makes the total equal the sum of the rounded parts', () => {
    // 351 × 1.5 = 526.5 → 527 and 351 × 1.25 = 438.75 → 439; rounding the raw sum would give 965.
    const parts = [estimate(351, rate('1-2-even')), estimate(351, rate('1-2-mostly-1'))];
    const total = sumRanges(parts);
    expect(total.best).toBe(527 + 439);
    expect(total).toEqual({ low: 702, best: 966, high: 1404 });
  });

  it('is all zeros for no parts', () => {
    expect(sumRanges([])).toEqual({ low: 0, best: 0, high: 0 });
  });
});

describe('canWall', () => {
  it('uses 10 cans per icon for a year of 1–2 each', () => {
    expect(canWall({ low: 704, best: 968, high: 1408 })).toEqual({
      perIcon: 10,
      sure: 70,
      guess: 27,
      maybe: 44,
    });
  });

  it('uses one icon per can for small counts', () => {
    expect(canWall({ low: 2, best: 3, high: 4 })).toEqual({ perIcon: 1, sure: 2, guess: 1, maybe: 1 });
  });

  it('is empty for nothing', () => {
    expect(canWall({ low: 0, best: 0, high: 0 })).toEqual({ perIcon: 1, sure: 0, guess: 0, maybe: 0 });
  });

  it('never draws more than the limit, even after 20 years', () => {
    const twentyYears = estimate(7305, rate('2-3-even'));
    const total = sumRanges([twentyYears, twentyYears]);
    const wall = canWall(total);
    expect(wall.sure + wall.guess + wall.maybe).toBeLessThanOrEqual(200);
    expect(wall.perIcon).toBe(500); // 43,830 cans at most: 200 per icon would need 219 icons
  });

  it('picks the smallest scale that fits', () => {
    expect(canWall({ low: 100, best: 150, high: 200 }).perIcon).toBe(1);
    expect(canWall({ low: 100, best: 150, high: 201 }).perIcon).toBe(2);
  });
});

describe('stats', () => {
  it('works out litres, caffeine, stack height and weekly pace', () => {
    const s = stats(968, 352);
    expect(s.litres).toBe(242);
    expect(s.caffeineGrams).toBeCloseTo(77.44);
    expect(s.stackMetres).toBeCloseTo(129.712);
    expect(s.perWeek).toBeCloseTo(19.25);
  });

  it('has no weekly pace before any days have passed', () => {
    expect(stats(0, 0).perWeek).toBe(0);
  });
});

describe('toIsoDate', () => {
  it('uses the local calendar date', () => {
    expect(toIsoDate(new Date(2026, 0, 5, 23, 59))).toBe('2026-01-05');
  });
});
