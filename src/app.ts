/**
 * The page-independent half of every theme: fills the dropdowns, loads and
 * saves settings, and calls the page's own `render` with a fresh View
 * whenever something changes (including midnight).
 */
import { RATES, countDays, isRateId, toIsoDate } from './counter';
import { PEOPLE, loadSettings, saveSettings, type Settings } from './settings';
import { buildView, type View } from './view';

export interface Controls {
  readonly start: HTMLInputElement;
  /** One per person, in the same order as PEOPLE. */
  readonly selects: readonly HTMLSelectElement[];
}

export interface ChangeInfo {
  /** False on the first draw and on midnight refreshes; true when someone touched a control. */
  readonly byUser: boolean;
}

export function el<T extends HTMLElement = HTMLElement>(id: string): T {
  const found = document.getElementById(id);
  if (!found) throw new Error(`Missing #${id}`);
  return found as T;
}

function safeStorage(): Storage | undefined {
  try {
    return window.localStorage;
  } catch {
    return undefined;
  }
}

export function startApp(controls: Controls, render: (view: View, change: ChangeInfo) => void): void {
  const storage = safeStorage();
  let settings: Settings = loadSettings(storage, new Date());

  const update = (byUser: boolean) => {
    const today = new Date();
    controls.start.max = toIsoDate(today);
    const view = buildView(
      controls.start.value,
      controls.selects.map((select) => select.value),
      today,
    );
    render(view, { byUser });
  };

  controls.start.value = settings.start;
  controls.start.addEventListener('change', () => {
    if (countDays(controls.start.value, new Date()) !== null) {
      settings = { ...settings, start: controls.start.value };
      saveSettings(storage, settings);
    }
    update(true);
  });

  controls.selects.forEach((select, index) => {
    const name = PEOPLE[index] ?? `Person ${index + 1}`;
    select.setAttribute('aria-label', `${name}: Red Bulls a day`);
    for (const rate of RATES) select.add(new Option(rate.label, rate.id));
    select.value = settings.rates[index] ?? RATES[0].id;
    select.addEventListener('change', () => {
      if (!isRateId(select.value)) return;
      const rates = [...settings.rates] as [Settings['rates'][0], Settings['rates'][1]];
      rates[index] = select.value;
      settings = { ...settings, rates };
      saveSettings(storage, settings);
      update(true);
    });
  });

  update(false);

  // Keep counting if the page is left open past midnight.
  let shownDay = toIsoDate(new Date());
  const refreshIfNewDay = () => {
    const day = toIsoDate(new Date());
    if (day !== shownDay) {
      shownDay = day;
      update(false);
    }
  };
  setInterval(refreshIfNewDay, 60_000);
  document.addEventListener('visibilitychange', refreshIfNewDay);
}
