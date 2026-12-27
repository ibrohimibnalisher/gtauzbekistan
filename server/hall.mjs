// The rules of a room, apart from where it runs: every card is passed on to all the others, and the last one of each is kept for whoever comes later. What is in a card is the players' business (src/friends/card.ts).

/** Ten race; a few more places let somebody come back before the server has noticed that they were gone. */
export const PLACES = 14;
/** Letters in a card, and cards a second from one player: more than the game ever sends. */
const LONGEST = 6000, OFTEN = 30;

/** @typedef {{ send(text: string): void, close(code: number, why: string): void }} Socket */
export class Hall {
  /** @type {Map<Socket, { id: string, card: string | null, second: number, count: number }>} */
  guests = new Map();
  get full() { return this.guests.size >= PLACES; }
  /** @param {Socket} socket @param {string} id @param {boolean} known a guest from before this server woke up */
  enter(socket, id, known = false) {
    if (!known) socket.send(JSON.stringify([...this.guests.values()].filter((g) => g.card).map((g) => [g.id, g.card])));
    this.guests.set(socket, { id, card: null, second: 0, count: 0 });
  }
  /** @param {Socket} socket @param {unknown} text */
  hear(socket, text, now = Date.now()) {
    const g = this.guests.get(socket); if (!g) return; const second = Math.floor(now / 1000); if (second !== g.second) { g.second = second; g.count = 0; }
    if (typeof text !== 'string' || text.length > LONGEST || ++g.count > OFTEN) { socket.close(4002, 'too much'); this.leave(socket); return; }
    g.card = text; this.tell(socket, [g.id, text]);
  }
  /** @param {Socket} socket */
  leave(socket) { const g = this.guests.get(socket); if (!g) return; this.guests.delete(socket); this.tell(socket, [g.id]); }
  /** @param {Socket} from @param {string[]} news */
  tell(from, news) { const text = JSON.stringify([news]); for (const s of this.guests.keys()) if (s !== from) try { s.send(text); } catch { /* it is closing, and will leave by itself */ } }
}
