import './style.css';
import { el, startApp } from '../../app';
import { makeFormatters } from '../../format';
import { PEOPLE } from '../../settings';
import type { View } from '../../view';

const reducedMotion =
  typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
const format = makeFormatters();
const n = format.count;

/* Our names, from the one place they're set. */
const couple = PEOPLE.join(' & ');
document.title = `~*~ ${couple}'s Red Bull Page ~*~`;
document.querySelectorAll('.couple').forEach((node) => (node.textContent = couple));
document.querySelectorAll('.couple-shout').forEach((node) => (node.textContent = couple.toUpperCase()));

/* The marquee is the one animation CSS can't switch off. */
if (reducedMotion) el<HTMLMarqueeElement>('welcome').stop();

/* Rainbow letters, the 1997 way. */
const title = el('title');
const titleText = title.textContent ?? '';
title.setAttribute('aria-label', titleText);
title.textContent = '';
[...titleText].forEach((char, i) => {
  const span = document.createElement('span');
  span.textContent = char;
  span.style.color = `hsl(${Math.round((i * 360) / titleText.length)} 100% 60%)`;
  span.setAttribute('aria-hidden', 'true');
  title.append(span);
});

/* Labels and corner cells for each person. */
PEOPLE.forEach((name, i) => {
  el(`rate-label-${i}`).textContent = `${name} drinks:`;
});
const cornerRow = el('corners').querySelector('tr')!;
const corners = PEOPLE.map((name) => {
  const cell = document.createElement('td');
  cell.innerHTML = `
    <h3><span class="name"></span>'s Corner <span class="new">NEW!</span></h3>
    <svg class="spin-can small" width="24" height="45" aria-hidden="true"><use href="#pixel-can" /></svg>
    <p class="corner-count"><span class="count">0</span> cans</p>
    <p class="small spread"></p>`;
  cell.querySelector('.name')!.textContent = name;
  cornerRow.append(cell);
  return {
    count: cell.querySelector<HTMLElement>('.count')!,
    spread: cell.querySelector<HTMLElement>('.spread')!,
  };
});

/* Hit-counter digits, with a slot-machine spin when the number changes. */
const spinners = new Map<HTMLElement, number>();
function setDigits(node: HTMLElement, digits: string): void {
  node.innerHTML = [...digits].map((d) => `<span>${d}</span>`).join('');
}
function odometer(node: HTMLElement, value: number, spin: boolean): void {
  const digits = String(Math.round(value)).padStart(6, '0');
  node.setAttribute('aria-label', n(value));
  const running = spinners.get(node);
  if (running !== undefined) window.clearInterval(running);
  if (!spin || reducedMotion) {
    setDigits(node, digits);
    return;
  }
  let ticks = 0;
  const id = window.setInterval(() => {
    ticks += 1;
    if (ticks > 14) {
      window.clearInterval(id);
      spinners.delete(node);
      setDigits(node, digits);
      return;
    }
    setDigits(node, digits.replace(/\d/g, () => String(Math.floor(Math.random() * 10))));
  }, 50);
  spinners.set(node, id);
}

function bathtubs(litres: number): string {
  const tubs = litres / 150;
  return tubs < 0.1 ? 'not even a bathtub yet' : `about ${tubs.toFixed(1)} bathtubs`;
}

function tallerThan(metres: number): string {
  if (metres > 93) return 'Thats taller than the Statue of Liberty!!!';
  if (metres > 10) return 'Thats taller than our house!!';
  return 'Keep drinking!!';
}

