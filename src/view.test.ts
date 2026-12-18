import { describe, expect, it } from 'vitest';
import { buildView } from './view';

const today = new Date(2026, 11, 18, 12);

describe('buildView', () => {
  it('works out the whole page for the usual settings', () => {
    const view = buildView('2026-01-01', ['1-2-even', '1-2-mostly-1'], today);
    expect(view.status).toBe('ok');
    expect(view.days).toBe(352);
    expect(view.people.map((p) => [p.name, p.range.best])).toEqual([
      ['Petter', 528],
      ['Lene', 440],
    ]);
    expect(view.total).toEqual({ low: 704, best: 968, high: 1408 });
    expect(view.exact).toBe(false);
    expect(view.position).toBeCloseTo(0.375);
    expect(view.wall.perIcon).toBe(10);
    expect(view.stats.litres).toBe(242);
  });

  it('flags an unreadable date and counts nothing', () => {
    const view = buildView('', ['2', '2'], today);
    expect(view.status).toBe('no-date');
    expect(view.total).toEqual({ low: 0, best: 0, high: 0 });
  });

  it('flags a date in the future', () => {
    expect(buildView('2027-01-01', ['2', '2'], today).status).toBe('future');
  });

  it('marks fixed rates as exact with the pin in the middle', () => {
    const view = buildView('2026-12-01', ['1', '2'], today);
    expect(view.exact).toBe(true);
    expect(view.position).toBe(0.5);
    expect(view.total.best).toBe(18 * 3);
  });

  it('falls back to the first rate for an unknown id', () => {
    const view = buildView('2026-12-18', ['nope'], today);
    expect(view.people.map((p) => p.rate.id)).toEqual(['1', '1']);
  });
});
