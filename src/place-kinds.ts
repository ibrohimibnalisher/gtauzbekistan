import type { Key } from './i18n';
import type { PlaceKind } from './places';

/** What a kind of place looks like on the maps and above itself, and how the player finds the nearest one. */
interface Look {
  /** The name over the door. All of them exist only in this game. */
  brand: string;
  color: string; /** In a 24 by 24 box. */ path: string;
  nearest: Key;
  /** The letter that leads there, and the gamepad button where there is a free one. */
  letter: string; pad?: number;
}
/** Everything the screen, the keys and the maps know of each kind, in the order of the buttons. */
export const PLACE_LOOKS: Record<PlaceKind, Look> = {
  station: { brand: 'Alanga', color: '#6fe0a0', nearest: 'nearestStation', letter: 'G', pad: 14,
    path: 'M5 20V5a1 1 0 0 1 1-1h7a1 1 0 0 1 1 1v15M3.500 20h12M7.500 7.500h4v3h-4zM14 11h2a1 1 0 0 1 1 1v4.500a1.700 1.700 0 0 0 3.400 0V9L17 5.500' },
  workshop: { brand: 'Sozgar', color: '#ffa45c', nearest: 'nearestWorkshop', letter: 'T', pad: 15,
    path: 'M20 7.500a5 5 0 0 1-6.800 5L7.500 18.200a2 2 0 0 1-2.800-2.800L10.500 9.700a5 5 0 0 1 6-6.200L13.800 6.300l.6 2.800 2.800.6z' },
  showroom: { brand: 'Jilov', color: '#7cc7ff', nearest: 'nearestShowroom', letter: 'U',
    path: 'M3.500 16.500v-4L6 7h12l2.500 5.500v4zM3.500 12.500h17M7 16.500v2.500M17 16.500v2.500' },
};
export const PLACE_KINDS = Object.keys(PLACE_LOOKS) as PlaceKind[];
export const isPlaceKind = (s: string): s is PlaceKind => s in PLACE_LOOKS;
/** A round mark with its centre at the origin. */
export function drawPlaceIcon(g: CanvasRenderingContext2D, kind: PlaceKind, r: number) {
  const { color, path } = PLACE_LOOKS[kind], k = (r * 1.25) / 24;
  g.fillStyle = color; g.strokeStyle = '#12282c'; g.lineWidth = r * 0.2; g.beginPath(); g.arc(0, 0, r, 0, 7); g.stroke(); g.fill();
  g.save(); g.scale(k, k); g.translate(-12, -12); g.lineWidth = 2.4; g.lineCap = g.lineJoin = 'round'; g.stroke(new Path2D(path)); g.restore();
}
