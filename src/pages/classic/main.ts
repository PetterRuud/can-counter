import './style.css';
import { el, startApp } from '../../app';
import { makeFormatters } from '../../format';
import { PEOPLE } from '../../settings';
import type { View } from '../../view';

const format = makeFormatters();
const n = format.count;

/* One card per person, each with its own "how many a day" dropdown. */
const cards = PEOPLE.map((name) => {
  const card = document.createElement('div');
  card.className = 'person';
  card.innerHTML = `
    <div class="row"><span class="name"></span><span class="count">0</span></div>
    <select></select>
    <div class="spread"></div>`;
  card.querySelector('.name')!.textContent = name;
  el('people').append(card);
  return {
    select: card.querySelector('select')!,
    count: card.querySelector<HTMLElement>('.count')!,
    spread: card.querySelector<HTMLElement>('.spread')!,
  };
});

function render(view: View): void {
  const { total } = view;

  view.people.forEach((person, i) => {
    const card = cards[i];
    if (!card) return;
    card.count.textContent = n(person.range.best);
    card.spread.textContent =
      person.range.low === person.range.high
        ? `exactly ${n(person.range.low)}`
        : `${n(person.range.low)} – ${n(person.range.high)} possible`;
  });

  el('total').textContent = n(total.best);
  el('low').textContent = n(total.low);
  el('high').textContent = n(total.high);
  el('pin').style.left = `${view.position * 100}%`;
  el('range').hidden = view.exact;

  const note = el('note');
  note.classList.toggle('warn', view.status !== 'ok');
  note.textContent =
    view.status === 'no-date'
      ? 'Pick a start date to start counting'
      : view.status === 'future'
        ? "That date hasn't happened yet"
        : `in ${n(view.days)} ${view.days === 1 ? 'day' : 'days'} · best guess`;

  const { wall } = view;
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

  el('litres').textContent = format.litres(view.stats.litres);
  el('caffeine').textContent = format.caffeine(view.stats.caffeineGrams);
  el('stack').textContent = format.height(view.stats.stackMetres);
  el('per-week').textContent = format.perWeek(view.stats.perWeek);
}

startApp({ start: el<HTMLInputElement>('start'), selects: cards.map((card) => card.select) }, render);
