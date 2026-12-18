import { describe, expect, it } from 'vitest';
import { energyLevel } from './energy';

describe('energyLevel', () => {
  it.each([
    [0, 0, 'Running on empty'],
    [3.5, 0.125, 'Chilled'],
    [7, 0.25, 'Buzzing'],
    [19.25, 0.6875, 'Wired'],
    [21, 0.75, 'Maximum overdrive'],
    [60, 1, 'Maximum overdrive'],
  ])('%d cans a week → %d full, %s', (perWeek, level, label) => {
    expect(energyLevel(perWeek)).toEqual({ level, label });
  });
});
