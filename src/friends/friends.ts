import type { CarId } from '../career/rules';
import type { Seat } from '../race/guest';
import { canRace } from '../race/rules';
import { clock, type Line } from './line';
import { ClaudeLine, claudePage, SocketLine } from './lines';
import { Party, type Keep } from './party';
import { newCode, readCode, RETURN } from './rules';

/** Where the game and its server are on the internet; empty until there is one. A build for another place sets VITE_FRIENDS_HOME. */
export const HOME: string = import.meta.env.VITE_FRIENDS_HOME ?? '';
/** Kept while the tab is open, so that a player who reloads the page is still the same one. */
const KEY = 'toshkent-friends';
interface Stored { who: string; room?: { code: string; at: number; keep: Keep } }
const read = (): Stored => { try { const s = JSON.parse(sessionStorage.getItem(KEY) ?? ''); if (typeof s?.who === 'string') return s; } catch { /* nothing there, or the browser forbids it */ } return { who: Array.from(crypto.getRandomValues(new Uint8Array(12)), (b) => (b % 36).toString(36)).join('') }; };

/** The room this player is in, if any, and the way there. */
export class Friends {
  party: Party | null = null; code = ''; private stored = read(); private saved = 0;
  constructor() {
    // The picture stops while the page is hidden, but the friends should still hear that this player is there.
    setInterval(() => this.tick(), 500); addEventListener('pagehide', () => this.store()); this.write();
  }
  /** Is there any way to others from this copy of the game? */
  get possible() { return !!claudePage() || !!HOME; }
  /** The room to go to at once: that of the link, or the one this player was in when the page was closed. */
  get invited(): string | null { const code = readCode(location.hash), { room } = this.stored; return location.hash.startsWith('#xona=') && code ? code : room && Date.now() - room.at < RETURN ? room.code : null; }
  /** A link that opens the game in this room, where the game has an address of its own. */
  get link() { return this.party && HOME ? `${HOME}/#xona=${this.code}` : null; }
  open(me: Omit<Seat, 'who'>, code: string | null, race: { track?: string; laps?: 1 | 3 | 4 | 5 } = {}) {
    this.leave(false); const { room } = this.stored, keep = code && room?.code === code && Date.now() - room.at < RETURN ? room.keep : null; this.code = code ?? newCode(); const page = claudePage(), line: Line = page ? new ClaudeLine(page, this.code) : new SocketLine(`${HOME.replace(/^http/, 'ws')}/room/${this.code}`);
    this.party = new Party(line, { ...me, who: this.stored.who }, clock, { founder: !code, keep, ...race }); this.store(); return this.party;
  }
  leave(forget = true) { this.party?.leave(); this.party = null; if (!forget) return; delete this.stored.room; this.write(); if (location.hash.startsWith('#xona=')) history.replaceState(null, '', location.pathname + location.search); }
  tick() { if (!this.party) return; this.party.tick(); if (clock() - this.saved > 1000) this.store(); }
  private store() { if (!this.party) return; this.saved = clock(); this.stored.room = { code: this.code, at: Date.now(), keep: this.party.keep() }; this.write(); }
  private write() { try { sessionStorage.setItem(KEY, JSON.stringify(this.stored)); } catch { /* then a reload makes a new player */ } }
}
/** A car that may race: the one on show, or a small one instead. */
export const racing = (id: CarId): CarId => (canRace(id) ? id : 'tikan');
