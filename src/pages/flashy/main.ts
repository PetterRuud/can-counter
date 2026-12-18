import './style.css';
import { el, startApp, type ChangeInfo } from '../../app';
import { makeFormatters } from '../../format';
import { PEOPLE } from '../../settings';
import type { View } from '../../view';
import { reducedMotion, replay, startFx, tweenNumber } from './effects';
import { energyLevel } from './energy';

const format = makeFormatters();
const n = format.count;

/* Wavy logo: one span per letter, each a beat behind the last. */
const logo = el('logo');
const logoText = logo.textContent ?? '';
logo.textContent = '';
[...logoText].forEach((char, i) => {
  const span = document.createElement('span');
  span.textContent = char === ' ' ? ' ' : char;
  span.style.setProperty('--i', String(i));
  span.setAttribute('aria-hidden', 'true');
  logo.append(span);
});

/* Neon cards, one per person. */
const cards = PEOPLE.map((name, i) => {
  const card = document.createElement('div');
  card.className = 'person';
  card.style.setProperty('--d', `${i * -1.3}s`);
  card.innerHTML = `
    <div class="inner">
      <div class="row"><span class="name"></span><span class="count">0</span></div>
      <select></select>
      <div class="spread"></div>
    </div>`;
  card.querySelector('.name')!.textContent = name;
  el('people').append(card);
  return {
    card,
    select: card.querySelector('select')!,
    count: card.querySelector<HTMLElement>('.count')!,
    spread: card.querySelector<HTMLElement>('.spread')!,
  };
});

const fx = startFx(el<HTMLCanvasElement>('bg'), el<HTMLCanvasElement>('fx'));

/* The hero leans toward the pointer. */
if (!reducedMotion) {
  const hero = el('hero');
  window.addEventListener(
    'pointermove',
    (e) => {
      hero.style.setProperty('--rx', `${(e.clientY / window.innerHeight - 0.5) * -10}deg`);
      hero.style.setProperty('--ry', `${(e.clientX / window.innerWidth - 0.5) * 14}deg`);
    },
    { passive: true },
  );
}

/* Sections fly in as they scroll into view. */
const reveal =
  !reducedMotion && 'IntersectionObserver' in window
    ? new IntersectionObserver(
        (entries, observer) =>
          entries.forEach((entry) => {
            if (!entry.isIntersecting) return;
            entry.target.classList.add('in');
            observer.unobserve(entry.target);
          }),
        { threshold: 0.15 },
      )
    : null;
document.querySelectorAll('.reveal').forEach((node) => (reveal ? reveal.observe(node) : node.classList.add('in')));

function burstFromTotal(count: number): void {
  const box = el('total').getBoundingClientRect();
  fx.burst(box.left + box.width / 2, box.top + box.height / 2, count);
}

function renderWall(view: View): void {
  const { wall, total } = view;
  let html = '';
  let i = 0;
  const add = (kind: string, count: number) => {
    for (let k = 0; k < count; k++) html += `<i class="can ${kind}" style="--i:${i++}"></i>`;
  };
  add('sure', wall.sure);
  add('guess', wall.guess);
  add('maybe', wall.maybe);
  const box = el('wall');
  box.innerHTML = html;
  box.setAttribute(
    'aria-label',
    `${n(total.low)} cans for sure, ${n(total.best)} as the best guess, up to ${n(total.high)}`,
  );
  el('per-icon').textContent = wall.perIcon === 1 ? '1 icon = 1 can' : `1 icon = ${n(wall.perIcon)} cans`;
  el('legend-sure').textContent = n(total.low);
  el('legend-guess').textContent = `+${n(total.best - total.low)}`;
  el('legend-maybe').textContent = n(total.high);
}

function renderTicker(view: View): void {
  const { total, stats } = view;
  const items = [
    `${n(total.best)} cans`,
    ...view.people.map((p) => `${p.name} ${n(p.range.best)}`),
    `${format.litres(stats.litres)} drunk`,
    `${format.caffeine(stats.caffeineGrams)} caffeine`,
    `${format.height(stats.stackMetres)} of stacked cans`,
    `${format.perWeek(stats.perWeek)} a week`,
  ];
  const run = items.map((item) => `<span>${item}</span>`).join('');
  el('ticker').innerHTML = run + run; // twice, so the loop is seamless
}

let firstDraw = true;

function render(view: View, change: ChangeInfo): void {
  const { total } = view;

  tweenNumber(el('total'), total.best, n, firstDraw ? 1800 : 1200);
  tweenNumber(el('low'), total.low, n);
  tweenNumber(el('high'), total.high, n);
  el('pin').style.left = `${view.position * 100}%`;
  el('fill').style.width = `${view.position * 100}%`;
  el('range').hidden = view.exact;

  view.people.forEach((person, i) => {
    const card = cards[i];
    if (!card) return;
    tweenNumber(card.count, person.range.best, n);
    card.spread.textContent =
      person.range.low === person.range.high
        ? `exactly ${n(person.range.low)}`
        : `${n(person.range.low)} – ${n(person.range.high)} possible`;
  });

  const note = el('note');
  note.classList.toggle('warn', view.status !== 'ok');
  note.textContent =
    view.status === 'no-date'
      ? 'Pick a start date to start counting!'
      : view.status === 'future'
        ? "Whoa, that date hasn't happened yet!"
        : `in ${n(view.days)} ${view.days === 1 ? 'day' : 'days'} · best guess`;

  renderWall(view);
  renderTicker(view);

  tweenNumber(el('litres'), view.stats.litres, format.litres);
  tweenNumber(el('caffeine'), view.stats.caffeineGrams, format.caffeine);
  tweenNumber(el('stack'), view.stats.stackMetres, format.height);
  tweenNumber(el('per-week'), view.stats.perWeek, format.perWeek);

  const energy = energyLevel(view.stats.perWeek);
  el('meter').style.width = `${energy.level * 100}%`;
  el('meter-text').textContent = energy.label;

  if (change.byUser) {
    replay(el('pop'), 'bump');
    cards.forEach((card) => replay(card.card, 'jolt'));
    burstFromTotal(90);
  }
  if (firstDraw) {
    firstDraw = false;
    window.setTimeout(() => burstFromTotal(140), 1500);
  }
}

startApp({ start: el<HTMLInputElement>('start'), selects: cards.map((card) => card.select) }, render);
