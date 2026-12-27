import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { Audio } from './audio';
import { CarPictures } from './car-pictures';
import { CarModel, type LightState } from './car/model';
import { Debris } from './car/debris';
import { loadCar, loaded, unload, type ReadyCar } from './car/ready';
import { carById, CARS, type CarSpec } from './car/specs';
import type { Autosave } from './career/autosave';
import type { Career, OwnedCar } from './career/career';
import type { CareerCommand } from './career/commands';
import type { CarId } from './career/rules';
import { CheckpointView } from './checkpoint-view';
import { Effects } from './effects';
import { li, setLang, t } from './i18n';
import type { ExerciseId } from './exam/ids';
import { Friends, racing } from './friends/friends';
import { cleanName, MOST } from './friends/rules';
import { YARD_CAR } from './exam/rules';
import type { TheoryCommand } from './exam/theory';
import type { YardView } from './exam/yard';
import { ExamView, yardLights } from './exam-view';
import { Input, type Action } from './input';
import { Pace, PLAINEST } from './pace';
import { PatrolView } from './patrol-view';
import { Guest } from './race/guest';
import type { RaceSetup, RaceView } from './race/race';
import { canRace, fieldFor, MAX_RIVALS, USUAL } from './race/rules';
import { trackById, TRACKS } from './race/track';
import { RaceView as RaceScene } from './race-view';
import { Sim, type SimEvent } from './sim';
import type { ServiceId } from './taxi/rules';
import type { TaxiCommand, TaxiView } from './taxi/taxi';
import { carAt } from './story/record';
import { EPISODES } from './story/episodes';
import type { StoryView } from './story/story';
import { StoryScene } from './story-scene';
import { TaxiScene } from './taxi-scene';
import { fillScreen, lensFor, TOUCH } from './touch';
import { castTraffic } from './traffic';
import { TrafficView, type Drawn } from './traffic-view';
import { careerNotice, isCareerEvent } from './ui/career-notices';
import type { RaceChoice } from './ui/race-dialog';
import { engaged } from './ui/taxi-look';
import { walkNotice } from './ui/walk-panel';
import { harmNotice, isTaxiEvent, taxiNotices } from './ui/taxi-notices';
import type { Host, Settings, UI } from './ui/ui';
import type { CityMap } from './world/data';
import { isPlaceKind } from './place-kinds';
import { PlaceView } from './place-view';
import { ceiling, lotLights, type PlaceKind } from './places';
import { Props, Trees } from './world/props';
import { wrap } from './world/route';
import { Sky } from './world/sky';
import { Rainfall } from './world/rainfall';
import { Town } from './world/town';
import { FIRST_COAT, WalkView } from './walk/walk-view';
import type { Walker } from './walk/walker';
import { tashkentWeather, WEATHER, type Weather } from './weather';

type Mode = 'menu' | 'drive' | 'pause';
const VIEWS = ['near', 'far', 'hood', 'cabin'] as const;
const QUALITY = { eco: { shadow: 1024, max: 1, reach: 300, near: 38, bloom: false }, auto: { shadow: 2048, max: 1.5, reach: 520, near: 60, bloom: true }, ultra: { shadow: 4096, max: 2, reach: 900, near: 95, bloom: true } };
/** "Auto" and "eco" on a phone: its chip draws a fifth of what a computer's does. */
const PHONE = { eco: { shadow: 0, max: 0.8, reach: 170, near: 18, bloom: false }, auto: { shadow: 1024, max: 1.5, reach: 260, near: 26, bloom: false }, ultra: QUALITY.auto };
const LOOKS = TOUCH ? PHONE : QUALITY;
const TRAFFIC = TOUCH ? [0, 9, 18, 32] : [0, 16, 34, 60];
/** How far a phone draws the city, lamp posts and traffic. A thicker haze hides where it ends. */
const SIGHT = { city: 1000, squares: 420, props: 230, cars: 240, haze: 0.0008 };
/** How far a computer keeps the city around the player. The haze beyond hides the rest. */
const CITY_REACH = 1100;
/** How far a computer draws lamp posts, benches and fences, from the finest city to the plainest. */
const PROPS_REACH = [600, 380, 260];
/** Seconds between two looks at the weather in Tashkent. */
const WEATHER_EVERY = 900;
/** Kinds of car the rivals of one race come in: each has to be loaded. */
const FIELD = TOUCH ? 2 : 4;
/** Seconds from the finish to the results. */
const AFTER = 3, /** and from the last word of an episode. */ AFTER_STORY = 1.2;
/** What the player does while a dialog is open. */
const HANDS_OFF = { throttle: 0, brake: 0, steer: 0, handbrake: false, nitro: false, horn: false, ahead: 0, aside: 0, lookX: 0, back: false };
const V = THREE.Vector3;

