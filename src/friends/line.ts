/** What another player last said. Whatever `card` holds comes from outside: read it with `readCard`. */
export interface Heard { readonly id: string; readonly card: unknown; /** When it came, by `clock`. */ readonly at: number }
/**
 * The way to the friends in one room. Everybody keeps one card there, and always sends all of it: what gets
 * lost is made good by the next one, and who comes late or comes back needs nothing repeated.
 */
export interface Line {
  /** Is there a connection right now? It comes back by itself. */
  readonly open: boolean;
  /** Why there will be none: the room is full, or this page may not talk to others. */
  readonly refused: 'full' | 'closed' | null;
  /** The others, without this player. */
  others(): readonly Heard[];
  send(card: object): void;
  close(): void;
}
/** Milliseconds on the clock that every line stamps with. */
export const clock = () => performance.now();