function render(view: View): void {
  const { total, stats } = view;
  odometer(el('total'), total.best, true);

  el('note').textContent =
    view.status === 'no-date'
      ? 'pls pick a start date!!!'
      : view.status === 'future'
        ? 'that date is in the FUTURE!!! r u a time traveller??'
        : view.exact
          ? `(over ${n(view.days)} days. EXACTLY!!)`
          : `(our best guess over ${n(view.days)} days. somewhere between ${n(total.low)} and ${n(total.high)})`;

  view.people.forEach((person, i) => {
    const corner = corners[i];
    if (!corner) return;
    corner.count.textContent = n(person.range.best);
    corner.spread.textContent =
      person.range.low === person.range.high
        ? '(exactly!!)'
        : `(somewhere between ${n(person.range.low)} and ${n(person.range.high)})`;
  });

  const { wall } = view;
  const icons = (kind: string, count: number) => `<i class="pc ${kind}"></i>`.repeat(count);
  const wallBox = el('wall');
  wallBox.innerHTML = icons('sure', wall.sure) + icons('guess', wall.guess) + icons('maybe', wall.maybe);
  wallBox.setAttribute(
    'aria-label',
    `${n(total.low)} cans for sure, ${n(total.best)} as the best guess, up to ${n(total.high)}`,
  );
  el('per-icon').textContent =
    wall.perIcon === 1 ? '(each little can = 1 real can)' : `(each little can = ${n(wall.perIcon)} real cans!!)`;
  el('legend-sure').textContent = n(total.low);
  el('legend-guess').textContent = n(total.best - total.low);
  el('legend-maybe').textContent = n(total.high);

  const facts = [
    `We have drunk <b>${format.litres(stats.litres)}</b> of Red Bull. Thats ${bathtubs(stats.litres)}!!!`,
    `If u stack all our cans they r <b>${format.height(stats.stackMetres)}</b> tall. ${tallerThan(stats.stackMetres)}`,
    `Thats <b>${format.caffeine(stats.caffeineGrams)}</b> of caffeine. Our heartz r racing!!!`,
    `Together we drink <b>${format.perWeek(stats.perWeek)}</b> cans a week. Thats a LOT!!`,
  ];
  el('facts').innerHTML = facts.map((fact) => `<li>${fact}</li>`).join('');
}

/* Visitor counter: counts your own visits to this page, like the real thing (sort of). */
function nextVisit(): number {
  try {
    const key = 'can-counter:visits';
    const visits = (Number(localStorage.getItem(key)) || 0) + 1;
    localStorage.setItem(key, String(visits));
    return visits;
  } catch {
    return 1;
  }
}
odometer(el('visits'), nextVisit(), false);
el('updated').textContent = new Date().toLocaleDateString('en-US', {
  month: 'long',
  day: 'numeric',
  year: 'numeric',
});

/* Guestbook: exactly as functional as it was in 1998. */
const sorry = () => window.alert('Sorry!!! The guestbook is under construction :-(\n\nPls come back soon!!!');
el('sign').addEventListener('click', sorry);
el('view').addEventListener('click', sorry);
el('close').addEventListener('click', () => {
  const win = el('close').closest<HTMLElement>('.win');
  if (!win) return;
  win.classList.remove('shake');
  void win.offsetWidth;
  win.classList.add('shake');
});

/* WebRing "Random" picks one of the other pages. */
el<HTMLAnchorElement>('random').addEventListener('click', (e) => {
  e.preventDefault();
  window.location.href = Math.random() < 0.5 ? './index.html' : './flashy.html';
});

/* Sparkly cursor trail. */
if (!reducedMotion) {
  let lastSpark = 0;
  window.addEventListener(
    'pointermove',
    (e) => {
      if (e.pointerType !== 'mouse' || e.timeStamp - lastSpark < 35) return;
      lastSpark = e.timeStamp;
      const spark = document.createElement('span');
      spark.className = 'trail';
      spark.textContent = Math.random() < 0.5 ? '✦' : '★';
      spark.style.left = `${e.clientX}px`;
      spark.style.top = `${e.clientY}px`;
      spark.style.color = `hsl(${Math.floor(Math.random() * 360)} 100% 65%)`;
      document.body.append(spark);
      spark.addEventListener('animationend', () => spark.remove());
    },
    { passive: true },
  );
}

startApp(
  { start: el<HTMLInputElement>('start'), selects: [el<HTMLSelectElement>('rate-0'), el<HTMLSelectElement>('rate-1')] },
  render,
);
