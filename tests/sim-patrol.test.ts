import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { Career } from '../src/career/career';
import { stopLines, type Checkpoint } from '../src/career/checkpoints';
import { loadCareer, saveCareer } from '../src/career/save';
import { Sim, type SimEvent } from '../src/sim';
import { along, CityMap, laneOffset } from '../src/world/data';
import { signalColor } from '../src/world/signals';
import { rng } from './rng';

const map = new CityMap(JSON.parse(readFileSync('tests/fixtures/centre.json', 'utf8')));
/** Three lanes one way for 870 m, limit 60, with no camera, radar or traffic light. */
const avenue = map.arcs[5274];

/** The player at `s` metres along the avenue and one patrol, `gap` metres behind and facing the same way. */
function scene({ s = 60, gap = 30, career = new Career([]) } = {}) {
  const sim = new Sim(map, rng(7), { career, places: [] }); sim.command({ do: 'traffic', count: 1 });
  const at = { s, side: laneOffset(avenue, 0) }, put = (kmh: number) => { const p = along(avenue, at.s, at.side); sim.car.place(p.x, p.z, p.h); sim.car.u = kmh / 3.6; };
  put(0); while (!sim.traffic.cars.length) sim.step(1 / 30, { throttle: 0, brake: 0, steer: 0, handbrake: true, nitro: false }); sim.drain();
  const patrol = sim.traffic.cars[0]; sim.traffic.seat(patrol, avenue, s - gap);
  /** Holds this speed along the avenue; `side` moves the car towards the kerb. */
  const drive = (seconds: number, kmh: number, side = at.side) => {
    const ev: SimEvent[] = [], dt = 1 / 30;
    for (let i = 0; i < seconds / dt; i++) {
      at.side += Math.max(-0.05, Math.min(0.05, side - at.side)); put(kmh);
      sim.step(dt, { throttle: 0, brake: 0, steer: 0, handbrake: kmh === 0, nitro: false }); at.s += (kmh / 3.6) * dt; ev.push(...sim.drain());
    }
    return ev;
  };
  return { sim, patrol, drive, at };
}
const types = (ev: SimEvent[]) => ev.map((e) => e.type);
const fines = (ev: SimEvent[]) => ev.flatMap((e) => (e.type === 'fined' ? [e.fine.offence] : []));

