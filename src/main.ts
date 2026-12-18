import './style.css';
import {
  RATES,
  canWall,
  countDays,
  estimate,
  findRate,
  isRateId,
  stats,
  sumRanges,
  toIsoDate,
  type Range,
  type Rate,
} from './counter';
import { makeFormatters } from './format';
import { PEOPLE, loadSettings, saveSettings, type Settings } from './settings';

function el<T extends HTMLElement = HTMLElement>(id: string): T {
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

const format = makeFormatters();
const n = format.count;

const storage = safeStorage();
let settings: Settings = loadSettings(storage, new Date());

const startInput = el<HTMLInputElement>('start');
startInput.value = settings.start;

/* One card per person, each with its own "how many a day" dropdown. */
const personViews = PEOPLE.map((name, index) => {
  const card = document.createElement('div');
  card.className = 'person';
  card.innerHTML = `
    <div class="row"><span class="name"></span><span class="count">0</span></div>
    <select></select>
    <div class="spread"></div>`;
  card.querySelector('.name')!.textContent = name;

  const select = card.querySelector('select')!;
  select.setAttribute('aria-label', `${name}: Red Bulls a day`);
  for (const rate of RATES) select.add(new Option(rate.label, rate.id));
  select.value = settings.rates[index] ?? RATES[0].id;
  select.addEventListener('change', () => {
    if (!isRateId(select.value)) return;
    const rates = [...settings.rates] as [Settings['rates'][0], Settings['rates'][1]];
    rates[index] = select.value;
    settings = { ...settings, rates };
    saveSettings(storage, settings);
    render();
  });

  el('people').append(card);
  return {
    select,
    count: card.querySelector<HTMLElement>('.count')!,
    spread: card.querySelector<HTMLElement>('.spread')!,
  };
});

startInput.addEventListener('change', () => {
  if (countDays(startInput.value, new Date()) !== null) {
    settings = { ...settings, start: startInput.value };
    saveSettings(storage, settings);
  }
  render();
});

function spreadText(range: Range): string {
  return range.low === range.high ? `exactly ${n(range.low)}` : `${n(range.low)} – ${n(range.high)} possible`;
}

function renderWall(total: Range): void {
  const wall = canWall(total);
  const icons = (kind: string, count: number) => `<i class="can ${kind}"></i>`.repeat(count);
  const box = el('wall');
  box.innerHTML = icons('sure', wall.sure) + icons('guess', wall.guess) + icons('maybe', wall.maybe);
  box.setAttribute(
    'aria-label',
    `${n(total.low)} cans for sure, ${n(total.best)} as the best guess, up to ${n(total.high)}`,
  );
  el('per-icon').textContent = wall.perIcon === 1 ? '1 icon = 1 can' : `1 icon = ${n(wall.perIcon)} cans`;
  el('legend-sure').textContent = n(total.low);
  el('legend-guess').textContent = `+${n(total.best - total.low)}`;
  el('legend-maybe').textContent = n(total.high);
}

function render(): void {
  const today = new Date();
  startInput.max = toIsoDate(today);

  const days = countDays(startInput.value, today);
  const usableDays = days ?? 0;
  const parts = personViews.map((view) => {
    const rate: Rate = findRate(view.select.value) ?? RATES[0];
    const range = estimate(usableDays, rate);
    view.count.textContent = n(range.best);
    view.spread.textContent = spreadText(range);
    return range;
  });
  const total = sumRanges(parts);

  el('total').textContent = n(total.best);
  el('low').textContent = n(total.low);
  el('high').textContent = n(total.high);
  const position = total.high > total.low ? (total.best - total.low) / (total.high - total.low) : 0.5;
  el('pin').style.left = `${position * 100}%`;
  el('range').hidden = total.low === total.high;

  const note = el('note');
  note.classList.toggle('warn', !days);
  if (days === null) note.textContent = 'Pick a start date to start counting';
  else if (days === 0) note.textContent = "That date hasn't happened yet";
  else note.textContent = `in ${n(days)} ${days === 1 ? 'day' : 'days'} · best guess`;

  renderWall(total);

  const facts = stats(total.best, usableDays);
  el('litres').textContent = format.litres(facts.litres);
  el('caffeine').textContent = format.caffeine(facts.caffeineGrams);
  el('stack').textContent = format.height(facts.stackMetres);
  el('per-week').textContent = format.perWeek(facts.perWeek);
}

render();

/* Keep counting if the page is left open past midnight. */
let shownDay = toIsoDate(new Date());
function refreshIfNewDay(): void {
  const day = toIsoDate(new Date());
  if (day !== shownDay) {
    shownDay = day;
    render();
  }
}
setInterval(refreshIfNewDay, 60_000);
document.addEventListener('visibilitychange', refreshIfNewDay);
