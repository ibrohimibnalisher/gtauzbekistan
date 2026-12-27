import { clock, type Heard, type Line } from './line';

/** The server closes with this when the room is full, see server/hall.mjs. */
const FULL = 4001;
/** Seconds between two tries to get the connection back, the first and the last. */
const AGAIN = { first: 0.5, most: 5 };
/** Through the game's own server (server/): it passes every card on and keeps the last one of each for newcomers. */
export class SocketLine implements Line {
  private ws: WebSocket | null = null; private all = new Map<string, Heard>(); private closed = false; private pause = AGAIN.first; private timer = 0; refused: 'full' | null = null;
  constructor(private url: string) { this.connect(); }
  get open() { return this.ws?.readyState === WebSocket.OPEN; }
  others() { return [...this.all.values()]; }
  send(card: object) { if (this.open) this.ws!.send(JSON.stringify(card)); }
  close() { this.closed = true; clearTimeout(this.timer); this.ws?.close(); this.ws = null; this.all.clear(); }
  private connect() {
    const ws = (this.ws = new WebSocket(this.url)); let fresh = true;
    ws.onmessage = ({ data }) => {
      if (this.ws !== ws || typeof data !== 'string') return; this.pause = AGAIN.first;
      // Each message is a list of [id, card as text]; without a card that one has left. The first one tells of everybody who is there.
      try { const news = JSON.parse(data) as [string, string?][]; if (fresh) { this.all.clear(); fresh = false; } for (const [id, card] of news) if (card === undefined) this.all.delete(id); else this.all.set(id, { id, card: JSON.parse(card), at: clock() }); } catch { /* not from our server */ }
    };
    ws.onclose = ({ code }) => { if (this.closed || this.ws !== ws) return; if (code === FULL) { this.refused = 'full'; return; } this.timer = window.setTimeout(() => this.connect(), this.pause * 1000); this.pause = Math.min(AGAIN.most, this.pause * 1.6); };
  }
}

/** What the game uses of the `room` a page on claude.ai offers. */
interface ClaudePeer { peer: string; sameTab: boolean; presence: Readonly<Record<string, unknown>> }
interface ClaudeRoom { join(name: string): Promise<NamedRoom> }
interface NamedRoom { presence(patch: Record<string, unknown>): Promise<void>; onPeers(f: (change: { joined: readonly ClaudePeer[]; updated: readonly ClaudePeer[]; left: readonly ClaudePeer[] }) => void, failed?: () => void): () => void; connected(): boolean; leave(): Promise<void> }
type Claude = { use(name: 'room'): Promise<ClaudeRoom | null> };
export const claudePage = () => (globalThis as unknown as { claude?: Claude }).claude;
/** Between people who have the game's page on claude.ai open: it needs no server. */
export class ClaudeLine implements Line {
  private room: NamedRoom | null = null; private all = new Map<string, Heard>(); private closed = false; private tried = -1e9; private trying = false;
  refused: 'closed' | null = null;
  constructor(private page: Claude, private code: string) { void this.join(); }
  get open() { if (!this.room && !this.trying && clock() - this.tried > AGAIN.most * 1000) void this.join(); return !!this.room?.connected(); }
  others() { return [...this.all.values()]; }
  send(card: object) { this.room?.presence({ card }).catch(() => { /* the next card makes it good */ }); }
  close() { this.closed = true; this.all.clear(); this.room?.leave().catch(() => {}); this.room = null; }
  private async join() {
    if (this.closed || this.refused) return; this.trying = true;
    try {
      const all = await this.page.use('room'); if (!all) { this.refused = 'closed'; return; } const room = await all.join(`poyga-${this.code.toLowerCase()}`); if (this.closed) { void room.leave(); return; }
      this.room = room; this.all.clear(); room.onPeers(({ joined, updated, left }) => { for (const p of [...joined, ...updated]) if (!p.sameTab && p.presence.card) this.all.set(p.peer, { id: p.peer, card: p.presence.card, at: clock() }); for (const p of left) this.all.delete(p.peer); }, () => { if (this.room === room) this.room = null; });
    } catch (e) { if (['not_permitted', 'not_granted'].includes((e as { code?: string }).code ?? '')) this.refused = 'closed'; } finally { this.trying = false; this.tried = clock(); }
  }
}