describe('patrol', () => {
  it('drives in the traffic', () => { expect(scene().patrol.patrol).toBe(true); });
  it('signals a speeding player it can see to stop, and says why', () => {
    const { sim, drive } = scene(), ev = drive(4, 90);
    expect(ev.filter((e) => e.type === 'patrolSignal')).toMatchObject([{ offence: 'speeding', limit: 60 }]); expect(sim.patrol.stop).toMatchObject({ offence: 'speeding', phase: 'signal' }); expect(fines(ev)).toEqual([]);
  });
  it('writes the fine and its reason to the same record once the player has pulled over, then lets them go', () => {
    const { sim, patrol, drive, at } = scene(); drive(3, 90); drive(1.5, 40, at.side + 0.8); const ev = drive(26, 0);
    expect(fines(ev)).toEqual(['speeding']); expect(sim.career.state.fines).toMatchObject([{ offence: 'speeding', limit: 60, amount: 3000, penaltyPoints: 2 }]);
    expect(types(ev)).toContain('patrolDone'); expect(sim.patrol.stop).toBeNull(); expect(patrol.chase).toBe(false); expect(sim.career.state.stop).toBeNull();
    expect(types(drive(4, 50))).not.toContain('patrolSignal');
  });
  it('drives up behind a player who stops, without touching the car', () => {
    const { sim, patrol, drive, at } = scene({ gap: 25 }); drive(4, 90); const side = at.side + 0.8; let near = Infinity, ev: SimEvent[] = [];
    for (let i = 0; i < 100 && sim.patrol.stop; i++) { ev.push(...drive(0.2, 0, side)); near = Math.min(near, Math.hypot(patrol.x - sim.car.x, patrol.z - sim.car.z)); }
    expect(near).toBeLessThan(16); expect(near).toBeGreaterThan(5); expect(types(ev)).not.toContain('crash');
  });
  it('sends an inspector to the window on foot, who walks round the car and back to the patrol', () => {
    const { sim, patrol, drive, at } = scene(); drive(3, 90); drive(1.5, 40, at.side + 0.8); const seen: string[] = []; let through = 0, window = Infinity;
    for (let i = 0; i < 400; i++) {
      drive(0.1, 0); const o = sim.patrol.inspector, c = sim.car, phase = sim.patrol.stop?.phase ?? 'over'; if (seen.at(-1) !== phase) seen.push(phase); if (!o) continue; expect(patrol.v).toBeLessThan(2);
      const dx = o.x - c.x, dz = o.z - c.z, on = dx * Math.cos(c.yaw) + dz * Math.sin(c.yaw), off = dz * Math.cos(c.yaw) - dx * Math.sin(c.yaw); if (Math.abs(on) < c.spec.length / 2 && Math.abs(off) < c.spec.width / 2) through++; if (phase === 'writing') window = Math.hypot(on, off + c.spec.width / 2);
    }
    expect(seen).toEqual(['waiting', 'walking', 'greeting', 'writing', 'over']); expect(through).toBe(0); expect(window).toBeLessThan(1); expect(sim.patrol.inspector).toBeNull(); expect(patrol.halt).toBe(false);
  });
  it('hunts a player who does not stop with a second car, fines them twice, and gives up in the end', () => {
    const { sim, patrol, drive } = scene(), ev = drive(28, 90); expect(types(ev)).toContain('patrolHunt'); expect(sim.traffic.cars.filter((c) => c.chase)).toHaveLength(2); expect(fines(ev)).toEqual([]);
    ev.push(...drive(95, 10)); expect(fines(ev)).toEqual(['speeding', 'ignoredStop']); expect(types(ev)).toContain('patrolLost'); expect(sim.career.state.penaltyPoints).toBe(6); expect(sim.patrol.stop).toBeNull(); expect(patrol.chase).toBe(false);
    expect(types(ev).filter((t) => t === 'patrolSignal')).toHaveLength(1);
  });
  it('fines a hunted player who stops after all for both, at the window', () => {
    const { sim, drive } = scene(); drive(28, 90); const ev = drive(40, 0); expect(fines(ev)).toEqual(['speeding', 'ignoredStop']); expect(types(ev)).toContain('patrolDone'); expect(sim.traffic.cars.some((c) => c.chase)).toBe(false);
  });
  it('takes driving off from the inspector for a refusal', () => {
    const { sim, drive, at } = scene(); drive(3, 90); drive(1.5, 40, at.side + 0.8); for (let i = 0; i < 300 && sim.patrol.stop?.phase !== 'greeting'; i++) drive(0.1, 0);
    expect(types(drive(1, 60))).toContain('patrolHunt'); expect(sim.patrol.stop?.phase).toBe('hunt');
  });
  it.each([[65.4, 1000], [80.4, 3000]])('prices %s km/h in a 60 zone by the speed driven, not by the rounded one on show', (kmh, amount) => {
    const { sim, drive } = scene(); expect(types(drive(4, kmh))).toContain('patrolSignal'); drive(26, 0);
    expect(sim.career.state.fines).toMatchObject([{ offence: 'speeding', kmh: Math.floor(kmh), amount }]);
  });
  it('leaves a careful driver alone, and one who slows down at once', () => {
    expect(types(scene().drive(20, 62))).toEqual([]);
    const { drive } = scene(); expect(types([...drive(1.2, 90), ...drive(6, 58)])).toEqual([]);
  });
  it('does not see a player far away, behind it, or behind a building', () => {
    expect(types(scene({ gap: 200 }).drive(5, 75))).toEqual([]);
    const { patrol, sim, drive } = scene({ s: 60, gap: -12 }); for (let i = 0; i < 40; i++) { sim.traffic.seat(patrol, avenue, 400); patrol.yaw += Math.PI / 2; drive(0.1, 90); } expect(sim.patrol.stop).toBeNull();
    const sight = map.sight; map.sight = () => 0.5; const ev = scene().drive(5, 90); map.sight = sight; expect(types(ev)).toEqual([]);
  });
  it('fines the same speeding only once when a radar saw it first', () => {
    const p = along(avenue, 90), radar: Checkpoint = { id: 'r', kind: 'radar', x: p.x, z: p.z, heading: p.h, halfWidth: 6, limit: 60, street: ['A', 'B', 'C'], post: p };
    const ev = scene({ career: new Career([radar]) }).drive(12, 90); expect(fines(ev)).toEqual(['speeding']); expect(types(ev)).not.toContain('patrolSignal');
  });
  it('and when the patrol saw it first and a radar comes later', () => {
    const p = along(avenue, 200), radar: Checkpoint = { id: 'r', kind: 'radar', x: p.x, z: p.z, heading: p.h, halfWidth: 6, limit: 60, street: ['A', 'B', 'C'], post: p };
    const { drive } = scene({ career: new Career([radar]) }), ev = drive(8, 90); expect(types(ev)).toContain('patrolSignal'); expect([...fines(ev), ...fines(drive(26, 0))]).toEqual(['speeding']);
  });
  describe('and radars on the way', () => {
    const radars = (...at: number[]) => new Career(at.map((s): Checkpoint => { const p = along(avenue, s); return { id: `r${s}`, kind: 'radar', x: p.x, z: p.z, heading: p.h, halfWidth: 8, limit: 60, street: ['A', 'B', 'C'], post: p }; }));
    const amounts = (ev: SimEvent[]) => ev.flatMap((e) => (e.type === 'fined' && e.fine.offence === 'speeding' ? [e.fine.amount] : []));
    it('a signal for a little speeding does not pay for a lot of it', () => {
      const { sim, drive } = scene({ career: radars(250, 350) }), ev = drive(4, 67); expect(types(ev)).toContain('patrolSignal');
      expect(amounts(drive(6, 140))).toEqual([8000, 8000]); expect(sim.patrol.stop).not.toBeNull(); expect(amounts(drive(26, 0))).toEqual([1000]);
    });
    it('once the stop is over, a radar fines whoever still speeds', () => {
      const { sim, drive } = scene({ career: radars(780) }); drive(4, 90); drive(22, 90); drive(92, 2); expect(sim.patrol.stop).toBeNull();
      expect(sim.career.state.fines.map((f) => f.offence)).toEqual(['speeding', 'ignoredStop']); expect(amounts(drive(8, 90))).toEqual([3000]);
    });
    it('a stop for a red light does not forgive speeding, during it or after', () => {
      const career = radars(200, 780), { sim, patrol, drive } = scene({ career }); drive(0.1, 50);
      career.signalStop({ offence: 'redLight', kmh: 50, limit: 60, street: ['A', 'B', 'C'] }); sim.patrol.stop = { ...career.state.stop!, car: patrol, phase: 'signal', left: 1 }; patrol.chase = true;
      expect(amounts(drive(31, 90))).toEqual([3000, 3000]);
    });
  });
  it('writes the fine at once, without the extra one, when the player jumps elsewhere on the map', () => {
    const { sim, drive } = scene(); drive(4, 90); sim.command({ do: 'place', x: -722, z: -427 });
    expect(fines(sim.drain())).toEqual(['speeding']); expect(sim.patrol.stop).toBeNull(); expect(sim.career.state.stop).toBeNull();
  });
  it('keeps stopping a player who asks to be put back on the road', () => {
    const { sim, patrol, drive } = scene(); drive(4, 90); sim.command({ do: 'reset' });
    expect(fines(sim.drain())).toEqual([]); expect(sim.patrol.stop?.car).toBe(patrol); expect(sim.traffic.cars).toContain(patrol); expect(Math.hypot(patrol.x - sim.car.x, patrol.z - sim.car.z)).toBeGreaterThan(5);
    const still = { throttle: 0, brake: 0, steer: 0, handbrake: true, nitro: false }, ev: SimEvent[] = []; for (let i = 0; i < 900; i++) { sim.step(1 / 30, still); ev.push(...sim.drain()); } expect(fines(ev)).toEqual(['speeding']);
  });
  it('fines the driver, not the car: changing cars during a stop changes nothing', () => {
    const career = new Career([]); career.earn({ money: 1e6, xp: 1e5 }); career.buyCar('naqsh'); career.takeCar('tikan');
    const { sim, drive } = scene({ career }); drive(4, 90); sim.command({ do: 'take', id: 'naqsh' }); expect(sim.patrol.stop).not.toBeNull(); expect(fines(drive(26, 0))).toEqual(['speeding']);
  });
  it('ends with the fine when the traffic is turned off', () => { const { sim, drive } = scene(); drive(4, 90); sim.command({ do: 'traffic', count: 0 }); expect(fines(drive(0.2, 50))).toEqual(['speeding']); expect(sim.patrol.stop).toBeNull(); });
  describe('breaking off a stop late, after driving on for most of the chance to stop', () => {
    const late = () => { const g = scene(); g.drive(18, 90); expect(g.sim.patrol.stop).not.toBeNull(); g.sim.drain(); return g; }, both = ['speeding', 'ignoredStop'];
    it('by a jump across the map counts as not stopping', () => { const { sim } = late(); sim.command({ do: 'place', x: -722, z: -427 }); expect(fines(sim.drain())).toEqual(both); });
    it('by turning the traffic off, too', () => { const { sim, drive } = late(); sim.command({ do: 'traffic', count: 0 }); expect(fines(drive(0.2, 90))).toEqual(both); });
    it('by closing the game, too', () => {
      const { sim } = late(), store = new Map<string, string>(), storage = { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => void store.set(k, v) }; saveCareer(storage, sim.career);
      expect(fines(new Sim(map, rng(7), { career: loadCareer(storage, []).career }).drain())).toEqual(both);
    });
    it('but not once the player has stopped', () => { const { sim, drive } = late(); drive(1, 0); sim.command({ do: 'place', x: -722, z: -427 }); expect(fines(sim.drain())).toEqual(['speeding']); });
  });
  it('does not forget the fine when the game is closed during a stop', () => {
    const { sim, drive } = scene(); drive(4, 90); const store = new Map<string, string>(), storage = { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => void store.set(k, v) };
    saveCareer(storage, sim.career); const { career, status } = loadCareer(storage, []); expect(status).toBe('loaded');
    const again = new Sim(map, rng(7), { career }); expect(fines(again.drain())).toEqual(['speeding']); expect(career.state.stop).toBeNull(); expect(career.state.fines).toHaveLength(1);
  });
});

