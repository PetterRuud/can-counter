/** Motion helpers for the flashy page. All of them stand down for prefers-reduced-motion. */

export const reducedMotion =
  typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;

const shown = new WeakMap<HTMLElement, number>();
const frames = new WeakMap<HTMLElement, number>();

/** Counts an element's number up (or down) from whatever it shows now to `to`. */
export function tweenNumber(
  node: HTMLElement,
  to: number,
  format: (value: number) => string,
  duration = 1200,
): void {
  const from = shown.get(node) ?? 0;
  const pending = frames.get(node);
  if (pending !== undefined) cancelAnimationFrame(pending);

  if (reducedMotion || from === to) {
    shown.set(node, to);
    node.textContent = format(to);
    return;
  }

  const began = performance.now();
  const step = (now: number) => {
    const t = Math.min(1, (now - began) / duration);
    const value = t === 1 ? to : from + (to - from) * (1 - (1 - t) ** 4);
    shown.set(node, value);
    node.textContent = format(value);
    if (t < 1) frames.set(node, requestAnimationFrame(step));
    else frames.delete(node);
  };
  frames.set(node, requestAnimationFrame(step));
}

/** Re-triggers a one-shot CSS animation class. */
export function replay(node: HTMLElement, className: string): void {
  node.classList.remove(className);
  void node.offsetWidth; // force a reflow so the animation starts over
  node.classList.add(className);
}

export interface Fx {
  burst(x: number, y: number, count: number): void;
}

interface Floater {
  x: number;
  y: number;
  speed: number;
  rot: number;
  spin: number;
  scale: number;
  alpha: number;
  sway: number;
  phase: number;
}

interface Spark {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
  color: string;
  isCan: boolean;
  rot: number;
  spin: number;
}

const SPARK_COLORS = ['#FFD23F', '#FF1F4B', '#FFFFFF', '#3D7BFF'];
const MAX_SPARKS = 700;

function drawCan(ctx: CanvasRenderingContext2D, x: number, y: number, scale: number, rot: number, alpha: number) {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.scale(scale, scale);
  ctx.fillStyle = '#2C55B0';
  ctx.fillRect(-7, -13, 7, 26);
  ctx.fillStyle = '#C9D1DC';
  ctx.fillRect(0, -13, 7, 26);
  ctx.fillStyle = '#8E9AB3';
  ctx.fillRect(-7, -13, 14, 3);
  ctx.fillRect(-7, 10, 14, 3);
  ctx.fillStyle = '#FF1F4B';
  ctx.fillRect(-7, 4, 14, 2);
  ctx.fillStyle = '#FFD23F';
  ctx.beginPath();
  ctx.arc(0, -2, 3, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/**
 * Two full-screen canvases: cans drifting up behind the page, and sparks
 * (cursor trail, click bursts, celebration bursts) in front of it.
 */
export function startFx(back: HTMLCanvasElement, front: HTMLCanvasElement): Fx {
  const none: Fx = { burst() {} };
  if (reducedMotion) {
    back.remove();
    front.remove();
    return none;
  }
  const backCtx = back.getContext('2d');
  const frontCtx = front.getContext('2d');
  if (!backCtx || !frontCtx) return none;

  let width = 0;
  let height = 0;
  const resize = () => {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    width = window.innerWidth;
    height = window.innerHeight;
    for (const [canvas, ctx] of [
      [back, backCtx],
      [front, frontCtx],
    ] as const) {
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
  };
  resize();
  window.addEventListener('resize', resize);

  const rand = (min: number, max: number) => min + Math.random() * (max - min);

  const floaters: Floater[] = Array.from({ length: Math.round(Math.min(24, Math.max(10, width / 55))) }, () => ({
    x: rand(0, width),
    y: rand(0, height),
    speed: rand(0.25, 0.8),
    rot: rand(-0.6, 0.6),
    spin: rand(-0.01, 0.01),
    scale: rand(0.7, 1.6),
    alpha: rand(0.12, 0.3),
    sway: rand(10, 40),
    phase: rand(0, Math.PI * 2),
  }));

  const sparks: Spark[] = [];
  const spawn = (x: number, y: number, speed: number, life: number, isCan = false) => {
    if (sparks.length >= MAX_SPARKS) sparks.shift();
    const angle = rand(0, Math.PI * 2);
    const velocity = rand(speed * 0.3, speed);
    sparks.push({
      x,
      y,
      vx: Math.cos(angle) * velocity,
      vy: Math.sin(angle) * velocity - (isCan ? 3 : 1),
      life,
      maxLife: life,
      size: isCan ? rand(0.8, 1.3) : rand(1.5, 3.5),
      color: SPARK_COLORS[Math.floor(Math.random() * SPARK_COLORS.length)] ?? '#FFFFFF',
      isCan,
      rot: rand(0, Math.PI * 2),
      spin: rand(-0.25, 0.25),
    });
  };

  const burst = (x: number, y: number, count: number) => {
    for (let i = 0; i < count; i++) spawn(x, y, 11, rand(50, 100));
    for (let i = 0; i < Math.ceil(count / 10); i++) spawn(x, y, 9, rand(80, 130), true);
  };

  window.addEventListener('pointermove', (e) => spawn(e.clientX, e.clientY, 1.5, rand(20, 40)), {
    passive: true,
  });
  window.addEventListener('pointerdown', (e) => {
    if (e.target instanceof Element && e.target.closest('select, input, a, label')) return;
    burst(e.clientX, e.clientY, 45);
  });

  let last = performance.now();
  const frame = (now: number) => {
    const k = Math.min(3, (now - last) / 16.67);
    last = now;

    backCtx.clearRect(0, 0, width, height);
    for (const f of floaters) {
      f.y -= f.speed * k;
      f.rot += f.spin * k;
      f.phase += 0.012 * k;
      if (f.y < -40) {
        f.y = height + 40;
        f.x = rand(0, width);
      }
      drawCan(backCtx, f.x + Math.sin(f.phase) * f.sway, f.y, f.scale, f.rot, f.alpha);
    }

    frontCtx.clearRect(0, 0, width, height);
    for (let i = sparks.length - 1; i >= 0; i--) {
      const s = sparks[i]!;
      s.life -= k;
      if (s.life <= 0) {
        sparks.splice(i, 1);
        continue;
      }
      s.vy += 0.18 * k;
      s.vx *= 0.985 ** k;
      s.x += s.vx * k;
      s.y += s.vy * k;
      s.rot += s.spin * k;
      const t = s.life / s.maxLife;
      if (s.isCan) {
        drawCan(frontCtx, s.x, s.y, s.size, s.rot, Math.min(1, t * 1.5));
      } else {
        frontCtx.globalCompositeOperation = 'lighter';
        frontCtx.globalAlpha = t;
        frontCtx.fillStyle = s.color;
        frontCtx.beginPath();
        frontCtx.arc(s.x, s.y, s.size * (0.5 + t), 0, Math.PI * 2);
        frontCtx.fill();
        frontCtx.globalCompositeOperation = 'source-over';
        frontCtx.globalAlpha = 1;
      }
    }
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);

  return { burst };
}
