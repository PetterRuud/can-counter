import { describe, expect, it } from 'vitest';
import { STORAGE_KEY, defaultSettings, loadSettings, parseSettings, saveSettings } from './settings';

const today = new Date(2026, 11, 18);
const defaults = defaultSettings(today);

describe('defaultSettings', () => {
  it('starts on 1 January of the current year', () => {
    expect(defaults.start).toBe('2026-01-01');
  });
});

describe('parseSettings', () => {
  it('keeps valid saved settings', () => {
    const saved = { start: '2025-06-01', rates: ['2', '1'] };
    expect(parseSettings(JSON.stringify(saved), today)).toEqual(saved);
  });

  it.each([null, '', 'not json', '42', 'null', '[]'])('falls back to defaults for %j', (raw) => {
    expect(parseSettings(raw, today)).toEqual(defaults);
  });

  it('replaces only the fields that are wrong', () => {
    const raw = JSON.stringify({ start: '2026-02-31', rates: ['2', 'eleven'] });
    expect(parseSettings(raw, today)).toEqual({ start: defaults.start, rates: ['2', defaults.rates[1]] });
  });
});

describe('loadSettings / saveSettings', () => {
  function memoryStore() {
    const data = new Map<string, string>();
    return {
      getItem: (key: string) => data.get(key) ?? null,
      setItem: (key: string, value: string) => void data.set(key, value),
    };
  }

  it('round-trips through storage', () => {
    const store = memoryStore();
    const settings = { start: '2024-03-15', rates: ['3', '1-2-mostly-2'] } as const;
    saveSettings(store, settings);
    expect(store.getItem(STORAGE_KEY)).not.toBeNull();
    expect(loadSettings(store, today)).toEqual(settings);
  });

  it('copes with storage that throws or is missing', () => {
    const broken = {
      getItem: () => {
        throw new Error('blocked');
      },
      setItem: () => {
        throw new Error('blocked');
      },
    };
    expect(loadSettings(broken, today)).toEqual(defaults);
    expect(() => saveSettings(broken, defaults)).not.toThrow();
    expect(loadSettings(undefined, today)).toEqual(defaults);
  });
});
