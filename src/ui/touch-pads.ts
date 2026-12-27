import { t, type Key } from '../i18n';
import { steerAt, type Fingers } from '../touch';
import { h } from './dom';

const svg = (d: string) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const ICON = {
  left: svg('<path d="M15 4l-8 8 8 8"/>'), right: svg('<path d="M9 4l8 8-8 8"/>'),
  gas: svg('<rect x="8" y="2.500" width="8" height="16" rx="2.500"/><path d="M11 7h2M11 10.500h2M11 14h2M6 21.500h12"/>'), brake: svg('<rect x="3.500" y="6" width="17" height="10" rx="2.500"/><path d="M8 9v4M12 9v4M16 9v4M12 16v5.500"/>'),
  handbrake: svg('<circle cx="12" cy="12" r="6"/><path d="M10.200 15V9h2.300a1.700 1.700 0 0 1 0 3.400h-2.300M3.800 6a10 10 0 0 0 0 12M20.200 6a10 10 0 0 1 0 12"/>'), nitro: svg('<path d="M13 2.500L5.500 13.500H11l-1 8 8-11.500h-5.500z"/>'), run: svg('<circle cx="14.500" cy="4" r="1.800"/><path d="M7 9.500l4-2.500 3.500 2-2.500 5 3.500 2.500-1 4.500M12 14l-2.500 3H6M14.500 9l2 2.500h2.500"/>'), horn: svg('<path d="M3 10v4h4l9 4.500v-13L7 10zM19.500 9.500a4 4 0 0 1 0 5"/>'),
};

/** Follows every finger that went down on `el`, wherever it slides. `at` gets their places as shares of the element's size, none once all are up. */
function track(el: HTMLElement, at: (points: { x: number; y: number }[]) => void) {
  const down = new Map<number, { x: number; y: number }>(), tell = (e: PointerEvent, on: boolean) => { const r = el.getBoundingClientRect(); if (on) down.set(e.pointerId, { x: (e.clientX - r.left) / r.width, y: (e.clientY - r.top) / r.height }); else down.delete(e.pointerId); at([...down.values()]); };
  el.addEventListener('pointerdown', (e) => { e.preventDefault(); try { el.setPointerCapture(e.pointerId); } catch { /* the finger is up already */ } tell(e, true); });
  el.addEventListener('pointermove', (e) => { if (down.has(e.pointerId)) tell(e, true); });
  for (const k of ['pointerup', 'pointercancel', 'lostpointercapture'] as const) el.addEventListener(k, (e) => { if (down.has(e.pointerId)) tell(e, false); });
  el.addEventListener('contextmenu', (e) => e.preventDefault()); return el;
}

/** Steering under the left thumb, pedals under the right one, and the lesser buttons above the pedals. */
export function touchPads(f: Fingers): HTMLElement[] {
  const face = (icon: keyof typeof ICON, label: Key, cls: string) => h('div', { class: `pad ${cls}`, role: 'button', 'aria-label': t(label), html: ICON[icon] }), lit = (e: HTMLElement, on: boolean) => e.classList.toggle('on', on);
  const left = face('left', 'steerLeft', 'to-left'), right = face('right', 'steerRight', 'to-right');
  const steer = track(h('div', { class: 'steer' }, left, right), (p) => { f.steer = p.length ? steerAt(p[p.length - 1].x * 2 - 1) : 0; lit(left, f.steer < 0); lit(right, f.steer > 0); });
  // One thumb works both pedals: it may slide from one to the other.
  const brake = face('brake', 'pedalBrake', 'brake'), gas = face('gas', 'pedalGas', 'gas');
  const pedals = track(h('div', { class: 'pedals' }, brake, gas), (p) => { f.brake = p.some((q) => q.x < 0.5); f.gas = p.some((q) => q.x >= 0.5); lit(brake, f.brake); lit(gas, f.gas); });
  const hold = (k: 'handbrake' | 'nitro' | 'horn', label: Key) => { const e = face(k, label, k); return track(e, (p) => { f[k] = p.length > 0; lit(e, f[k]); }); };
  const knob = h('i'), stick = track(h('div', { class: 'stick', role: 'button', 'aria-label': t('walkPad') }, knob), (p) => { let x = 0, y = 0; if (p.length) { const q = p[p.length - 1]; x = q.x * 2 - 1; y = q.y * 2 - 1; const l = Math.max(1, Math.hypot(x, y)); x /= l; y /= l; } f.stick = Math.hypot(x, y) < 0.15 ? { x: 0, y: 0 } : { x, y }; knob.style.transform = `translate(${x * 42}px,${y * 42}px)`; });
  const run = face('run', 'runPad', 'run'); track(run, (p) => { f.nitro = p.length > 0; lit(run, f.nitro); });
  return [stick, run, steer, h('div', { class: 'extras' }, hold('horn', 'kHorn'), hold('handbrake', 'kHand'), hold('nitro', 'kNitro')), pedals];
}
