import type { Controls } from './car/physics';
import { PLACE_KINDS, PLACE_LOOKS } from './place-kinds';
import type { PlaceKind } from './places';
import { released, type Fingers } from './touch';
/** A kind of place as an action leads to the nearest one. */
export type Action = 'camera' | 'cabin' | 'map' | 'left' | 'right' | 'hazard' | 'lights' | 'high' | 'reset' | 'cruise' | 'pause' | 'taxi' | 'accept' | 'another' | 'door' | PlaceKind;
const KEYS: Record<string, Action> = { KeyC: 'camera', KeyV: 'cabin', KeyM: 'map', KeyZ: 'left', KeyB: 'right', KeyX: 'hazard', KeyL: 'lights', KeyF: 'high', KeyR: 'reset', KeyI: 'cruise', KeyP: 'taxi', KeyY: 'accept', KeyN: 'another', KeyE: 'door', Escape: 'pause', ...Object.fromEntries(PLACE_KINDS.map((k) => [`Key${PLACE_LOOKS[k].letter}`, k])) };
const PAD: [number, Action][] = [[3, 'camera'], [2, 'lights'], [4, 'left'], [5, 'right'], [8, 'map'], [9, 'pause'], [12, 'cabin'], [13, 'door'], ...PLACE_KINDS.flatMap((k): [number, Action][] => { const { pad } = PLACE_LOOKS[k]; return pad === undefined ? [] : [[pad, k]]; })];
/** Keyboard, gamepad and fingers. Actions fire once per press; held keys are read every frame. */
export class Input {
  private down = new Set<string>(); private pad: boolean[] = []; on: (a: Action) => void = () => {}; digit: (n: number) => void = () => {}; steerPad = 0; readonly fingers: Fingers = released();
  constructor() {
    addEventListener('keydown', (e) => { if (e.target instanceof HTMLInputElement) { if (e.code === 'Escape') this.on('pause'); return; } if (e.ctrlKey || e.metaKey || e.altKey) return; if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code) && !(e.target instanceof HTMLButtonElement && e.code === 'Space')) e.preventDefault(); if (!e.repeat) { this.down.add(e.code); const a = KEYS[e.code]; if (a) this.on(a); else if (/^Digit[1-9]$/.test(e.code)) this.digit(+e.code[5]); } });
    addEventListener('keyup', (e) => this.down.delete(e.code)); addEventListener('blur', () => this.down.clear());
  }
  clear() { this.down.clear(); Object.assign(this.fingers, released()); }
  held(...c: string[]) { return c.some((k) => this.down.has(k)); }
  read(): Controls & { horn: boolean; back: boolean; lookX: number; /** On foot, forward and to the right, -1 to 1 each. */ ahead: number; aside: number } {
    const n = (b: boolean) => (b ? 1 : 0); let throttle = n(this.held('KeyW', 'ArrowUp')), brake = n(this.held('KeyS', 'ArrowDown')), steer = n(this.held('KeyD', 'ArrowRight')) - n(this.held('KeyA', 'ArrowLeft')), handbrake = this.held('Space'), nitro = this.held('ShiftLeft', 'ShiftRight'), horn = this.held('KeyH'), back = this.held('KeyQ'), lookX = 0;
    let ahead = throttle - brake, aside = steer;
    const g = [...(navigator.getGamepads?.() ?? [])].find((p) => p?.mapping === 'standard');
    if (g) { const dz = (v: number) => (Math.abs(v) < 0.12 ? 0 : v), b = (i: number) => g.buttons[i]?.value ?? 0; throttle = Math.max(throttle, b(7)); brake = Math.max(brake, b(6)); const s = dz(g.axes[0]); if (s) steer = Math.sign(s) * Math.abs(s) ** 1.4; handbrake ||= b(0) > 0.5; nitro ||= b(1) > 0.5; horn ||= b(10) > 0.5; back ||= b(11) > 0.5; lookX = dz(g.axes[2]); if (s) aside = s; if (dz(g.axes[1])) ahead = -dz(g.axes[1]);
      for (const [i, a] of PAD) { const p = b(i) > 0.5; if (p && !this.pad[i]) this.on(a); this.pad[i] = p; } }
    const f = this.fingers; if (f.gas) throttle = 1; if (f.brake) brake = 1; if (f.steer) steer = f.steer; handbrake ||= f.handbrake; nitro ||= f.nitro; horn ||= f.horn; if (f.stick.x || f.stick.y) { ahead = -f.stick.y; aside = f.stick.x; }
    return { throttle, brake, steer, handbrake, nitro, horn, back, lookX, ahead, aside };
  }
}
