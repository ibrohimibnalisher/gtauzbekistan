/** What a public place is. The order is the one in tools/bake-venues.py. */
export const VENUE_KINDS = ['market', 'food', 'cafe', 'pharmacy', 'clothes', 'tech', 'goods', 'beauty', 'bank', 'hotel', 'gym', 'clinic', 'school', 'culture', 'mall'] as const;
export type VenueKind = (typeof VENUE_KINDS)[number];
/** Sign, kind, middle of the front (dm), direction it looks in (tenths of a degree), width and height of its wall (dm), and the full name where the sign is shorter. */
export type RawVenue = [string, number, number, number, number, number, number, string?];
/** A real shop, café or other public place on the front of a house. */
export interface Venue { id: number; sign: string; name: string; kind: VenueKind; x: number; z: number; heading: number; width: number; wall: number; /** Its door is part of the house itself, so no front is drawn for it. */ own?: true; /** Has a room upstairs one can go to by lift. */ upstairs?: true }

/** Doors of houses built by hand, where the open data puts the place on the wrong side. */
const DOORS: Record<string, Partial<Venue>> = { 'Hilton Tashkent City': { x: -2557.4, z: -349.1, heading: -1.4786, width: 14, wall: 6, own: true, upstairs: true }, 'Tumbler Bar & Lounge': { x: -2510.4, z: -344.7 } };
export const readVenues = (raw: readonly RawVenue[]): Venue[] => raw.map(([sign, kind, x, z, heading, width, wall, name], id) => ({ id, sign, name: name ?? sign, kind: VENUE_KINDS[kind], x: x / 10, z: z / 10, heading: (heading * Math.PI) / 1800, width: width / 10, wall: wall / 10, ...DOORS[name ?? sign] }));
/** The point `out` metres in front of the door and `side` metres to the right of someone who comes out of it. */
export const before = (v: Venue, out: number, side = 0) => { const c = Math.cos(v.heading), s = Math.sin(v.heading); return { x: v.x + c * out - s * side, z: v.z + s * out + c * side }; };