/** How far along a step (dx, dz) from a point one meets a box, 1 when never. */
const meets = (x: number, z: number, dx: number, dz: number, b: { x: number; z: number; w: number; d: number }) => { let lo = 0, hi = 1; for (const [p, v, c, r] of [[x, dx, b.x, b.w / 2 + 0.12], [z, dz, b.z, b.d / 2 + 0.12]]) { if (Math.abs(v) < 1e-6) { if (Math.abs(p - c) > r) return 1; continue; } const a = (c - r - p) / v, e = (c + r - p) / v; lo = Math.max(lo, Math.min(a, e)); hi = Math.min(hi, Math.max(a, e)); } return lo <= hi && lo > 0 ? lo : 1; };
/** Draws the core, plays its sounds and passes the player's wishes to it. */
export class Game implements Host {
  readonly sim: Sim; readonly renderer: THREE.WebGLRenderer; readonly scene = new THREE.Scene(); readonly camera = new THREE.PerspectiveCamera(58, 1, 0.1, 4000); readonly sky: Sky;
  mode: Mode = 'menu'; viewed: CarId; tried: number | null = null; view: (typeof VIEWS)[number] = 'near'; private lastOutside: (typeof VIEWS)[number] = 'near';
  /** What the player wears and where they look on foot. */ private stroll = new WalkView(); private vista: (THREE.WebGLRenderTarget & { eye: THREE.PerspectiveCamera }) | null = null; private gaze = 0; private fresh = false; private lens3d = new RenderPass(this.scene, this.camera);
  private composer: EffectComposer; private bloom: UnrealBloomPass; private props!: Props; private town!: Town; /** The city at a new place is still on its way. */ private away = false; private trees!: Trees; private cars!: TrafficView; private fx!: Effects; private posts!: CheckpointView; private lots!: PlaceView; private patrols = new PatrolView(); private riders = new TaxiScene(); private cast3d = new StoryScene(); private streets = new RaceScene(); private examYard!: ExamView; private rivals: TrafficView | null = null; private field: number[] = []; private after = 0; private falling = new Rainfall(TOUCH ? 1400 : 5000); private askWait = 0; /** Tashkent's weather: undefined until the answer, null when there is none. */ private outside: Weather | null | undefined; private model!: CarModel; private models = new Map<string, CarModel>(); private pictures: CarPictures; /** The kinds of car on the road in this game. */ private cast = castTraffic(TOUCH ? 8 : 13, Math.random); private beam = new THREE.SpotLight(0xffeccb, 0, 95, 0.62, 0.75, 1.6);
  private audio = new Audio(); private input = new Input(); private running = false; private ratio = 1; private pace = new Pace(1, 1); private sight = PROPS_REACH[0]; private last = 0; private clock = 0; private orbit = 0.72; private camYaw = 0; private look = { yaw: 0, pitch: 0, idle: 0, on: false }; private shake = 0; private spin = 0; private horn = false; private lens = 58; private hudWait = 0; private pull = 1;
  constructor(readonly map: CityMap, canvas: HTMLCanvasElement, private ui: UI, readonly settings: Settings, private save: () => void, career: Career, private autosave: Autosave) {
    this.sim = new Sim(map, Math.random, { career, at: settings.at, cast: this.cast }); this.viewed = career.state.current;
    const r = (this.renderer = new THREE.WebGLRenderer({ canvas, antialias: TOUCH, powerPreference: 'high-performance', stencil: false })); this.pictures = new CarPictures(r, (id) => { const k = CARS.findIndex((c) => c.id === id); return this.cast.includes(k) || this.field.includes(k); });
    r.toneMapping = THREE.ACESFilmicToneMapping; r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap;
    this.sky = new Sky(r, this.scene, LOOKS[settings.quality].shadow || 1024, TOUCH ? SIGHT.haze : 0); this.scene.add(this.beam, this.beam.target);
    if (TOUCH) this.camera.far = SIGHT.city;
    this.composer = new EffectComposer(r, new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 4 }));
    this.bloom = new UnrealBloomPass(new THREE.Vector2(4, 4), 0.3, 0.55, 1); this.composer.addPass(this.lens3d); this.composer.addPass(this.bloom); this.composer.addPass(new OutputPass());
  }
  /** Builds the scene in steps, so that the progress bar can move. */
  async build(step: (v: number) => Promise<void>) {
    const q = LOOKS[this.settings.quality], { x, z } = this.sim.car; this.props = new Props(this.map, !TOUCH); this.trees = new Trees(q.reach, q.near);
    this.town = new Town(this.map, this.props, this.trees, TOUCH ? SIGHT.squares : CITY_REACH, [...lotLights(this.sim.places).map((l) => ({ ...l, power: 1 })), ...yardLights(this.yard.origin)], TOUCH); this.scene.add(this.town.group); await step(0.4); await this.town.open(x, z, (done) => step(0.4 + 0.42 * Math.min(1, done)));
    // One missing car does not keep the game from starting.
    const road = new Map<number, ReadyCar>(); let come = 0; await Promise.all([this.setCar(), loadCar('malibor', 'light').catch(() => {}), ...this.cast.map((k) => loadCar(CARS[k].id, 'light').then((car) => { road.set(k, car); }, () => {}).then(() => step(0.82 + 0.08 * (++come / this.cast.length))))]);
    this.cars = new TrafficView(Math.max(...TRAFFIC), road, !TOUCH); this.fx = new Effects(); this.posts = new CheckpointView(this.career.checkpoints); this.lots = new PlaceView(this.sim.places); this.stroll.outlook = () => this.outlook(); this.scene.add(this.stroll.group, this.lots.group, this.cars.group, this.patrols.group, this.riders.group, this.cast3d.group, this.streets.group, (this.examYard = new ExamView(this.yard.origin, this.trees)).group, this.fx.group, this.debris.group, this.posts.group, this.falling.group); await step(0.92);
    this.sim.command({ do: 'traffic', count: TRAFFIC[this.settings.traffic] }); this.quality(); this.light(); this.applyWeather(); this.audio.muted = !this.settings.sound; this.resize(); this.camYaw = this.sim.car.yaw;
    this.bind(); this.frame(0); await step(1);
  }
  /** Draws the drive once behind the loading screen, so that the graphics chip prepares its materials there and not in the first seconds on the road. */
  warm() { this.mode = 'drive'; this.camera.clearViewOffset(); this.rehearse(); this.frame(0); this.all(); this.mode = 'menu'; this.frame(0); }
  /** Draws once also what stands behind the camera or is not near yet, or the first turn of the wheel would stop the picture. */
  private all() {
    const back: (() => void)[] = []; this.town.group.traverse((o) => {
      const { visible, frustumCulled } = o; if (visible && !frustumCulled) return; const many = o instanceof THREE.InstancedMesh ? o : null, count = many?.count ?? 0; if (many && !count) { if (!many.instanceMatrix.count) return; many.count = 1; }
      o.visible = true; o.frustumCulled = false; back.push(() => { o.visible = visible; o.frustumCulled = frustumCulled; if (many) many.count = count; });
    });
    this.composer.render(); for (const f of back) f();
  }
  private rehearsal: OwnedCar['marks'] | null = null;
  /** Dents the car once, unseen, and mends it again: the first crash would otherwise stop the picture for half a second. */
  private rehearse() { const d = this.model.damage; if (d.ready) return; this.rehearsal = { front: 0.4, rear: 0.4, left: 0.3, right: 0.3 }; this.frame(0); this.rehearsal = null; d.forget(); this.frame(0); }
  run() { this.running = true; this.last = performance.now(); const tick = (now: number) => { if (!this.running) return; requestAnimationFrame(tick); const dt = Math.min(0.1, (now - this.last) / 1000); this.last = now; this.frame(dt); this.adapt(dt); }; requestAnimationFrame(tick); }
  stop() { this.running = false; }

  // ── settings ──
  change(k: keyof Settings) {
    const s = this.settings; if (k === 'lang') setLang(s.lang); if (k === 'time') this.light(); if (k === 'weather') this.applyWeather(); if (k === 'traffic') this.sim.command({ do: 'traffic', count: TRAFFIC[s.traffic] }); if (k === 'quality') this.quality(); if (k === 'sound') { if (s.sound && this.mode === 'drive') this.audio.start(this.sim.car.spec); this.audio.mute(!s.sound); } this.save();
  }
  /** An episode has its own time of day. */
  private light() { const p = this.story.play; this.sky.setTime(p ? EPISODES[p.episode].time : this.settings.time); }
  get realWeather() { return this.outside; }
  private applyWeather() {
    const { weather } = this.settings, is = weather === 'real' ? this.outside ?? 'clear' : weather, before = this.sim.weather; this.sim.command({ do: 'weather', is }); this.sky.setWeather(is); this.falling.set(is === 'rain' || is === 'snow' ? is : null);
    if (this.mode === 'drive' && is !== before && WEATHER[is].grip < 0.9) this.ui.notices.push({ title: t(is), text: t('weatherGrip'), seconds: 7 });
  }
  /** Asks for the weather now and then, but only while the player wants the real one. */
  private askWeather(dt: number) {
    if (this.settings.weather !== 'real' || (this.askWait -= dt) > 0) return; this.askWait = WEATHER_EVERY;
    void tashkentWeather().then((w) => { this.outside = w ?? this.outside ?? null; if (this.settings.weather === 'real' && this.sim.weather !== (this.outside ?? 'clear')) this.applyWeather(); this.ui.weatherFrame(); });
  }
  /** The paint a car really has; one the player does not own comes in its factory colour. */
  private color(id: CarId) { return this.career.state.cars[id]?.color ?? carById(id).colors[0]; }
  private debris = new Debris();
  /** Shows a colour on the car in the menu before it is paid for. Lost on driving off or on looking at another car. */
  tryColor(color: number | null) { this.tried = color; if (this.model.spec.id === this.viewed) this.model.setColor(color ?? this.color(this.viewed)); }
  /** Puts the car on view into the scene, once its file has come. */
  private async setCar() {
    const id = this.viewed; let m = this.models.get(id);
    if (!m) {
      if (this.model && this.mode === 'menu') this.model.group.visible = false; // the name on the screen has changed already
      const car = await loadCar(id, 'fine').catch(() => null); if (!car) { if (!this.model) throw new Error(`cars/${id}.js`); this.model.group.visible = true; this.ui.toast(t('carMissing')); return; }
      m = this.models.get(id) ?? new CarModel(carById(id), this.color(id), car); m.group.rotation.order = 'YZX'; const made = m; m.damage.edge = TOUCH ? 0.2 : 0.11; m.damage.onLost = (part) => { const c = this.sim.car, cs = Math.cos(c.yaw), sn = Math.sin(c.yaw), g = this.sim.ground; if (this.mode === 'drive') this.debris.add(part, made.body, cs * c.u - sn * c.v, sn * c.u + cs * c.v, (g[0] + g[1] + g[2] + g[3]) / 4); }; if (TOUCH) for (const o of m.body.children) if (o.name === 'skin') o.castShadow = false; if (this.viewed !== id && this.model) { this.models.set(id, m); return; }
    }
    // The last few stay loaded, so that going back and forth is quick.
    this.models.delete(id); this.models.set(id, m); for (const [old, o] of this.models) { if (this.models.size <= (TOUCH ? 2 : 4)) break; if (o === this.model || old === id) continue; this.models.delete(old); o.dispose(); unload(old, 'fine'); }
    if (this.model) this.scene.remove(this.model.group); this.model = m; m.group.visible = true; this.scene.add(m.group); this.tryColor(null); if (this.mode === 'drive') this.rehearse();
  }
  private quality() {
    const q = LOOKS[this.settings.quality], s = this.sky.sun.shadow; this.sky.sun.castShadow = q.shadow > 0; this.pace = new Pace(Math.min(TOUCH ? 0.55 : 0.7, q.max), Math.min(devicePixelRatio, q.max)); this.ratio = this.pace.ratio; if (q.shadow && s.mapSize.x !== q.shadow) { s.mapSize.set(q.shadow, q.shadow); s.map?.dispose(); s.map = null; }
    this.thin(); this.bloom.enabled = q.bloom; this.resize();
  }
  private resize() { const w = innerWidth, h = innerHeight; this.renderer.setPixelRatio(this.ratio); this.renderer.setSize(w, h, false); this.composer.setPixelRatio(this.ratio); this.composer.setSize(w, h); this.camera.aspect = w / h; this.camera.updateProjectionMatrix(); }
  /** In "auto", trades sharpness, then what is drawn far away, for a steady frame rate. */
  private adapt(dt: number) {
    if (this.settings.quality !== 'auto' || document.hidden) return; if (this.away || this.mode === 'pause') { this.pace.settle(); return; }
    const { ratio, plain } = this.pace; if (!this.pace.tick(dt)) return; if (this.pace.plain !== plain) this.thin(); if (this.pace.ratio !== ratio) { this.ratio = this.pace.ratio; this.resize(); }
  }
  /** Leaves out more of what stands far away, step by step. */
  private thin() {
    const { plain } = this.pace, q = LOOKS[this.settings.quality], eco = LOOKS.eco, k = plain / PLAINEST; this.trees.reach = q.reach + (eco.reach - q.reach) * k; this.trees.nearR = q.near + (eco.near - q.near) * k; this.trees.refresh();
    if (TOUCH) this.sky.sun.castShadow = q.shadow > 0 && plain < PLAINEST; else { this.town.reach = CITY_REACH - 200 * plain; this.sight = PROPS_REACH[plain]; this.sky.span(75 - 14 * plain); }
  }

  // ── what the menus may ask for ──
  start() { if (!this.career.has(this.viewed)) return; if (TOUCH) void fillScreen().then(() => { if (innerWidth < innerHeight) this.ui.toast(t('layPhone')); }); if (this.viewed !== this.career.state.current) this.command({ do: 'take', id: this.viewed }); this.enter(); }
  /** From the menu, or from anywhere to the grid, behind the wheel. */
  private enter() { this.tryColor(null); this.pace.settle(); this.mode = 'drive'; this.engine(); if (this.sky.night > 0.25 && !this.sim.lamps.on) this.sim.command({ do: 'lights' }); this.camera.clearViewOffset(); this.camYaw = this.sim.car.yaw; this.ui.hud(); this.input.clear(); (document.activeElement as HTMLElement | null)?.blur(); this.rehearse(); }
  resume() { this.ui.closeDialog(); this.mode = 'drive'; this.input.clear(); this.last = performance.now(); }
  mapClosed() { if (this.mode === 'pause') this.resume(); }
  toMenu() { if (this.story.on) { this.leaveStory(); return; } if (this.race.on) { this.leaveRace(); return; } if (this.yard.on) { this.leaveYard(); return; } this.mode = 'menu'; this.sim.command({ do: 'halt' }); this.keep(); this.ui.menu(true); }
  route(x: number, z: number) { this.sim.command({ do: 'route', x, z }); return !this.happen().some((e) => e.type === 'noRoute'); }
  routeTo(kind: PlaceKind) { this.sim.command({ do: 'routeTo', kind }); return !this.happen().some((e) => e.type === 'noRoute'); }
  get places() { return this.sim.places; }
  clearRoute() { this.sim.command({ do: 'clearRoute' }); }
  /** The city has to be there first: without its houses the car could be set down in one. */
  async teleport(x: number, z: number) { this.away = true; try { await this.town.open(x, z); } finally { this.away = false; } this.sim.command({ do: 'place', x, z }); this.camYaw = this.sim.car.yaw; this.trees.refresh(); this.keep(); }
  me() { const w = this.walker; return w ? { ...this.sim.standing, yaw: w.yaw } : this.sim.car; }
  get fingers() { return this.input.fingers; }
  currentRoute() { return this.sim.route; }
  get career() { return this.sim.career; }
  nearPlace() { return this.sim.near; }
  /** Shows a car in the menu, and moves the player into it when it is theirs. With an order going on, only driving off does that: it gives up the order. */
  viewCar(id: CarId) { if (this.career.has(id) && !engaged(this.taxi)) this.command({ do: 'take', id }); this.show(id); }
  command(c: CareerCommand) { const car = this.career.state.current; this.sim.command(c); const no = this.happen().find((e) => e.type === 'refused'); if (this.career.state.current !== car) { this.show(this.career.state.current); if (this.mode !== 'menu') this.engine(); } if (c.do === 'paint' && !no) this.tryColor(null); this.keep(); this.ui.careerFrame(); return no?.reason ?? null; }
  /** Sounds like the car the player sits in. */
  private engine() { this.audio.start(this.sim.car.spec); this.audio.mute(!this.settings.sound); }
  private show(id: CarId) { if (id === this.viewed) return; this.viewed = id; void this.setCar(); }
  get race(): RaceView { return this.sim.modes.race; }
  get raceChoice(): RaceChoice { return this.settings.race ?? { track: TRACKS[0].id, ...USUAL }; }
  set raceChoice(c) { this.settings.race = c; this.save(); }
  get raceCar() { const { viewed } = this, { current } = this.career.state; return canRace(viewed) ? viewed : racing(current); }
  readonly friends = new Friends(); /** The last race of the room this player went to. */ private called = 0;
  get name() { return this.settings.name ?? ''; }
  /** Whoever gives no name is called like their car. */
  openRoom(name: string, code: string | null) { const car = this.raceCar; this.settings.name = cleanName(name); this.save(); this.called = 0; this.friends.open({ name: this.name || carById(car).name, car, color: this.color(car) }, code, this.settings.race); this.ui.friendsFrame(); }
  leaveRoom() { this.friends.leave(); }
  bring(car: CarId) { this.friends.party?.dress({ car, color: this.color(car) }); }
  /** Follows a link into a room, or finds the way back into it after a reload. */
  visit() { const code = this.friends.invited; if (!code || this.mode !== 'menu') return; this.ui.friends(); if (this.friends.possible) this.openRoom(this.name, code); }
  /** The host has called everybody to the grid. */
  private async answer() {
    const { party } = this.friends, c = party?.called; if (!party || !c || c.no === this.called || party.done || this.away) return; this.called = c.no; const { x, z } = trackById(c.track)!.at(0), cars = new Map<number, ReadyCar>(), ids = [...new Set(c.grid.map((s) => s.car))], kind = (id: CarId) => CARS.findIndex((o) => o.id === id); this.away = true;
    try { await Promise.all([this.town.open(x, z), loadCar(c.car, 'fine'), ...ids.map((id) => loadCar(id, 'light').then((o) => { cars.set(kind(id), o); }, () => {}))]); } catch { this.ui.notices.push({ title: t('friendTrackFailed'), tone: 'bad', seconds: 8 }); return; } finally { this.away = false; }
    if (this.friends.party !== party || party.called?.no !== c.no) return; if (!cars.size) { const o = loaded('malibor', 'light'); if (o) cars.set(kind('malibor'), o); }
    this.field = [...cars.keys()]; this.dropRivals(); this.rivals = new TrafficView(MOST + 3, cars, !TOUCH); this.scene.add(this.rivals.group); if (TOUCH) void fillScreen();
    party.arrive(c.no); this.sim.command({ do: 'raceStart', track: c.track, laps: c.laps, car: c.car, rivals: c.grid.length - 1, friends: party.field() }); this.show(c.car); this.toGrid();
  }
  /** A race with friends goes on whatever this player does. */
  private get shared() { return !!this.race.heat?.setup.friends; }
  /** Names over the cars of friends in sight. */
  private names() {
    if (!this.shared) return; const cam = this.camera, at = new V(); this.ui.raceNames(this.race.racers.flatMap((r) => { if (!(r instanceof Guest) || r.gone) return []; const { x, z, spec } = r.body, away = Math.hypot(x - cam.position.x, z - cam.position.z); at.set(x, spec.height + 0.35, z).project(cam); return away > 160 || at.z > 1 || Math.abs(at.x) > 1.1 || Math.abs(at.y) > 1 ? [] : [{ name: r.who, x: ((at.x + 1) / 2) * innerWidth, y: ((1 - at.y) / 2) * innerHeight }]; }));
  }
  chooseRace() { this.mode = 'pause'; this.keep(); this.ui.racing(); }
  async startRace(setup: RaceSetup) {
    const track = trackById(setup.track)!, { x, z } = track.at(0), ids = fieldFor(setup.car, Math.min(FIELD, setup.rivals), Math.random), cars = new Map<number, ReadyCar>(), kind = (id: CarId) => CARS.findIndex((c) => c.id === id); this.field = ids.map(kind); this.away = true;
    // Without the houses the player could drive through them; a rival's car that does not come is replaced by one from the streets.
    try { await Promise.all([this.town.open(x, z), loadCar(setup.car, 'fine'), ...ids.map((id) => loadCar(id, 'light').then((c) => { cars.set(kind(id), c); }, () => {}))]); } catch { return false; } finally { this.away = false; }
    if (!cars.size) for (const k of this.cast.filter((q) => canRace(CARS[q].id)).slice(0, FIELD)) { const c = loaded(CARS[k].id, 'light'); if (c) cars.set(k, c); } if (!cars.size) return false;
    this.dropRivals(); this.rivals = new TrafficView(MAX_RIVALS + 3, cars, !TOUCH); this.scene.add(this.rivals.group); if (TOUCH) void fillScreen();
    this.sim.command({ do: 'raceStart', ...setup, cars: [...cars.keys()].map((k) => CARS[k].id) }); this.show(setup.car); this.toGrid(); return true;
  }
  restartRace() { this.sim.command({ do: 'raceRestart' }); this.toGrid(); }
  private toGrid() { this.after = 0; this.streets.reset(); this.look.yaw = this.look.pitch = 0; this.ui.closeDialog(); this.enter(); this.last = performance.now(); this.trees.refresh(); this.happen(); }
  leaveRace(another = false, room = false) {
    if (this.shared) this.friends.party?.quit(); if (room) this.leaveRoom(); this.sim.command({ do: 'raceEnd' }); this.dropRivals(); this.happen(); this.show(this.career.state.current); this.ui.closeDialog(); this.mode = 'menu'; this.keep(); this.ui.menu(true); if (this.friends.party) this.ui.friends(); else if (another) this.ui.racing();
    const { x, z } = this.sim.car; this.away = true; void this.town.open(x, z).finally(() => { this.away = false; this.trees.refresh(); });
  }
  get yard(): YardView { return this.sim.modes.yard; }
  get paper() { return this.sim.modes.theory.paper; }
  theory(c: TheoryCommand) { this.sim.command(c); this.happen(); }
  /** The race or the test is driven to its end: only the results are left. */
  private get over() { if (this.story.on) return this.story.play!.phase === 'failed' || this.story.play!.phase === 'done'; return this.race.heat?.phase === 'finished' || !!this.yard.test?.outcome; }
  async enterYard(what: 'exam' | ExerciseId) {
    try { await loadCar(YARD_CAR, 'fine'); } catch { return false; } if (TOUCH) void fillScreen(); this.sim.command(what === 'exam' ? { do: 'yardExam' } : { do: 'yardPractice', exercise: what }); if (!this.yard.on) { this.happen(); return false; }
    this.examYard.reset(); this.city(false); this.show(YARD_CAR); this.toGrid(); return true;
  }
  yardAgain() { this.sim.command({ do: 'yardAgain' }); this.examYard.reset(); this.toGrid(); }
  yardSkip() { this.sim.command({ do: 'yardSkip' }); this.camYaw = this.sim.car.yaw; this.happen(); }
  leaveYard(centre = false) { this.sim.command({ do: 'yardLeave' }); this.happen(); this.city(true); this.show(this.career.state.current); this.ui.closeDialog(); this.mode = 'menu'; this.keep(); this.ui.menu(true); this.trees.refresh(); if (centre) this.ui.centre(); }
  get story(): StoryView { return this.sim.modes.story; }
  /** What the marks on the road and on the maps show: the story's step or the taxi order. */
  get mission(): TaxiView { return this.story.on ? this.story.asTaxi : this.taxi; }
  chooseStory() { this.mode = 'pause'; this.keep(); this.ui.tales(); }
  async startStory(episode: number, afresh = false) {
    const o = this.story.opening(episode, afresh); if (!o) return false; const cars = [...new Set([o.car, ...EPISODES[episode].steps.slice(o.step).map((_, i) => carAt(episode, o.step + i))])]; this.away = true;
    // The other cars of the episode come while the player drives the first one.
    try { await Promise.all([this.town.open(o.at.x, o.at.z), loadCar(cars[0], 'fine')]); } catch { return false; } finally { this.away = false; } for (const id of cars.slice(1)) void loadCar(id, 'fine').catch(() => {}); for (const s of EPISODES[episode].steps.slice(o.step)) if (s.do === 'race') for (const id of s.cars) void loadCar(id, 'light').catch(() => {});
    if (TOUCH) void fillScreen(); this.sim.command({ do: 'storyStart', episode, afresh }); this.tell(); return true;
  }
  async retryStory() { const at = this.story.again; if (!at) return; this.away = true; try { await this.town.open(at.x, at.z); } finally { this.away = false; } this.sim.command({ do: 'storyRetry' }); this.tell(); }
  private tell() { this.light(); this.show(this.sim.car.spec.id); this.toGrid(); if (this.walker) this.gaze = this.walker.yaw; this.keep(); }
  /** A race of the story: the city along the grid and the rivals' cars come before the countdown goes on. After it the streets are open again. */
  private async told() {
    const s = this.story.task; if (s?.do !== 'race') { if (this.rivals) { this.dropRivals(); this.camYaw = this.sim.car.yaw; this.trees.refresh(); this.ui.hud(); } return; }
    const { x, z } = trackById(s.track)!.at(0), cars = new Map<number, ReadyCar>(), kind = (id: CarId) => CARS.findIndex((c) => c.id === id); this.away = true;
    try { await Promise.all([this.town.open(x, z), ...s.cars.map((id) => loadCar(id, 'light').then((c) => { cars.set(kind(id), c); }, () => {}))]); } finally { this.away = false; } if (this.story.task !== s) return;
    // A rival nobody can see would be worse than one in another car.
    const spare = [...cars.values()][0] ?? this.cast.map((k) => loaded(CARS[k].id, 'light')).find(Boolean); if (spare) for (const id of s.cars) if (!cars.has(kind(id))) cars.set(kind(id), spare);
    this.dropRivals(); this.rivals = new TrafficView(MAX_RIVALS + 3, cars, !TOUCH); this.scene.add(this.rivals.group); this.streets.reset(); this.camYaw = this.sim.car.yaw; this.trees.refresh(); this.last = performance.now(); if (this.mode === 'drive') this.ui.hud();
  }
  storyPick(answer: number) { this.sim.command({ do: 'storyPick', answer }); this.happen(); this.ui.storyFrame(); }
  storyNext() { this.sim.command({ do: 'storyNext' }); this.happen(); this.ui.storyFrame(); }
  storySkip() { this.sim.command({ do: 'storySkip' }); this.happen(); this.ui.storyFrame(); }
  leaveStory(list = false) {
    this.sim.command({ do: 'storyLeave' }); this.dropRivals(); this.happen(); this.light(); this.show(this.career.state.current); this.ui.closeDialog(); this.mode = 'menu'; this.keep(); this.ui.menu(true); if (list) this.ui.tales();
    const { x, z } = this.sim.car; this.away = true; void this.town.open(x, z).finally(() => { this.away = false; this.trees.refresh(); });
  }
  /** Nothing of the city can be seen from the yard. */
  private city(on: boolean) { this.town.show(on); for (const g of [this.lots.group, this.cars.group, this.posts.group]) g.visible = on; }
  private dropRivals() { if (this.rivals) { this.scene.remove(this.rivals.group); this.rivals.dispose(); this.rivals = null; } }
  /** The rivals as they are drawn: a moment ahead of the core, like the player's car. */
  private get field3d(): Drawn[] { return this.race.racers.filter((r) => !(r instanceof Guest && r.gone)).map(({ body: b, car, color, controls, roll }) => { const [vx, vz] = b.worldVelocity(); const kind = CARS.findIndex((c) => c.id === car); return { kind: !this.shared || this.field.includes(kind) ? kind : this.field[0], x: b.x + vx * b.pending, z: b.z + vz * b.pending, yaw: b.yaw + b.r * b.pending, brake: controls.brake > 0 || controls.handbrake, steer: b.steer, roll, color }; }); }
  get taxi(): TaxiView { return this.sim.modes.taxi; }
  chooseWork() { if (this.mode !== 'drive') return; this.mode = 'pause'; this.keep(); this.ui.work(); }
  work(service: ServiceId | null, car?: CarId) { if (car && this.command({ do: this.career.has(car) ? 'take' : 'rent', id: car })) return; this.show(this.career.state.current); this.job({ do: 'taxiStart', service }); if (this.mode === 'menu') this.start(); else if (this.mode === 'pause') this.resume(); }
  acceptOrder() { this.job({ do: 'taxiAccept' }); this.audio.chime([[660, 0], [880, 0.1]]); }
  skipOrder() { this.job({ do: 'taxiSkip' }); }
  cancelOrder() { this.job({ do: 'taxiCancel' }); }
  endWork() { this.job({ do: 'taxiEnd' }); if (this.mode === 'pause') this.resume(); else if (this.mode === 'menu') { this.ui.closeDialog(); this.ui.menu(true); } }
  private job(c: TaxiCommand) { this.sim.command(c); this.happen(); this.ui.taxiFrame(); }
  picture(id: CarId) { return this.pictures.of(id, this.color(id)); }
  browse() { if (this.mode !== 'drive') return; this.mode = 'pause'; this.keep(); this.ui.showroom(); }
  drive(id: CarId) { this.command({ do: 'take', id }); this.show(id); if (this.mode === 'menu') this.start(); else this.resume(); }
  /** Stores the career, and where the car stands. */
  private keep() { const { x, z } = this.sim.modes.away?.home ?? this.sim.car; this.settings.at = { x, z }; this.autosave.now(); this.save(); }
  startPlace() { const c = this.sim.car, n = this.map.nearest(c.x, c.z, 80, (e) => e.name >= 0 && e.cls < 6); return n ? this.map.raw.names[n.edge.name][li()] : t('point'); }
  act(a: Action) {
    // Out of the results there is no way back to the wheel.
    if (a === 'pause' && this.ui.dialogOpen && this.mode === 'pause' && this.over) { if (this.after < 0) this.ui.back(); else this.resume(); return; }
    if (a === 'pause') { if (this.ui.dialogOpen) { if (this.mode === 'menu') this.ui.back(); else this.resume(); } else if (this.mode === 'drive') { this.mode = 'pause'; this.keep(); this.ui.pause(); } return; }
    if (a === 'map' && this.ui.dialogOpen && this.mode === 'pause') { this.resume(); return; }
    if (this.mode !== 'drive') return; if (this.story.play?.phase === 'talk' && (a === 'accept' || a === 'door')) { this.storyNext(); return; }
    if (this.sim.modes.away && (a === 'map' || a === 'taxi' || a === 'door' && (!this.story.on || this.race.on) || isPlaceKind(a))) return;
    if (a === 'map') { this.mode = 'pause'; this.ui.map(); } else if (a === 'camera') { this.view = VIEWS[(VIEWS.indexOf(this.view) + 1) % VIEWS.length]; } else if (a === 'cabin') { if (this.view === 'cabin') this.view = this.lastOutside; else { this.lastOutside = this.view; this.view = 'cabin'; } }
    else if (a === 'taxi') this.chooseWork(); else if (a === 'accept') { if (this.taxi.shift?.phase === 'offer') this.acceptOrder(); } else if (a === 'another') this.skipOrder();
    else if (a === 'door') { this.sim.command({ do: 'door' }); this.happen(); }
    else if (isPlaceKind(a)) { if (!this.routeTo(a)) this.ui.toast(t('noRoute')); }
    else { this.sim.command({ do: a }); if (a === 'reset') this.camYaw = this.sim.car.yaw; }
  }
  private bind() {
    this.input.on = (a) => this.act(a); this.input.digit = (n) => { if (this.mode !== 'drive') return; if (this.story.play?.phase === 'fix') this.storyPick(n - 1); else this.ui.pickGood(n); }; addEventListener('resize', () => this.resize());
    // A phone may take the graphics memory away while another app is open. The light of the sky is drawn there and has to be made anew.
    this.renderer.domElement.addEventListener('webglcontextrestored', () => { this.light(); this.trees.refresh(); });
    document.addEventListener('visibilitychange', () => { if (!document.hidden) return; if (this.mode === 'drive') this.act('pause'); this.keep(); }); addEventListener('pagehide', () => this.keep());
    const cv = this.renderer.domElement; let id = -1, px = 0, py = 0; cv.addEventListener('pointerdown', (e) => { if (id >= 0 && this.look.on) return; id = e.pointerId; px = e.clientX; py = e.clientY; cv.setPointerCapture(id); this.look.on = true; }); const up = (e: PointerEvent) => { if (e.pointerId !== id) return; id = -1; this.look.on = false; this.look.idle = 0; }; cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
    cv.addEventListener('pointermove', (e) => { if (e.pointerId !== id) return; const mx = e.clientX - px, my = e.clientY - py; px = e.clientX; py = e.clientY; if (this.walker && this.mode === 'drive') { this.gaze = wrap(this.gaze + mx * 0.006); this.look.pitch = THREE.MathUtils.clamp(this.look.pitch + my * 0.003, -0.35, 0.7); } else if (this.mode === 'menu') { this.orbit -= mx * 0.006; this.look.idle = -4; } else { this.look.yaw = wrap(this.look.yaw - mx * 0.005 * (this.view === 'cabin' ? -1 : 1)); this.look.pitch = THREE.MathUtils.clamp(this.look.pitch + my * 0.003, -0.5, 0.7); } });
  }

  // ── one frame ──
  /** Answers everything the core reports with sound, dust and messages. */
  private happen(): SimEvent[] {
    const all = this.sim.drain(), c = this.sim.car;
    for (const e of all) {
      if (isCareerEvent(e)) { const n = careerNotice(e); if (n) this.ui.notices.push(n); if (e.type === 'cleanKm') this.ui.careerGain(e.money); else if (e.type === 'salary' || e.type === 'fleetPaid') this.audio.chime(); else if (e.type === 'levelUp') this.audio.fanfare(); }
      else if (e.type === 'crash') { this.audio.crash(e.speed); this.shake = Math.min(1, this.shake + e.speed * 0.05); this.fx.puff(c.x, 0.5, c.z, Math.min(10, e.speed)); }
      else if (e.type === 'patrolDone') this.ui.toast(t('patrolDone'));
      else if (isTaxiEvent(e)) { taxiNotices(e).forEach((n) => this.ui.notices.push(n)); if (e.type === 'taxiOffer') this.audio.chime([[880, 0], [1175, 0.14], [880, 0.28]]); else if (e.type === 'taxiBoarded') this.audio.chime([[520, 0]]); else if (e.type === 'taxiMood') this.audio.chime([[330, 0], [262, 0.12]]); else if (e.type === 'taxiPaid') { if (e.rankUp === null) this.audio.chime(); else this.audio.fanfare(); } else if (e.type === 'taxiPractised') this.audio.fanfare(); }
      else if (e.type === 'leftCar' || e.type === 'gotIn' || e.type === 'wentIn' || e.type === 'wentOut' || e.type === 'tookLift') { const w = this.walker; this.gaze = !w ? c.yaw : e.type === 'leftCar' ? c.yaw : w.yaw; this.camYaw = c.yaw; this.look.yaw = this.look.pitch = 0; this.pull = 1; this.fresh = true; this.audio.chime([[e.type === 'gotIn' || e.type === 'leftCar' ? 180 : 420, 0]]); }
      else if (e.type === 'tooFast' || e.type === 'doorsBlocked' || e.type === 'bought') { this.ui.notices.push(walkNotice(e)!); if (e.type === 'bought') { this.audio.chime(); if (e.good.coat !== undefined) this.settings.coat = e.good.coat; this.keep(); } }
      else if (e.type === 'raceCount') { if (e.left <= 3) this.audio.chime([[440, 0]]); }
      else if (e.type === 'raceGo') this.audio.chime([[880, 0], [880, 0.08]]);
      else if (e.type === 'raceFetched') this.camYaw = c.yaw;
      else if (e.type === 'raceLap') this.audio.chime([[660, 0], [880, 0.1]]);
      else if (e.type === 'raceDone') { if (e.outcome.place <= 3) this.audio.fanfare(); else this.audio.chime(); }
      else if (e.type === 'examFault') this.audio.chime([[262, 0], [196, 0.14]]);
      else if (e.type === 'examStop') this.audio.chime([[988, 0], [988, 0.12], [988, 0.24], [988, 0.36]]);
      else if (e.type === 'exerciseBegan' || e.type === 'examParked') this.audio.chime([[660, 0], [880, 0.1]]);
      else if (e.type === 'yardDone' || e.type === 'theoryDone') { if (e.type === 'yardDone' ? e.outcome.passed : e.passed) this.audio.fanfare(); else this.audio.chime([[330, 0], [262, 0.16]]); }
      else if (e.type === 'theoryAnswered') this.audio.chime(e.right ? [[660, 0], [880, 0.1]] : [[262, 0]]);
      else if (e.type === 'storyMood') { const s = this.story.task; this.ui.notices.push(harmNotice(e.cause, e.lost, s?.do === 'drive' && s.care ? s.care[li()] : t('mood'))); this.audio.chime([[330, 0], [262, 0.12]]); }
      else if (e.type === 'storyTailed') { this.ui.notices.push({ title: t('tailed'), text: t('tailedMore'), tone: 'bad', seconds: 7 }); this.audio.chime([[330, 0], [262, 0.12]]); }
      else if (e.type === 'storyShaken') { this.ui.notices.push({ title: t('shaken'), text: t('shakenMore'), tone: 'good', seconds: 5 }); this.audio.chime([[660, 0], [880, 0.1]]); }
      else if (e.type === 'storyStep') void this.told();
      else if (e.type === 'storyFixed') this.audio.chime(e.right ? [[660, 0], [880, 0.1]] : [[330, 0], [262, 0.12]]);
      else if (e.type === 'storyFailed') this.audio.chime([[330, 0], [262, 0.16], [196, 0.32]]);
      else if (e.type === 'storyDone') this.audio.fanfare();
      else if (e.type === 'arrived') { const { goal } = this.mission; this.audio.chime(); this.ui.toast(t(goal && Math.hypot(goal.x - c.x, goal.z - c.z) < 40 ? 'stopAtMark' : 'arrived')); }
      else if (e.type === 'rerouted') this.ui.toast(t('rerouted'));
      else if (e.type === 'backOnRoad') this.ui.toast(t('back'));
      else if (e.type === 'placeEntered' || e.type === 'placeLeft') this.ui.showPlace(this.sim.near);
    }
    // The rent ran out while driving: the picture and the engine follow the car the player sits in now.
    if (this.model && this.mode === 'drive' && this.viewed !== this.sim.car.spec.id) { this.show(this.sim.car.spec.id); this.engine(); }
    // Two fines at one checkpoint are still one picture.
    const seen = all.find((e) => e.type === 'fined' && e.checkpoint); if (seen?.type === 'fined') { this.posts.flash(seen.checkpoint!); this.audio.shutter(); this.ui.flash(); }
    if (all.some((e) => isCareerEvent(e) || e.type === 'patrolSignal' || e.type === 'taxiPaid' || e.type === 'taxiDropped' || e.type === 'taxiPractised' || e.type === 'raceDone' || e.type === 'yardDone' || e.type === 'exerciseEnded' || e.type === 'theoryDone' || e.type === 'storyStep' || e.type === 'storyDone')) this.keep();
    return all;
  }
  /** The view from the car; on foot the car is only looked at from outside. */
  private get seen() { return this.walker || this.story.still ? 'near' : this.view; }
  get walker() { return this.sim.walker; }
  get chance() { return this.sim.chance; }
  buyGood(id: string) { this.sim.command({ do: 'purchase', good: id }); const no = this.happen().find((e) => e.type === 'refused'); this.ui.careerFrame(); return no?.reason ?? null; }
  frame(dt: number) {
    const sim = this.sim; this.clock += dt; let lookX = 0, back = false;
    this.friends.tick(); if (this.friends.party) { void this.answer(); this.ui.friendsFrame(); }
    const live = this.mode === 'drive' || this.mode === 'pause' && this.shared;
    if (live && !this.away) {
      const i = this.input.read(); if (this.mode !== 'drive') Object.assign(i, HANDS_OFF, { brake: sim.car.kmh > 2 && sim.car.gear > 0 ? 0.4 : 0 }); this.horn = i.horn; lookX = i.lookX; back = i.back; if (this.walker) this.gaze = wrap(this.gaze + i.lookX * dt * 2.6); const a = this.gaze, l = Math.max(1, Math.hypot(i.ahead, i.aside)); sim.step(dt, i, { x: (Math.cos(a) * i.ahead - Math.sin(a) * i.aside) / l, z: (Math.sin(a) * i.ahead + Math.cos(a) * i.aside) / l, run: i.nitro }); if (this.walker && Math.abs(i.aside) > 0.1 && i.ahead > -0.3 && !this.look.on) this.gaze = wrap(this.gaze + i.aside * dt * 0.9); this.autosave.tick(dt); this.happen(); const { mine } = this.sim.modes.race; if (mine) this.friends.party?.drive(mine);
      if (this.mode === 'drive' && this.over && this.after >= 0 && (this.after += dt) > (this.story.on ? AFTER_STORY : AFTER)) { this.after = -1; this.mode = 'pause'; if (this.story.on) this.ui.storyEnd(!!this.story.play!.failure); else if (this.yard.on) this.ui.yardDone(); else this.ui.results(); }
    } else { this.input.read(); this.horn = false; if (this.mode === 'menu') { sim.idle(dt); if (this.paper) { this.happen(); this.ui.examFrame(); } } }
    const me = this.mode === 'menu' ? sim.car : sim.standing, room = this.mode === 'menu' ? null : this.walker?.inside ?? null; if (this.yard.on) this.town.outside(me.x, me.z, this.camera.position); else if (!this.away) this.town.update(dt, me.x, me.z, this.camera.position);
    this.askWeather(dt); if (this.mode !== 'pause') this.ui.notices.tick(dt);
    const c = sim.car, [vx, vz] = c.worldVelocity(), x = c.x + vx * c.pending, z = c.z + vz * c.pending, yaw = c.yaw + c.r * c.pending;
    this.drawCar(x, z, yaw, live ? dt : 0); this.stroll.update(this.mode === 'drive' ? dt : 0, this.mode === 'menu' ? null : this.walker, sim.footing, this.settings.coat ?? FIRST_COAT); this.cast3d.update(this.mode === 'drive' ? dt : 0, this.story, c, this.walker, this.settings.coat ?? FIRST_COAT, this.mode !== 'menu');
    if (this.story.still && this.mode !== 'menu') this.zoom(this.cast3d.film(this.camera, this.map, this.story, c, this.walker), 0); else if (this.walker && this.mode !== 'menu') this.follow(this.walker, dt, back); else this.place(x, z, yaw, dt, lookX, back);
    const dir = this.camera.getWorldDirection(new V()), f = new V(x, 0, z).addScaledVector(new V(dir.x, 0, dir.z).normalize(), this.seen === 'cabin' || this.seen === 'hood' ? 45 : 32);
    this.sky.update(dt, this.mode === 'menu' ? new V(x, 0, z) : this.walker ? new V(me.x, 0, me.z).addScaledVector(new V(dir.x, 0, dir.z).normalize(), 22) : f); this.renderer.toneMappingExposure = 0.92 + this.sky.night * 0.35; this.bloom.strength = 0.1 + this.sky.night * 0.3;
    this.props.update(sim.time); this.props.near(this.camera.position, TOUCH ? SIGHT.props : this.sight); this.trees.update(this.camera.position, dir); this.lots.update(this.camera.position, this.clock, this.mode !== 'menu'); this.cars.update(sim.traffic.cars, TOUCH ? { at: this.camera.position, dir, reach: SIGHT.cars } : undefined); this.rivals?.update(this.field3d, TOUCH ? { at: this.camera.position, dir, reach: SIGHT.cars } : undefined); this.streets.update(live ? dt : 0, this.race.heat?.track ?? null, this.race.on ? [c, ...this.race.racers.map((r) => r.body)] : []); this.examYard.update(this.mode === 'drive' ? dt : 0, this.yard, true, this.clock); this.patrols.update(sim.traffic.cars, sim.time); this.riders.update(this.mode === 'drive' ? dt : 0, this.mission, sim.car, this.model, this.camera.position, this.mode !== 'menu'); this.debris.update(this.mode === 'pause' ? 0 : dt, c.x, c.z); this.fx.update(dt, sim, this.mode === 'drive'); if (this.mode !== 'pause') this.posts.update(dt, this.camera.position);
    this.falling.update(this.mode === 'pause' ? 0 : dt, this.camera.position, this.seen === 'cabin' && this.mode !== 'menu' ? 2.6 : 0.5, this.sky.fog.color);
    const blink = this.blink(), k = sim.controls, inside = this.seen === 'cabin' || !!this.walker?.inside; this.audio.frame({ rpm: c.rpm, throttle: c.gear < 0 ? k.brake : k.throttle, speed: Math.hypot(c.u, c.v), slip: c.slip, horn: this.horn, blink: blink.any, nitro: c.nitroOn, inside, idle: this.mode !== 'drive' || !!this.walker, siren: this.siren(), rain: sim.weather === 'rain' ? 1 : 0 });
    if (this.mode !== 'menu' && (this.hudWait -= dt) <= 0) { this.hudWait = 1 / 40; this.ui.careerFrame(); this.ui.taxiFrame(); this.ui.raceFrame(); this.ui.examFrame(); this.ui.storyFrame(); this.ui.patrolFrame(sim.patrol.stop); this.ui.walkFrame(1 / 40, c.kmh); const w = this.walker; const l = sim.lamps; this.ui.frame({ x: w ? me.x : x, z: w ? me.z : z, yaw: w ? (w.inside ? w.inside.venue.heading + Math.PI : w.yaw) : yaw, kmh: w ? 0 : Math.hypot(c.u, c.v) * 3.6, rpm: c.rpm, redline: c.spec.redline, gear: this.gear(), nitro: c.nitro, limit: this.race.on ? 0 : this.yard.on ? this.yard.limit : sim.limit, street: this.yard.on ? t('yardName') : sim.street >= 0 ? this.map.raw.names[sim.street][li()] : '', route: sim.route, at: sim.at, turn: sim.turn, tells: { left: blink.left, right: blink.right, hazard: l.hazard && blink.phase, lights: l.on, high: l.high }, cruise: sim.cruise, racing: this.race.on, yard: this.yard.on ? this.yard : null, cars: this.yard.on ? [] : this.race.on ? this.race.racers.map((r) => r.body) : sim.traffic.cars }); }
    this.lens3d.scene = room ? this.stroll.room : this.scene; this.pictures.update(); if (TOUCH && !this.bloom.enabled) this.renderer.render(this.lens3d.scene, this.camera); else this.composer.render(dt); this.names();
  }
  /** Loudness of the siren of a patrol that is stopping the player. It falls silent once both stand. */
  private siren() { const s = this.sim.patrol.stop; return s && s.phase !== 'writing' ? 1 / (1 + (Math.hypot(s.car.x - this.sim.car.x, s.car.z - this.sim.car.z) / 25) ** 2) : 0; }
  private gear() { const c = this.sim.car; return c.gear < 0 ? 'R' : c.kmh < 0.5 && !this.sim.controls.throttle ? 'N' : String(c.gear); }
  private blink() { const l = this.sim.lamps, phase = this.sim.time % 0.72 < 0.4; return { phase, left: phase && (l.left || l.hazard), right: phase && (l.right || l.hazard), any: this.mode === 'drive' && (l.left || l.right || l.hazard) }; }
  private drawCar(x: number, z: number, yaw: number, dt: number) {
    const m = this.model, c = this.sim.car, s = m.spec, g = this.sim.ground, n = this.sky.night, b = this.blink(), k = this.sim.controls, l = this.sim.lamps, menu = this.mode === 'menu', on = l.on || (menu && n > 0.25);
    m.group.position.set(x, (g[0] + g[1] + g[2] + g[3]) / 4, z); m.group.rotation.set(-(g[1] + g[3] - g[0] - g[2]) / 2 / s.track, -yaw, (g[0] + g[1] - g[2] - g[3]) / 2 / s.wheelbase);
    const soft = s.mass > 1400 ? 0.8 : 1; m.body.rotation.set(-c.ay * 0.0095 * soft, 0, c.ax * 0.006 * soft); m.body.position.y = Math.sin(this.clock * 42) * 0.0006;
    this.spin -= (c.u * dt) / s.wheelRadius; m.spinners.forEach((o) => (o.rotation.z = this.spin)); m.wheels[0].rotation.y = m.wheels[1].rotation.y = menu ? -0.42 : -c.steer; m.steering.rotation.z = -c.steer * 7;
    const st: LightState = { low: on, high: l.high, brake: c.gear < 0 ? k.throttle > 0 : k.brake > 0 && !menu, reverse: c.gear < 0, left: b.left, right: b.right }; m.lights(st, n); m.damage.show(this.rehearsal ?? (this.sim.loan ? undefined : this.career.state.cars[s.id]?.marks)); m.gauges(c.kmh, menu ? 0 : c.rpm, this.gear(), 0.8, st, n > 0.3 || l.on); const inside = this.seen === 'cabin' && !menu; m.cabinView(inside, this.seen === 'hood' && !menu);
    const cs = Math.cos(yaw), sn = Math.sin(yaw), nose = s.length / 2 - 0.1; this.beam.position.set(x + cs * nose, 0.75, z + sn * nose); this.beam.target.position.set(x + cs * (nose + 20), l.high ? 0.1 : -0.9, z + sn * (nose + 20)); this.beam.intensity = on ? [0.35, 0.65, 1][m.damage.headlamps] * (l.high ? 1300 : 480) * (0.1 + n * 0.9) * (menu ? 0.45 : 1) : 0;
  }
  /** The city as one sees it from the window of the hotel room, drawn once when the lift arrives. */
  private outlook(): THREE.Texture {
    const view = (this.vista ??= Object.assign(new THREE.WebGLRenderTarget(TOUCH ? 1024 : 2048, TOUCH ? 512 : 1024, { type: THREE.HalfFloatType, samples: 4 }), { eye: new THREE.PerspectiveCamera(79.6, 2, 1, 6000) })), eye = view.eye; eye.position.set(-2553, 62, -306); eye.lookAt(-2433, 47, -186); eye.updateMatrixWorld();
    const dir = eye.getWorldDirection(new V()), was = this.renderer.getRenderTarget(); this.town.update(0, eye.position.x, eye.position.z, eye.position); this.props.near(eye.position, this.sight); this.trees.update(eye.position, dir); this.renderer.setRenderTarget(view); this.renderer.render(this.scene, eye); this.renderer.setRenderTarget(was); return view.texture;
  }
  /** Behind the shoulder of the player on foot, in the street and inside. */
  private follow(w: Walker, dt: number, back: boolean) {
    const cam = this.camera, a = this.gaze + (back ? Math.PI : 0), at = w.inside, up = at ? 0 : this.sim.footing, pt = 0.2 + this.look.pitch, d = at ? 2.7 : 3.4, dx = -Math.cos(a) * d * Math.cos(pt), dz = -Math.sin(a) * d * Math.cos(pt); let k = 1;
    if (at) { const e = 0.25, { width, depth } = at.room, lim = (p: number, v: number, lo: number, hi: number) => (v < 0 ? (lo - p) / v : v > 0 ? (hi - p) / v : 1); k = Math.max(0.12, Math.min(1, lim(w.x, dx, -width / 2 + e, width / 2 - e), lim(w.z, dz, e, depth - e))); for (const b of at.room.blocks) if (b.h > 2.6) k = Math.min(k, Math.max(0.12, meets(w.x, w.z, dx, dz, b) - 0.05)); } else { const see = this.map.sight(w.x, w.z, w.x + dx * 1.08, w.z + dz * 1.08); k = see < 1 ? Math.max(0.12, see * 0.9) : 1; }
    this.pull = k < this.pull || this.fresh ? k : this.pull + (k - this.pull) * Math.min(1, dt * 4); this.fresh = false; const y = up + 1.62 + Math.sin(pt) * d * Math.max(0.35, this.pull) + (1 - this.pull) * 0.35;
    cam.position.set(w.x + dx * this.pull, Math.max(up + 0.4, at ? Math.min(at.room.height - 0.3, y) : y), w.z + dz * this.pull); cam.lookAt(w.x + Math.cos(a) * 1.5, up + 1.45, w.z + Math.sin(a) * 1.5); this.zoom(at ? 64 : 58, dt);
  }
  private place(x: number, z: number, yaw: number, dt: number, lookX: number, back: boolean) {
    const cam = this.camera, c = this.sim.car, m = this.model, s = this.mode === 'menu' ? m.spec : c.spec, up = this.sim.ground.reduce((a, b) => a + b) / 4; let lens = 58;
    if (this.mode === 'menu') {
      if (this.look.idle < 0) this.look.idle += dt; else this.orbit += dt * 0.05; const w = innerWidth, a = yaw + this.orbit, lying = w > innerHeight && innerHeight <= 520, wide = w > 900 || lying, big = Math.max(1, s.length / 5.2, s.height / 1.9), d = (wide ? 6.4 : 8.2) * big; cam.position.set(x + Math.cos(a) * d, 1.55, z + Math.sin(a) * d); const f = this.map.sight(x, z, cam.position.x, cam.position.z); if (f < 1) cam.position.set(x + Math.cos(a) * d * f * 0.92, 1.55, z + Math.sin(a) * d * f * 0.92); cam.position.y = 1.55 * (1 + (big - 1) * 0.6); cam.lookAt(x, 0.75 + (s.height - 1.45) * 0.4, z);
      cam.setViewOffset(w, innerHeight, lying ? w * 0.2 : wide ? 190 : 0, lying ? -38 : wide ? 10 : 130, w, innerHeight); lens = 42; this.zoom(lens, 0); return;
    }
    const L = this.look; if (!L.on) { L.idle += dt; if (L.idle > 0.9 && (c.kmh > 6 || this.view === 'cabin')) { const k = Math.exp(-dt * 3.5); L.yaw *= k; L.pitch *= k; } } const turn = back ? Math.PI : L.yaw + lookX * 1.9 * (this.view === 'cabin' ? 1 : -1);
    this.shake = Math.max(0, this.shake - dt * 2.6); const j = this.shake ** 2 * 0.22, jx = Math.sin(this.clock * 71) * j, jy = Math.sin(this.clock * 93 + 1) * j;
    if (this.view === 'cabin' || this.view === 'hood') {
      m.group.updateMatrixWorld(true); const inside = this.view === 'cabin', p = inside ? m.eye.clone() : s.kind === 'truck' || s.kind === 'bus' || s.kind === 'van' ? new V(s.wheelbase / 2 + s.frontOverhang + 0.15, m.eye.y, 0) : new V(s.wheelbase * 0.2, s.height * 0.86, 0); if (inside) p.y += 0.035; const eye = p.clone(); if (back && inside) eye.z += 0.12; m.body.localToWorld(eye); const a = turn + (inside && !back ? THREE.MathUtils.clamp(c.steer * 0.5, -0.16, 0.16) : 0), pitch = -L.pitch - (inside ? -0.02 : 0.05), t3 = p.clone().add(new V(Math.cos(a) * Math.cos(pitch), Math.sin(pitch), Math.sin(a) * Math.cos(pitch)).multiplyScalar(10)); m.body.localToWorld(t3); cam.position.copy(eye).add(new V(jx, jy, 0)); cam.lookAt(t3); this.zoom(inside ? 66 : 62, dt); this.camYaw = yaw; return;
    }
    // The chase camera follows the direction of travel, a little late.
    const sp = Math.hypot(c.u, c.v), heading = sp > 3 && c.u > 0 ? yaw + THREE.MathUtils.clamp(Math.atan2(c.v, Math.max(2, c.u)), -0.6, 0.6) * 0.6 : yaw; this.camYaw = wrap(this.camYaw + wrap(heading - this.camYaw) * (1 - Math.exp(-dt * (sp > 1 ? 5.2 : 3))));
    const far = this.view === 'far', d = (far ? 9.2 : 5.9) + (s.length - 4) * 0.75 + sp * 0.018 + (c.nitroOn ? 0.5 : 0), h = (far ? 3.3 : 1.85) + s.height * 0.12 + Math.max(0, s.height - 1.9) * 0.6, a = this.camYaw + turn, pt = THREE.MathUtils.clamp(0.02 + L.pitch, -0.25, 0.8), dx = -Math.cos(a) * d * Math.cos(pt), dz = -Math.sin(a) * d * Math.cos(pt), see = this.map.sight(x, z, x + dx * 1.06, z + dz * 1.06), want = see < 1 ? Math.max(0.25, see * 0.93) : 1; this.pull = want < this.pull ? want : this.pull + (want - this.pull) * Math.min(1, dt * 3);
    const px = x + dx * this.pull, pz = z + dz * this.pull; cam.position.set(px + jx, Math.max(0.5, Math.min(ceiling(this.sim.places, px, pz), up + h + Math.sin(pt) * d)), pz + jy); cam.lookAt(x + Math.cos(a) * 2.2, up + s.height * 0.72 + jy, z + Math.sin(a) * 2.2); lens = 57 + Math.min(16, sp * 0.24) + (c.nitroOn ? 6 : 0); this.zoom(lens, dt);
  }
  private zoom(v: number, dt: number) { this.lens += (v - this.lens) * (dt ? Math.min(1, dt * 4) : 1); const fov = this.mode === 'menu' ? this.lens : lensFor(this.lens, this.camera.aspect); if (Math.abs(this.camera.fov - fov) > 0.01) { this.camera.fov = fov; this.camera.updateProjectionMatrix(); } }
  spec(): CarSpec { return this.sim.car.spec; }
}
