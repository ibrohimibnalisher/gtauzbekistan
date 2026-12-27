/** A phone or a tablet: played with the fingers, and with a weaker graphics chip than a computer's. */
export const TOUCH = typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches && navigator.maxTouchPoints > 0;
/** What the fingers hold down on the driving screen. */
export interface Fingers { steer: number; gas: boolean; brake: boolean; handbrake: boolean; nitro: boolean; horn: boolean; /** On foot: which way the round pad is pushed, -1 to 1 each. */ stick: { x: number; y: number } }
export const released = (): Fingers => ({ steer: 0, gas: false, brake: false, handbrake: false, nitro: false, horn: false, stick: { x: 0, y: 0 } });

/** How far off its middle the pad still means straight on, and where the wheel is fully over. Shares of the pad's half. */
const STRAIGHT = 0.1, FULL = 0.8, LEAST = 0.3;
/** Steering for a finger that is `off` the middle of the pad, from -1 (left edge) to 1 (right edge). */
export function steerAt(off: number) {
  const a = Math.abs(off); if (a < STRAIGHT) return 0;
  return Math.sign(off) * Math.min(1, LEAST + ((a - STRAIGHT) / (FULL - STRAIGHT)) * (1 - LEAST));
}
/** A narrow, upright picture would show only the road ahead, so the lens opens until the street fits. Degrees, top to bottom. */
export function lensFor(lens: number, aspect: number) {
  const half = Math.tan((lens * Math.PI) / 360); if (aspect >= 1) return lens;
  return (Math.atan(Math.max(half, Math.min(0.87, 0.42 / aspect))) * 360) / Math.PI;
}
/** Fills the screen and lies down with the phone, where the browser lets a page do so. Call it from a tap. */
export async function fillScreen() {
  try {
    if (!document.fullscreenElement && document.fullscreenEnabled) await document.documentElement.requestFullscreen({ navigationUI: 'hide' });
    if (document.fullscreenElement) await (screen.orientation as ScreenOrientation & { lock?(o: string): Promise<void> }).lock?.('landscape');
  } catch { /* plays as well in the page */ }
}
