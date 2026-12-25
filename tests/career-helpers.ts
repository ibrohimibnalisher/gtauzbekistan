import type { Career, CareerEvent } from '../src/career/career';
/** Drives `km` far away from any checkpoint. */
export function drive(career: Career, km: number, days = 0): CareerEvent[] {
  const events: CareerEvent[] = [], seconds = 1, steps = Math.round((km * 1000) / 20);
  for (let i = 0; i < steps; i++) events.push(...career.advance({ seconds, days: days / steps }, { x: 5000 + i * 20, z: 5000, kmh: 72, impact: 0 }, () => 'green'));
  return events;
}
export const crash = (career: Career, impact: number) => career.advance({ seconds: 1 / 60, days: 0 }, { x: 9000, z: 9000, kmh: 0, impact }, () => 'green');
export const wait = (career: Career, days: number) => career.advance({ seconds: 0, days }, { x: 9000, z: 9000, kmh: 0, impact: 0 }, () => 'green');
