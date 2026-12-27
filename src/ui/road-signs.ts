import type { SignId } from '../exam/questions';

/** Road signs, drawn here from their description in the rules. The second row stands in the yard only. */
export type SignFace = SignId | 'limit20' | 'limit40' | 'limitEnd' | 'gate' | 'parking' | 'hill';
const RED = '#d3222b', BLUE = '#1763b5', INK = '#15181a', WHITE = '#fff';
const triangle = (inner: string) => `<path d="M50 8L95 86H5z" fill="${WHITE}" stroke="${RED}" stroke-width="9" stroke-linejoin="round"/>${inner}`;
const ring = (inner: string, fill = WHITE) => `<circle cx="50" cy="50" r="43" fill="${fill}" stroke="${RED}" stroke-width="9"/>${inner}`;
const square = (inner: string, fill = BLUE) => `<rect x="6" y="6" width="88" height="88" rx="8" fill="${fill}" stroke="${WHITE}" stroke-width="3"/>${inner}`;
const number = (n: number) => `<text x="50" y="66" text-anchor="middle" font-family="Arial,sans-serif" font-weight="700" font-size="44" fill="${INK}">${n}</text>`;
/** Somebody walking, `k` times as large, standing on (x, y). */
const walker = (x: number, y: number, k: number, fill = INK) => `<g transform="translate(${x} ${y}) scale(${k})" fill="none" stroke="${fill}" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"><circle cx="1" cy="-37" r="4.500" fill="${fill}" stroke="none"/><path d="M0 -30L-1 -16L-9 0M-1 -16L7 -8L9 0M0 -28L-9 -20L-10 -13M0 -28L8 -21L14 -20"/></g>`;
const car = (x: number, fill: string) => `<g transform="translate(${x} 50)" fill="${fill}"><path d="M-11 3l3 -11h16l3 11v12h-22z"/><rect x="-10" y="14" width="5" height="5"/><rect x="5" y="14" width="5" height="5"/><path d="M-6 -5h12l2 7h-16z" fill="${WHITE}"/></g>`;
const FACES: Record<SignFace, string> = {
  stop: `<path d="M31 5H69L95 31V69L69 95H31L5 69V31z" fill="${RED}" stroke="${WHITE}" stroke-width="4"/><text x="50" y="61" text-anchor="middle" font-family="Arial,sans-serif" font-weight="700" font-size="31" fill="${WHITE}">STOP</text>`,
  giveWay: `<path d="M50 92L5 14H95z" fill="${WHITE}" stroke="${RED}" stroke-width="10" stroke-linejoin="round"/>`,
  mainRoad: `<path d="M50 4L96 50L50 96L4 50z" fill="${WHITE}" stroke="${INK}" stroke-width="2" stroke-linejoin="round"/><path d="M50 19L81 50L50 81L19 50z" fill="#ffc61a"/>`,
  noEntry: `<circle cx="50" cy="50" r="46" fill="${RED}"/><rect x="18" y="41" width="64" height="18" rx="2" fill="${WHITE}"/>`,
  noOvertaking: ring(car(34, RED) + car(66, INK)), limit50: ring(number(50)), limit20: ring(number(20)), limit40: ring(number(40)),
  limitEnd: `<circle cx="50" cy="50" r="45" fill="${WHITE}" stroke="${INK}" stroke-width="2"/><text x="50" y="66" text-anchor="middle" font-family="Arial,sans-serif" font-weight="700" font-size="44" fill="#8d9498">40</text><path d="M24 84L84 24M17 77L77 17M31 90L90 31" stroke="${INK}" stroke-width="4"/>`,
  crossing: square(`<path d="M50 18L84 80H16z" fill="${WHITE}"/>${walker(50, 73, 0.95)}<path d="M29 77h6M41 77h6M53 77h6M65 77h6" stroke="${INK}" stroke-width="4"/>`),
  children: triangle(walker(42, 76, 0.95) + walker(63, 76, 0.72)), hill: triangle(`<path d="M22 78L74 78L74 50z" fill="${INK}"/><text x="42" y="58" text-anchor="middle" font-family="Arial,sans-serif" font-weight="700" font-size="17" fill="${INK}">15%</text>`),
  railway: triangle(`<g fill="${INK}"><path d="M30 60h28v-14h14v24h-42z"/><path d="M34 60v-10h6v10zM61 50h7v7h-7z"/><rect x="28" y="66" width="46" height="4"/><circle cx="37" cy="73" r="4.500"/><circle cx="50" cy="73" r="4.500"/><circle cx="65" cy="73" r="4.500"/><circle cx="36" cy="43" r="4"/><circle cx="44" cy="38" r="5"/></g>`),
  gate: triangle(`<path d="M32 76V50M44 76V50M56 76V50M68 76V50M27 57H73M27 68H73" stroke="${INK}" stroke-width="5" stroke-linecap="square"/>`),
  noStopping: ring('<path d="M20 20L80 80M80 20L20 80" stroke="#d3222b" stroke-width="9"/>', BLUE), noParking: ring('<path d="M20 20L80 80" stroke="#d3222b" stroke-width="9"/>', BLUE),
  roundabout: `<circle cx="50" cy="50" r="46" fill="${BLUE}"/><g fill="none" stroke="${WHITE}" stroke-width="8">${[0, 120, 240].map((a) => `<g transform="rotate(${a} 50 50)"><path d="M29 38A24 24 0 0 1 62 29"/><path d="M60 17L76 34L56 40z" fill="${WHITE}" stroke="none"/></g>`).join('')}</g>`,
  greenArrow: `<rect x="22" y="4" width="34" height="92" rx="8" fill="${INK}"/><circle cx="39" cy="21" r="12" fill="#ff3b30"/><circle cx="39" cy="50" r="12" fill="#3a3320"/><circle cx="39" cy="79" r="12" fill="#17352a"/><rect x="54" y="62" width="34" height="34" rx="8" fill="${INK}"/><path d="M61 79h16M71 71l9 8l-9 8" fill="none" stroke="#2fe08a" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>`,
  residential: `<rect x="3" y="16" width="94" height="68" rx="7" fill="${BLUE}" stroke="${WHITE}" stroke-width="3"/><path d="M56 47l15 -14l15 14v26h-30z" fill="${WHITE}"/><rect x="66" y="58" width="9" height="15" fill="${BLUE}"/>${walker(22, 73, 0.8, WHITE)}${walker(40, 73, 0.55, WHITE)}`,
  parking: square(`<text x="50" y="76" text-anchor="middle" font-family="Arial,sans-serif" font-weight="700" font-size="72" fill="${WHITE}">P</text>`),
};
export const signSvg = (id: SignFace, size = 100) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" width="${size}" height="${size}">${FACES[id]}</svg>`;