describe('patrol at a red light', () => {
  /** Drives over the stop line of a light without a camera while a patrol waits behind. */
  function cross(color: string, watched = true, cameras: Checkpoint[] = []) {
    const arc = map.arcs[400], s = Math.min(arc.signal!.s, arc.edge.len - 1), sim = new Sim(map, rng(7), { career: new Career(cameras), places: [] }); sim.command({ do: 'traffic', count: 1 });
    const still = { throttle: 0, brake: 0, steer: 0, handbrake: false, nitro: false }, put = (q: number, kmh: number) => { const p = along(arc, q, laneOffset(arc, 1)); sim.car.place(p.x, p.z, p.h); sim.car.u = kmh / 3.6; };
    put(s - 40, 0); while (!sim.traffic.cars.length) sim.step(1 / 30, still);
    while ([0.5, 1.5, 3, 4].some((d) => signalColor(arc.signal!.group, arc.signal!.phase, sim.time + d) !== color)) sim.time += 0.25;
    if (watched) sim.traffic.seat(sim.traffic.cars[0], arc, s - 55); else sim.traffic.seat(sim.traffic.cars[0], arc, 5); sim.drain();
    const ev: SimEvent[] = []; for (let q = s - 25; q < arc.edge.len - 0.5; q += 45 / 3.6 / 30) { put(q, 45); sim.step(1 / 30, still); ev.push(...sim.drain()); } return ev;
  }
  it('stops a player who runs the red light in front of it', () => { expect(cross('red')).toMatchObject([{ type: 'patrolSignal', offence: 'redLight' }]); });
  it('leaves it to the camera where there is one', () => {
    const line = stopLines(map).find((l) => l.id === `camera-${map.arcs[400].edge.id}-${map.arcs[400].dir}`)!, ev = cross('red', true, [{ ...line, post: line }]);
    expect(fines(ev)).toEqual(['redLight']); expect(types(ev)).not.toContain('patrolSignal');
  });
  it('lets a player pass on green', () => { expect(cross('green')).toEqual([]); });
  it('knows nothing of a red light run out of its sight', () => { expect(cross('red', false)).toEqual([]); });
});

describe('traffic around a stop', () => {
  it('drives round the player and the patrol standing at the roadside', () => {
    const { sim, patrol, drive, at } = scene({ s: 200 }); drive(3, 90); drive(1.5, 40, at.side + 0.9); for (let i = 0; i < 80 && patrol.v >= 0.1; i++) drive(0.1, 0);
    sim.traffic.target = 2; for (let i = 0; i < 50 && sim.traffic.cars.length < 2; i++) drive(0.1, 0); const o = sim.traffic.cars.find((c) => c !== patrol)!; o.patrol = false; o.kind = 0; o.len = 3.5; o.wid = 1.5; sim.traffic.seat(o, avenue, at.s - 60); o.v = 12;
    let near = Infinity, past = false; for (let i = 0; i < 150 && !past; i++) { drive(0.1, 0); near = Math.min(near, Math.hypot(o.x - sim.car.x, o.z - sim.car.z), Math.hypot(o.x - patrol.x, o.z - patrol.z)); past = o.s > at.s + 15; }
    expect(past).toBe(true); expect(near).toBeGreaterThan(1.8);
  });
});
