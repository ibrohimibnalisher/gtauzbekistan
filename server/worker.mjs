// The game's server on Cloudflare: the game itself as files, and one Room for each code.
import { DurableObject } from 'cloudflare:workers';
import { Hall } from './hall.mjs';

const ROOM = /^\/room\/([A-Z2-9]{6})$/;
export default {
  async fetch(request, env) {
    const code = new URL(request.url).pathname.match(ROOM)?.[1]; if (!code) return new Response('Not found', { status: 404 });
    if (request.headers.get('upgrade') !== 'websocket') return new Response('A WebSocket is expected here', { status: 426 });
    return env.ROOMS.get(env.ROOMS.idFromName(code)).fetch(request);
  },
};
/** Sleeps while nobody talks, which costs nothing, and remembers who is connected but not their cards: those come again within a second. */
export class Room extends DurableObject {
  hall = new Hall();
  constructor(ctx, env) { super(ctx, env); for (const s of ctx.getWebSockets()) this.hall.enter(s, s.deserializeAttachment(), true); }
  async fetch() {
    const { 0: client, 1: server } = new WebSocketPair(), id = crypto.randomUUID();
    // 4001 tells the game not to try again, see src/friends/lines.ts.
    if (this.hall.full) { server.accept(); server.close(4001, 'full'); } else { this.ctx.acceptWebSocket(server); server.serializeAttachment(id); this.hall.enter(server, id); }
    return new Response(null, { status: 101, webSocket: client });
  }
  webSocketMessage(socket, text) { this.hall.hear(socket, text); }
  webSocketClose(socket, code) { this.hall.leave(socket); try { socket.close(code === 1005 || code === 1006 ? 1000 : code); } catch { /* closed already */ } }
  webSocketError(socket) { this.hall.leave(socket); }
}
