import '@fontsource-variable/onest'; import '@fontsource/russo-one'; import './style.css'; import './career.css'; import './fines.css'; import './patrol.css'; import './places.css'; import './income.css'; import './showroom.css'; import './paint.css'; import './taxi.css'; import './rent.css'; import './touch.css'; import './walk.css'; import './race.css'; import './exam.css'; import './story.css'; import './friends.css';
import { creditsDialog } from './credits';
import { CARS } from '../car/specs';
import { fill, getLang, LANGS, li, meters, sum, t, type Key, type Lang } from '../i18n';
import { CAR_COSTS, SPEED_TOLERANCE, type CarId } from '../career/rules';
import type { Checkpoint } from '../career/checkpoints';
import type { Action } from '../input';
import { PLACE_KINDS, PLACE_LOOKS } from '../place-kinds';
import type { Place, PlaceKind } from '../places';
import type { CityMap } from '../world/data';
import type { Route } from '../world/route';
import { CareerBar } from './career-bar';
import { h } from './dom';
import { FinesButton, finesDialog } from './fines';
import { incomeDialog } from './income';
import { drawPlaces, nearestButtons, placeIcon, placeLegend } from './place-marks';
import { Notices } from './notices';
import { PaintRow, type PaintHost } from './paint-row';
import { PanelHost } from './panels';
import { PatrolPrompt } from './patrol-prompt';
import { TaxiCard } from './taxi-card';
import { touchPads } from './touch-pads';
import { TOUCH, type Fingers } from '../touch';
import { stakeNote, taxiDialog, type TaxiHost } from './taxi-dialog';
import { WalkPanel, type WalkHost } from './walk-panel';
import { GOAL_COLORS } from './taxi-look';
import { FriendsDialog, type FriendsHost } from './friends-dialog';
import { raceDialog, ResultsDialog, type RaceChoice, type RaceHost } from './race-dialog';
import { RaceHud } from './race-hud';
import { centreDialog, PaperDialog, returnLabel, yardResults, type ExamHost } from './exam-dialog';
import { ExamHud } from './exam-hud';
import { storyDialog, storyDoneDialog, storyFailedDialog, type StoryHost } from './story-dialog';
import { StoryHud } from './story-hud';
import { say } from './story-look';
import { COMING, EPISODES } from '../story/episodes';
import { drawYard } from './yard-map';
import { showroomDialog, whyNot, type ShowroomHost } from './showroom';
import type { TaxiView } from '../taxi/taxi';
import type { YardView } from '../exam/yard';
import type { Stop } from '../patrol';
import type { Weather, WeatherChoice } from '../weather';
import { checkpointLegend, drawCheckpoints } from './checkpoint-marks';
import { drawMap, drawRoute, MAPC } from './mapdraw';

export interface Settings { lang: Lang; time: 'now' | 'morning' | 'day' | 'evening' | 'night'; weather: WeatherChoice; traffic: 0 | 1 | 2 | 3; quality: 'eco' | 'auto' | 'ultra'; sound: boolean; /** What the player wears. */ coat?: number; /** The race chosen last. */ race?: RaceChoice; /** What friends call the player. */ name?: string; /** Where the car stood last. */ at?: { x: number; z: number } }
export interface Host extends ShowroomHost, PaintHost, TaxiHost, WalkHost, RaceHost, FriendsHost, ExamHost, StoryHost {
  /** The order or the step of the story that has a place to get to. */
  readonly mission: TaxiView;
  settings: Settings; map: CityMap; change(k: keyof Settings): void; start(): void; resume(): void; toMenu(): void; act(a: Action): void;
  route(x: number, z: number): boolean; clearRoute(): void; teleport(x: number, z: number): void; me(): { x: number; z: number; yaw: number }; currentRoute(): Route | null; startPlace(): string; mapClosed(): void;
  nearPlace(): Place | null; readonly places: readonly Place[]; /** Leads to the nearest place of a kind; false when there is no way. */ routeTo(kind: PlaceKind): boolean;
  /** The car on show in the menu. It may be one the player does not own. */
  readonly viewed: CarId; viewCar(id: CarId): void;
  /** Tashkent's weather now: undefined while it is being asked for, null when it could not be had. */
  readonly realWeather: Weather | null | undefined;
  /** What the pads on the screen write to. */
  readonly fingers: Fingers;
  /** Stops the game to choose a race. */
  chooseRace(): void;
  /** Stops the game to choose a taxi service. */
  chooseWork(): void;
  /** Stops the game at a showroom and opens it. */
  browse(): void;
}
const I = (d: string, fill = false) => `<svg viewBox="0 0 24 24" fill="${fill ? 'currentColor' : 'none'}" stroke="${fill ? 'none' : 'currentColor'}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const ICON = {
  taxi: I('<rect x="2.500" y="6.500" width="19" height="11" rx="2"/><path d="M9 10h6M12 10v4.500M5.500 20.500h13"/>'),
  prev: I('<path d="M15 5l-7 7 7 7"/>'), next: I('<path d="M9 5l7 7-7 7"/>'), pause: I('<path d="M7 5h3.5v14H7zM13.5 5H17v14h-3.5z"/>', true), map: I('<path d="M9 4L3 6.5v13L9 17l6 3 6-2.5v-13L15 7z"/><path d="M9 4v13M15 7v13"/>'), cam: I('<path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/>'), sound: I('<path d="M4 9.5h4L13 5v14l-5-4.5H4z"/><path d="M16.5 9a4 4 0 010 6M19 6.5a8 8 0 010 11"/>'), lock: I('<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 018 0v3"/>'), mute: I('<path d="M4 9.5h4L13 5v14l-5-4.5H4z"/><path d="M17 9.5l5 5M22 9.5l-5 5"/>'), close: I('<path d="M6 6l12 12M18 6L6 18"/>'), plus: I('<path d="M12 5v14M5 12h14"/>'), minus: I('<path d="M5 12h14"/>'), me: I('<path d="M12 3l7 17-7-4-7 4z"/>', true),
  left: I('<path d="M11 5L3 12l8 7v-4.500h10v-5H11z"/>', true), right: I('<path d="M13 5l8 7-8 7v-4.500H3v-5h10z"/>', true), hazard: I('<path d="M12 4l9 16H3z"/><path d="M12 10v5"/>'), low: I('<path d="M13 5c5 0 8 3 8 7s-3 7-8 7c1.500-4 1.500-10 0-14z"/><path d="M9 7l-6 2M9 11.500l-6 2M9 16l-6 2"/>'), high: I('<path d="M13 5c5 0 8 3 8 7s-3 7-8 7c1.500-4 1.500-10 0-14z"/><path d="M9 7H3M9 12H3M9 17H3"/>'),
  tl: I('<path d="M17 20v-8a3 3 0 00-3-3H5M9 4.500L4.500 9 9 13.500"/>'), tr: I('<path d="M7 20v-8a3 3 0 013-3h9M15 4.500L19.500 9 15 13.500"/>'), up: I('<path d="M12 20V5M6 10.500L12 4.500l6 6"/>'), ut: I('<path d="M17 20V9.500a4.500 4.500 0 00-9 0V15M4 11.500L8 15.500l4-4"/>'), flag: I('<path d="M6 21V4h12l-3 4.500 3 4.500H6"/>'),
};
/** The drawing under the round map: half its side in metres, and px per metre. */
const PLAN = { half: 800, k: 0.75 };
/** Below this many px per metre the big map leaves out cameras, and lots: there are hundreds. */
const MARKS = { posts: 0.22, lots: 0.07 };
const osm = () => h('a', { href: 'https://www.openstreetmap.org/copyright', target: '_blank', rel: 'noopener' }, '© OpenStreetMap contributors');

export class UI {
  private root = document.getElementById('ui')!; private host!: Host; private load: HTMLElement; private bar: HTMLElement; private menuEl: HTMLElement | null = null; private hudEl: HTMLElement | null = null; private dlg: HTMLElement | null = null; readonly notices = new Notices(); private career = new CareerBar(); private fines: FinesButton | null = null; private income: HTMLElement | null = null; private cars: HTMLElement | null = null; private running = false; private leave: (() => void) | null = null; private business: PanelHost | null = null; private patrol: PatrolPrompt | null = null; private paint: PaintRow | null = null; private taxi: TaxiCard | null = null; private sky: HTMLElement | null = null; private walk: WalkPanel | null = null; private race: RaceHud | null = null; private exam: ExamHud | null = null; private tale: StoryHud | null = null; private paper: PaperDialog | null = null; private club: FriendsDialog | null = null; private table: ResultsDialog | null = null; private examOpen: HTMLElement | null = null;
  private mini!: CanvasRenderingContext2D; private dash!: CanvasRenderingContext2D; private navEl!: HTMLElement; private street!: HTMLElement; private tells: Record<string, HTMLElement> = {}; private readonly plan = { x: Infinity, z: Infinity, squares: 0, drawn: 0, image: document.createElement('canvas'), checkpoints: [] as Checkpoint[], places: [] as Place[] }; private navKey = '';
  constructor() { document.documentElement.classList.toggle('touch', TOUCH); this.bar = h('i'); this.load = h('div', { class: 'load' }, h('h1', {}, 'Toshkent Ko‘chalari'), h('div', { class: 'bar' }, this.bar), h('p', {}, t('loading'))); this.root.append(this.load); }
  progress(v: number) { this.bar.style.width = `${v * 100}%`; }
  fail(msg?: string) { this.load.querySelector('p')!.textContent = t('failed'); this.load.querySelector('.bar')!.remove(); if (msg) console.error(msg); }
  ready(host: Host) { this.host = host; this.load.classList.add('done'); setTimeout(() => this.load.remove(), 600); this.root.append(this.notices.el); }
  /** A camera's flash, seen from anywhere. */
  flash() { const e = h('div', { class: 'flash', 'aria-hidden': 'true', animationend: () => e.remove() }); this.root.prepend(e); }
  toast(title: string) { this.notices.push({ title, seconds: 2.6 }); }
  /** Brings money, level and record on the screen up to date. */
  careerFrame() { this.career.update(this.host.career); this.fines?.update(this.host.career); this.business?.update(); this.paint?.update(); }
  /** Says what the real weather is, under the choice of weather. */
  weatherFrame() { if (!this.sky) return; const { realWeather: w, settings } = this.host; this.sky.textContent = settings.weather !== 'real' ? '' : w === undefined ? t('weatherAsked') : w === null ? t('weatherMissing') : fill('weatherNow', { is: t(w).toLowerCase() }); }
  private weatherRow() { this.sky = h('small', { class: 'sky-note', role: 'status' }); const row = this.row('weather', this.seg('weather', [['real', t('realWeather')], ['clear', t('clear')], ['rain', t('rain')], ['snow', t('snow')], ['fog', t('fog')]])); row.append(this.sky); row.addEventListener('click', () => this.weatherFrame()); this.weatherFrame(); return row; }
  /** Brings the taxi order up to date. */
  taxiFrame() { this.taxi?.update(); }
  /** Money that comes in too often for a message of its own. */
  careerGain(money: number) { this.career.gain(money); }
  /** What the player on foot can do now. */
  walkFrame(dt: number, kmh: number) { this.walk?.update(dt, kmh); }
  /** A number key pressed at a till. */
  pickGood(n: number) { this.walk?.pick(n); }
  /** What the patrol that is stopping the player wants. */
  patrolFrame(stop: Stop | null) { this.patrol?.update(stop); }
  /** Opens the panel of a place, or closes it. */
  showPlace(p: Place | null) { this.business?.show(p); }
  private seg<T extends string | number | boolean>(key: keyof Settings, opts: [T, string][]) { const s = this.host.settings as unknown as Record<string, unknown>, box = h('div', { class: 'seg', role: 'group' }); for (const [v, label] of opts) box.append(h('button', { type: 'button', 'aria-pressed': String(s[key] === v), click: (e) => { s[key] = v; box.querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', String(b === e.currentTarget))); this.host.change(key); } }, label)); return box; }
  private row(label: Key, el: HTMLElement) { return h('div', { class: 'row' }, h('span', {}, t(label)), el); }
  menu(running: boolean) {
    this.clear(); this.running = running; const s = this.host.settings, spec = CARS.find((c) => c.id === this.host.viewed)!, owned = this.host.career.has(spec.id), why = whyNot(this.host.career, spec.id), step = (d: number) => { this.host.viewCar(CARS[(CARS.indexOf(spec) + d + CARS.length) % CARS.length].id); this.menu(running); };
    this.paint = this.host.career.owns(spec.id) && spec.colors.length > 1 ? new PaintRow(this.host) : null;
    this.menuEl = h('div', { class: 'menu' },
      h('div', { class: 'brand' }, h('h1', {}, 'Toshkent Ko‘chalari'), h('p', {}, t('tagline'))),
      h('div', { class: 'showcar' }, h('div', {}, h('small', {}, spec.maker), h('h2', {}, spec.name), ...(owned ? [] : [h('p', { class: 'locked' }, h('span', { html: ICON.lock, style: 'display:flex' }), h('span', {}, [fill('priceIs', { sum: sum(CAR_COSTS[spec.id].price) }), ...(why.length ? why : [t('canBuy')])].join('.\n')))]), h('div', { class: 'pick', style: 'margin-top:14px' }, h('button', { class: 'arrow', type: 'button', 'aria-label': '‹', html: ICON.prev, click: () => step(-1) }), h('span', {}, `${CARS.indexOf(spec) + 1} / ${CARS.length}`), h('button', { class: 'arrow', type: 'button', 'aria-label': '›', html: ICON.next, click: () => step(1) }))),
        h('div', { class: 'stats' }, ...([['power', `${spec.powerHp} ${t('hp')}`], ['accel', spec.zeroTo100 ? `${spec.zeroTo100} ${t('sec')}` : '—'], ['top', `${spec.topSpeed} ${t('kmh')}`]] as [Key, string][]).map(([k, v]) => h('div', {}, h('b', {}, v), h('i', {}, t(k)))))),
      h('div', { class: 'panel setup' }, ...(this.paint ? [this.paint.el] : []), this.row('from', h('button', { class: 'place', type: 'button', click: () => this.map() }, h('span', {}, this.host.startPlace()), h('em', {}, t('map')))),
        this.row('time', this.seg('time', [['now', t('now')], ['morning', t('morning')], ['day', t('day')], ['evening', t('evening')], ['night', t('night')]])), this.weatherRow(), this.row('traffic', this.seg('traffic', [[0, t('none')], [1, t('light')], [2, t('normal')], [3, t('heavy')]])),
        this.row('quality', this.seg('quality', [['eco', t('eco')], ['auto', t('auto')], ['ultra', t('ultra')]])), this.row('sound', this.seg('sound', [[true, t('on')], [false, t('off')]])), h('div', { class: 'seg', role: 'group' }, ...LANGS.map((l) => h('button', { type: 'button', lang: l, 'aria-pressed': String(getLang() === l), click: () => { s.lang = l; this.host.change('lang'); this.menu(running); } }, { uz: 'O‘zbekcha', ru: 'Русский', en: 'English' }[l]))),
        ...stakeNote(this.host.taxi), h('div', { class: owned ? 'starts' : '' }, h('button', { class: 'go', type: 'button', id: 'go', style: owned ? undefined : 'width:100%', click: () => owned ? this.host.start() : this.showroom() }, !owned ? t('toShowroom') : running ? t('resume') : t('start')), ...(owned ? [h('button', { class: 'go story-open', type: 'button', click: () => this.tales() }, h('b', {}, t('story')), h('span', {}, this.storyStands())), h('button', { class: 'go taxi-open', type: 'button', click: () => this.work() }, t('taxi')), h('button', { class: 'go race-open', type: 'button', click: () => this.racing() }, t('race'))] : []))),
      h('div', { class: 'record' }, this.career.el, h('div', { class: 'ask' }, (this.cars = h('button', { class: 'plain showroom-open', type: 'button', click: () => this.showroom() }, t('showroom'))), (this.examOpen = h('button', { class: 'plain exam-open', type: 'button', click: () => this.centre() }, t('examCentre'))), this.incomeButton(), this.finesButton())), h('div', { class: 'credit' }, osm(), h('button', { type: 'button', click: () => this.open(creditsDialog(() => this.closeDialog()), () => this.closeDialog()) }, t('credits'))));
    this.root.prepend(this.menuEl); this.careerFrame();
  }
  /** Leads to the fines and comes back to the screen it was opened from. */
  private finesButton() { this.fines = new FinesButton(() => this.showFines()); this.fines.update(this.host.career); return this.fines.el; }
  private showFines() { this.step((back) => finesDialog(this.host.career, (c) => this.host.command(c), back), () => this.fines?.el); }
  private incomeButton() { return (this.income = h('button', { class: 'plain income-open', type: 'button', click: () => this.step((back) => incomeDialog(this.host.career, back), () => this.income) }, t('incomeAndLevel'))); }
  /** Every car side by side, over the menu or at a showroom in the city. */
  showroom() {
    const driving = !!this.hudEl, back = () => { if (driving) this.host.resume(); else { this.menu(this.running); this.cars?.focus(); } };
    this.open(showroomDialog(this.host, driving ? this.host.career.state.current : this.host.viewed, back), back);
  }
  /** The taxi services, over the menu or over the standing game. */
  work() { const driving = !!this.hudEl, back = () => { if (driving) this.host.resume(); else { this.closeDialog(); this.menuEl?.querySelector<HTMLElement>('.taxi-open')?.focus(); } }; this.open(taxiDialog(this.host, back), back); }
  /** The choice of a race, over the menu or over the standing game. */
  racing() { const driving = !!this.hudEl, back = () => { if (driving) this.host.resume(); else { this.closeDialog(); this.menuEl?.querySelector<HTMLElement>('.race-open')?.focus(); } }; this.open(raceDialog(this.host, back, () => this.friends()), back); }
  /** The room for races with friends, over the menu or over the standing game. */
  friends() { const driving = !!this.hudEl, back = () => { if (driving) this.host.resume(); else { this.closeDialog(); this.menuEl?.querySelector<HTMLElement>('.race-open')?.focus(); } }, club = new FriendsDialog(this.host, back, () => { this.host.leaveRoom(); this.racing(); }); this.open(club.el, () => club.back()); this.club = club; }
  /** Brings the people in the room up to date. */
  friendsFrame() { this.club?.update(); }
  /** The episodes of the story, over the menu or over the standing game. */
  tales() { const driving = !!this.hudEl, back = () => { if (driving) this.host.resume(); else { this.closeDialog(); this.menuEl?.querySelector<HTMLElement>('.story-open')?.focus(); } }; this.open(storyDialog(this.host, back), back); }
  /** The episode that is waiting. */
  private storyStands() { const { done } = this.host.career.state.story, e = EPISODES[done]; return e ? `${fill('episodeN', { n: done + 1 })}: ${say(e.title)}` : t(COMING.length ? 'comingSoon' : 'storyWhole'); }
  /** An episode is over, or has to be tried again. */
  storyEnd(failed: boolean) { this.open(failed ? storyFailedDialog(this.host) : storyDoneDialog(this.host), () => this.host.leaveStory()); this.dlg!.querySelector<HTMLElement>('.go')?.focus(); }
  /** Brings the task and the talk up to date. */
  storyFrame() { this.tale?.update(!!this.dlg); }
  /** Who came where. */
  results() { const table = new ResultsDialog(this.host); this.open(table.el, () => this.host.leaveRace()); this.table = table; this.dlg!.querySelector<HTMLElement>('.again')?.focus(); }
  /** Brings place, lap and time up to date. */
  raceFrame() { this.race?.update(); this.table?.update(); }
  /** Writes names over the cars of friends. */
  raceNames(all: Parameters<RaceHud['names']>[0]) { this.race?.names(all); }
  /** The exam centre, over the main menu. */
  centre() { const back = () => { this.closeDialog(); this.examOpen?.focus(); }; this.open(centreDialog(this.host, back, (kind) => this.sitExam(kind)), back); }
  private sitExam(kind: 'exam' | 'practice') { this.host.theory({ do: 'theoryStart', kind }); const p = new PaperDialog(this.host, () => this.centre()); this.open(p.el, () => p.back()); this.paper = p; }
  /** Every mistake made in the yard. */
  yardDone() { this.open(yardResults(this.host), () => this.host.leaveYard()); this.dlg!.querySelector<HTMLElement>('.go')?.focus(); }
  /** Brings the clocks and the words of the examiner up to date. */
  examFrame() { this.exam?.update(); this.paper?.update(); }
  private open(dialog: HTMLElement, back: () => void) { this.closeDialog(); this.dlg = dialog; this.leave = back; this.root.append(dialog); (dialog.firstElementChild as HTMLElement).focus(); }
  /** One step back from a dialog, wherever the keyboard is. */
  back() { if (this.leave) this.leave(); else this.closeDialog(); }
  /** Opens a dialog in place of the pause screen or over the menu; closing it leads back there, to the button it came from. */
  private step(dialog: (back: () => void) => HTMLElement, button: () => HTMLElement | null | undefined) {
    const paused = !!this.hudEl, back = () => { if (paused) this.pause(); else this.closeDialog(); button()?.focus(); };
    this.open(dialog(back), back);
  }
  hud() {
    this.clear(); const b = (id: Action, icon: string, label: Key) => { const e = h('button', { type: 'button', html: icon, 'aria-label': t(label), title: t(label), click: (ev) => { (ev.currentTarget as HTMLElement).blur(); this.host.act(id); } }); return e; }, ic = (...a: Parameters<typeof b>) => { const e = b(...a); e.className = 'icon'; return e; };
    this.tells = { left: b('left', ICON.left, 'kSignals'), hazard: b('hazard', ICON.hazard, 'kHazard'), right: b('right', ICON.right, 'kSignals'), lights: b('lights', ICON.low, 'kLights'), high: b('high', ICON.high, 'kHigh') };
    const m = h('canvas', { width: '432', height: '432' }) as HTMLCanvasElement, d = h('canvas', { width: '472', height: '380' }) as HTMLCanvasElement; this.mini = m.getContext('2d')!; this.dash = d.getContext('2d')!; this.street = h('p'); this.navEl = h('div', { class: 'panel nav', hidden: true }); this.navKey = '';
    const snd = h('button', { class: 'icon', type: 'button', 'aria-label': t('sound'), html: this.host.settings.sound ? ICON.sound : ICON.mute, click: (e) => { const el = e.currentTarget as HTMLElement; this.host.settings.sound = !this.host.settings.sound; el.innerHTML = this.host.settings.sound ? ICON.sound : ICON.mute; el.blur(); this.host.change('sound'); } });
    this.hudEl = h('div', { class: 'hud' }, h('div', { class: 'tr' }, ic('taxi', ICON.taxi, 'kTaxi'), ic('map', ICON.map, 'map'), ...PLACE_KINDS.map((k) => ic(k, placeIcon(k), PLACE_LOOKS[k].nearest)), ic('camera', ICON.cam, 'kCam'), snd, ic('pause', ICON.pause, 'pause')), this.navEl, this.host.story.on ? (this.tale = new StoryHud(this.host)).card : (this.taxi = new TaxiCard(this.host, () => this.host.chooseWork())).el, h('div', { class: 'mini' }, this.street, m), h('div', { class: 'attr' }, osm()), h('div', { class: 'tell' }, ...Object.values(this.tells)), h('div', { class: 'dash' }, d), this.career.el); this.careerFrame();
    this.business = new PanelHost(this.host.career, (c) => this.host.command(c), () => this.host.browse()); this.patrol = new PatrolPrompt(); this.hudEl.append(...(TOUCH ? touchPads(this.host.fingers) : []), this.business.el, this.patrol.el, (this.walk = new WalkPanel(this.host)).el); this.business.show(this.host.nearPlace()); this.race = null; if (this.host.race.on) { this.hudEl.classList.add('racing'); this.race = new RaceHud(this.host.race, () => this.host.act('reset')); this.hudEl.append(...this.race.els); this.race.update(); } this.exam = null; if (this.host.yard.on) { this.hudEl.classList.add('testing'); this.exam = new ExamHud(this.host.yard, () => this.host.yardSkip()); this.hudEl.append(...this.exam.els); this.exam.update(); } if (this.tale) { this.hudEl.classList.add('telling'); this.hudEl.append(this.tale.talk); this.tale.update(); } this.root.prepend(this.hudEl);
  }
  clear() { this.menuEl?.remove(); this.hudEl?.remove(); this.dlg?.remove(); this.menuEl = this.hudEl = this.dlg = this.leave = this.club = this.table = this.paper = this.exam = this.tale = null; this.business = this.patrol = this.paint = this.taxi = this.walk = this.race = null; }
  get dialogOpen() { return !!this.dlg; }
  closeDialog() { this.dlg?.remove(); this.dlg = this.leave = this.club = this.table = this.paper = null; }
  pause() {
    this.closeDialog(); const K: [string, Key][] = [['W A S D', 'kDrive'], ['Space', 'kHand'], ['Shift', 'kNitro'], ['C', 'kCam'], ['V', 'kCabin'], ['Q', 'kBack'], ['Z  B', 'kSignals'], ['X', 'kHazard'], ['L', 'kLights'], ['F', 'kHigh'], ['H', 'kHorn'], ['I', 'kCruise'], ['R', 'kReset'], ['M', 'map'], ['E', 'kDoor'], ['P', 'kTaxi'], ['Y  N', 'kAnswer'], ...PLACE_KINDS.map((k): [string, Key] => [PLACE_LOOKS[k].letter, PLACE_LOOKS[k].nearest]), ['Esc', 'kPause']], go = h('button', { class: 'go', type: 'button', click: () => this.host.resume() }, t('resume')), plain = (label: Key, click: () => void, cls = '') => h('button', { class: `plain ${cls}`, type: 'button', click }, t(label));
    this.dlg = h('div', { class: 'veil' }, h('div', { class: 'panel pause', role: 'dialog', 'aria-modal': 'true', 'aria-label': t('pause') }, h('div', { class: 'acts' }, h('h2', {}, t('pause')), go, ...(this.host.story.on ? [plain('kReset', () => { this.host.resume(); this.host.act('reset'); }), plain('freshEpisode', () => void this.host.startStory(this.host.story.play!.episode, true), 'story-again'), plain('leaveStory', () => this.host.leaveStory(), 'story-leave')] : this.host.race.on ? [...(this.host.race.heat!.setup.friends ? [] : [plain('restart', () => this.host.restartRace(), 'race-restart')]), plain('toTrack', () => { this.host.resume(); this.host.act('reset'); }), plain('leaveRace', () => this.host.leaveRace(), 'race-leave')] : this.host.yard.on ? [plain('startOver', () => this.host.yardAgain(), 'yard-again'), h('button', { class: 'plain yard-reset', type: 'button', click: () => { this.host.resume(); this.host.act('reset'); } }, returnLabel(this.host.yard.test!.kind === 'exam')), plain('leaveYard', () => this.host.leaveYard(), 'yard-leave')] : [plain('story', () => this.host.chooseStory(), 'story-choose'), plain('race', () => this.host.chooseRace(), 'race-choose'), plain('map', () => { this.host.resume(); this.host.act('map'); }), plain('kReset', () => { this.host.resume(); this.host.act('reset'); }), this.incomeButton(), this.finesButton(), plain('menu', () => this.host.toMenu())]), ...(this.host.story.on ? [] : [this.row('time', this.seg('time', [['now', t('now')], ['morning', t('morning')], ['day', t('day')]])), this.seg('time', [['evening', t('evening')], ['night', t('night')]])]), this.weatherRow(), ...(TOUCH ? [this.row('sound', this.seg('sound', [[true, t('on')], [false, t('off')]]))] : [])), TOUCH ? h('div', { class: 'keys help' }, h('h3', {}, t('keys')), h('p', {}, t('touchHelp')), h('p', {}, t('walkHelp'))) : h('div', { class: 'keys' }, h('h3', {}, t('keys')), ...K.flatMap(([k, l]) => [h('kbd', {}, k), h('span', {}, t(l))])))); this.root.append(this.dlg); go.focus();
  }
  /** Full map: pick a destination while driving, or a starting point from the menu. */
  map() {
    this.closeDialog(); const host = this.host, map = host.map, driving = !!this.hudEl, me = host.me(), H = map.half, view = { x: me.x, z: me.z, k: 0.8 }; let sel: { x: number; z: number; label: string } | null = null;
    const cv = h('canvas') as HTMLCanvasElement, g = cv.getContext('2d')!, list = h('div', { class: 'list' }), info = h('p', {}, t('pick')), close = () => { this.closeDialog(); host.mapClosed(); };
    const go = h('button', { class: 'go', type: 'button', disabled: true, click: () => { if (!sel) return; if (driving) { if (host.route(sel.x, sel.z)) close(); else info.textContent = t('noRoute'); } else { host.teleport(sel.x, sel.z); close(); this.menu(false); } } }, driving ? t('setRoute') : t('goHere')) as HTMLButtonElement, off = h('button', { class: 'plain', type: 'button', hidden: !host.currentRoute(), click: () => { host.clearRoute(); off.hidden = true; paint(); } }, t('clearRoute')); go.style.opacity = '.45';
    const pick = (x: number, z: number, label: string, centre: boolean) => { sel = { x, z, label }; info.textContent = `${label}, ${meters(Math.hypot(x - me.x, z - me.z))}`; go.disabled = false; go.style.opacity = '1'; if (centre) { view.x = x; view.z = z; view.k = Math.max(view.k, 0.9); } paint(); };
    const paint = () => { const r = cv.getBoundingClientRect(), dpr = Math.min(2, devicePixelRatio); if (cv.width !== Math.round(r.width * dpr)) { cv.width = Math.round(r.width * dpr); } if (cv.height !== Math.round(r.height * dpr)) cv.height = Math.round(r.height * dpr); const k = view.k * dpr; g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = MAPC.bg; g.fillRect(0, 0, cv.width, cv.height); g.setTransform(k, 0, 0, k, cv.width / 2 - view.x * k, cv.height / 2 - view.z * k); const hw = cv.width / 2 / k, hh = cv.height / 2 / k; drawMap(g, map, view.k, { x0: view.x - hw, x1: view.x + hw, z0: view.z - hh, z1: view.z + hh }, true); if (view.k > MARKS.posts) drawCheckpoints(g, host.career.checkpoints, view.k); if (view.k > MARKS.lots) drawPlaces(g, host.places, view.k); const rt = host.currentRoute(); if (rt) drawRoute(g, rt, view.k); this.goal(g, view.k); if (sel) { g.fillStyle = MAPC.route; g.beginPath(); g.arc(sel.x, sel.z, 9 / view.k, 0, 7); g.fill(); g.fillStyle = MAPC.bg; g.beginPath(); g.arc(sel.x, sel.z, 4 / view.k, 0, 7); g.fill(); } arrow(g, me.x, me.z, me.yaw, 11 / view.k); };
    const clamp = () => { view.k = Math.max(0.03, Math.min(4, view.k)); view.x = Math.max(-H, Math.min(H, view.x)); view.z = Math.max(-H, Math.min(H, view.z)); }, zoom = (f: number, px = 0, py = 0) => { const k0 = view.k; view.k *= f; clamp(); view.x += px / k0 - px / view.k; view.z += py / k0 - py / view.k; clamp(); paint(); };
    let drag: { x: number; y: number; moved: boolean } | null = null; const down = new Map<number, { x: number; y: number }>();
    /** Middle of two fingers, from the middle of the map, and how far apart they are. */
    const pinch = () => { const [a, b] = [...down.values()], r = cv.getBoundingClientRect(); return { x: (a.x + b.x) / 2 - r.left - r.width / 2, y: (a.y + b.y) / 2 - r.top - r.height / 2, d: Math.max(10, Math.hypot(a.x - b.x, a.y - b.y)) }; }, lift = (e: PointerEvent) => { down.delete(e.pointerId); if (down.size) drag = null; };
    cv.addEventListener('pointercancel', (e) => { lift(e); drag = null; });
    cv.addEventListener('pointerdown', (e) => { down.set(e.pointerId, { x: e.clientX, y: e.clientY }); if (down.size > 1) { drag = null; cv.setPointerCapture(e.pointerId); return; } drag = { x: e.clientX, y: e.clientY, moved: false }; cv.setPointerCapture(e.pointerId); }); cv.addEventListener('pointermove', (e) => { if (down.size === 2 && down.has(e.pointerId)) { const a = pinch(); down.set(e.pointerId, { x: e.clientX, y: e.clientY }); const b = pinch(); view.x -= (b.x - a.x) / view.k; view.z -= (b.y - a.y) / view.k; zoom(b.d / a.d, b.x, b.y); return; } if (!drag) return; const dx = e.clientX - drag.x, dy = e.clientY - drag.y; if (!drag.moved && Math.hypot(dx, dy) < 5) return; drag.moved = true; drag.x = e.clientX; drag.y = e.clientY; view.x -= dx / view.k; view.z -= dy / view.k; clamp(); requestAnimationFrame(paint); });
    cv.addEventListener('pointerup', (e) => { lift(e); if (drag && !drag.moved) { const r = cv.getBoundingClientRect(), x = view.x + (e.clientX - r.left - r.width / 2) / view.k, z = view.z + (e.clientY - r.top - r.height / 2) / view.k, n = map.nearest(x, z, 40, (q) => q.name >= 0), mark = view.k > MARKS.lots && host.places.find((p) => Math.hypot(p.x - x, p.z - z) < 13 / view.k); if (mark) pick(mark.x, mark.z, t(mark.kind), false); else pick(x, z, n ? map.raw.names[n.edge.name][li()] : t('point'), false); } drag = null; }); cv.addEventListener('wheel', (e) => { e.preventDefault(); const r = cv.getBoundingClientRect(); zoom(Math.exp(-e.deltaY * 0.0014), e.clientX - r.left - r.width / 2, e.clientY - r.top - r.height / 2); }, { passive: false });
    const norm = (s: string) => s.toLowerCase().replace(/[ʻʼ‘’'`]/g, ''), streets = new Map<number, [number, number]>(); for (const e of map.edges) if (e.name >= 0 && e.cls < 7) { const i = Math.floor(e.pts.length / 4) * 2; const p: [number, number] = [e.pts[i], e.pts[i + 1]], o = streets.get(e.name); if (!o || Math.hypot(...p) < Math.hypot(...o)) streets.set(e.name, p); }
    const fill = (q: string) => { list.replaceChildren(); const n = norm(q.trim()), add = (label: string, sub: string, x: number, z: number) => list.append(h('button', { type: 'button', click: (e) => { list.querySelectorAll('.sel').forEach((b) => b.classList.remove('sel')); (e.currentTarget as HTMLElement).classList.add('sel'); pick(x, z, label, true); } }, label, h('small', {}, sub))); let c = 0;
      for (const p of map.raw.places) if (!n || [p[0], p[1], p[2]].some((s) => norm(s).includes(n))) { add(p[li() as 0 | 1 | 2], meters(Math.hypot(p[3] / 10 - me.x, p[4] / 10 - me.z)), p[3] / 10, p[4] / 10); c++; } if (n.length > 1) for (const v of map.venues.filter((v) => norm(v.name).includes(n) || norm(v.sign).includes(n)).sort((a, b) => Math.hypot(a.x - me.x, a.z - me.z) - Math.hypot(b.x - me.x, b.z - me.z)).slice(0, 25)) { add(v.name, meters(Math.hypot(v.x - me.x, v.z - me.z)), v.x, v.z); c++; } const once = new Set<string>(); if (n) for (const [id, p] of streets) if (!once.has(map.raw.names[id][li()]) && map.raw.names[id].some((s) => norm(s).includes(n)) && c < 60) { once.add(map.raw.names[id][li()]); add(map.raw.names[id][li()], meters(Math.hypot(p[0] - me.x, p[1] - me.z)), ...p); c++; } if (!c) list.append(h('p', { style: 'padding:0 10px;color:var(--dim)' }, t('nothing'))); };
    const input = h('input', { type: 'search', placeholder: t('search'), 'aria-label': t('search'), input: (e) => fill((e.target as HTMLInputElement).value) }), tool = (icon: string, label: string, f: () => void) => h('button', { class: 'icon', type: 'button', html: icon, 'aria-label': label, click: f });
    this.dlg = h('div', { class: 'veil' }, h('div', { class: 'panel mapbox', role: 'dialog', 'aria-modal': 'true', 'aria-label': t('map') }, h('div', { class: 'mside' }, h('h2', {}, driving ? t('where') : t('from')), input, list, h('div', { class: 'foot' }, info, ...(driving ? [] : stakeNote(host.taxi)), go, ...(driving ? nearestButtons(host.places, (kind) => { if (host.routeTo(kind)) close(); else info.textContent = t('noRoute'); }) : []), off)), h('div', { class: 'mview' }, cv, checkpointLegend(...placeLegend(host.places)), h('div', { class: 'attr' }, osm()), h('div', { class: 'tools' }, tool(ICON.close, t('resume'), close), tool(ICON.plus, '+', () => zoom(1.5)), tool(ICON.minus, '−', () => zoom(1 / 1.5)), tool(ICON.me, t('car'), () => { view.x = me.x; view.z = me.z; paint(); }))))); this.root.append(this.dlg); fill(''); paint(); void document.fonts?.ready.then(paint);
  }
  /** The plan of the streets around the player, drawn anew after some way and when more of the city has come. */
  private under(x: number, z: number) {
    const p = this.plan, { map } = this.host, H = PLAN.half, now = performance.now(); if (Math.max(Math.abs(x - p.x), Math.abs(z - p.z)) < H - 300 && (p.squares === map.squares.size || now - p.drawn < 1500)) return;
    const c = p.image, g = c.getContext('2d')!; Object.assign(p, { x, z, squares: map.squares.size, drawn: now }); c.width = c.height = 2 * H * PLAN.k; g.fillStyle = MAPC.bg; g.fillRect(0, 0, c.width, c.height); g.scale(PLAN.k, PLAN.k); g.translate(H - x, H - z); drawMap(g, map, PLAN.k, { x0: x - H, x1: x + H, z0: z - H, z1: z + H });
    const here = (o: { x: number; z: number }) => Math.abs(o.x - x) < H && Math.abs(o.z - z) < H; p.checkpoints = this.host.career.checkpoints.filter(here); p.places = this.host.places.filter(here);
  }
  /** Where the taxi has to stop next. */
  private goal(g: CanvasRenderingContext2D, k: number) { const { goal, shift } = this.host.mission; if (!goal) return; const r = Math.max(8, Math.min(12, 7 + k * 3)) / k; g.fillStyle = shift!.phase === 'pickup' || shift!.phase === 'boarding' ? GOAL_COLORS.pickup : GOAL_COLORS.dropoff; g.strokeStyle = '#0c2226'; g.lineWidth = r * 0.3; g.beginPath(); g.arc(goal.x, goal.z, r, 0, 7); g.fill(); g.stroke(); g.fillStyle = '#0c2226'; g.beginPath(); g.arc(goal.x, goal.z, r * 0.36, 0, 7); g.fill(); }
  frame(o: { x: number; z: number; yaw: number; kmh: number; rpm: number; redline: number; gear: string; nitro: number; limit: number; street: string; route: Route | null; at: number; turn: { dist: number; angle: number } | null; tells: Record<string, boolean>; cruise: number | null; /** Rivals of a race; `at` runs round and round then. */ racing: boolean; /** The exam yard has a map of its own. */ yard: YardView | null; cars: { x: number; z: number; patrol?: boolean }[] }) {
    if (!this.hudEl) return; const g = this.mini, S = 432, k = o.yard ? 2.1 : 0.95 - Math.min(0.35, o.kmh / 300); g.setTransform(1, 0, 0, 1, 0, 0); g.save(); g.beginPath(); g.arc(S / 2, S / 2, S / 2, 0, 7); g.clip(); g.fillStyle = MAPC.bg; g.fillRect(0, 0, S, S); g.translate(S / 2, S * 0.62); g.scale(k * 2, k * 2); g.rotate(-o.yaw - Math.PI / 2); g.translate(-o.x, -o.z);
    if (o.yard) drawYard(g, o.yard, k * 1.5); else { this.under(o.x, o.z); g.drawImage(this.plan.image, this.plan.x - PLAN.half, this.plan.z - PLAN.half, 2 * PLAN.half, 2 * PLAN.half); } const at = this.plan;
    if (o.route) drawRoute(g, o.route, k * 1.5, o.racing ? 0 : o.at); if (!o.racing && !o.yard) { drawCheckpoints(g, at.checkpoints, k * 1.5); drawPlaces(g, at.places, k * 1.5, -o.yaw - Math.PI / 2); } this.goal(g, k * 1.5); for (const c of o.cars) { g.fillStyle = o.racing ? '#ff6b57' : c.patrol ? '#4f8dff' : '#e9f3ef'; g.beginPath(); g.arc(c.x, c.z, o.racing ? 5 : c.patrol ? 3.2 : 1.7, 0, 7); g.fill(); } arrow(g, o.x, o.z, o.yaw, 13 / k / 1.5); g.restore();
    const d = this.dash, W = 472, H = 380, cx = 292, cy = 200, R = 158, a0 = Math.PI * 0.8, a1 = Math.PI * 2.2; d.clearRect(0, 0, W, H); d.fillStyle = 'rgba(12,34,38,.86)'; d.beginPath(); d.arc(cx, cy, R + 16, 0, 7); d.fill(); d.lineCap = 'butt'; const arc = (r: number, w: number, f0: number, f1: number, c: string) => { d.strokeStyle = c; d.lineWidth = w; d.beginPath(); d.arc(cx, cy, r, a0 + (a1 - a0) * f0, a0 + (a1 - a0) * f1); d.stroke(); }, rf = Math.min(1, o.rpm / (o.redline * 1.08)); arc(R - 4, 15, 0, 1, 'rgba(243,234,215,.13)'); arc(R - 4, 15, 0.9, 1, 'rgba(255,90,70,.55)'); arc(R - 4, 15, 0, rf, rf > 0.9 ? '#ff5a46' : '#f3ead7'); arc(R - 24, 8, 0, 1, 'rgba(53,184,196,.18)'); arc(R - 24, 8, 0, Math.max(0.001, o.nitro), '#35b8c4');
    d.fillStyle = '#f3ead7'; d.textAlign = 'center'; d.textBaseline = 'middle'; d.font = '400 96px "Russo One", sans-serif'; d.fillText(String(Math.round(o.kmh)), cx, cy - 8); d.font = '500 25px "Onest Variable", sans-serif'; d.fillStyle = '#a9bdb9'; d.fillText(t('kmh'), cx, cy + 54); d.fillStyle = '#ffb627'; d.font = '400 40px "Russo One", sans-serif'; d.fillText(o.gear, cx, cy + 108); if (o.cruise) { d.font = '600 23px "Onest Variable", sans-serif'; d.fillStyle = '#35b8c4'; d.fillText(`${t('cruise')} ${o.cruise}`, cx, cy - 82); }
    if (o.limit) { d.fillStyle = '#fff'; d.beginPath(); d.arc(62, 306, 47, 0, 7); d.fill(); d.strokeStyle = '#d9232e'; d.lineWidth = 12; d.beginPath(); d.arc(62, 306, 41, 0, 7); d.stroke(); d.fillStyle = o.kmh > o.limit + SPEED_TOLERANCE ? '#d9232e' : '#15181a'; d.font = '700 42px "Onest Variable", sans-serif'; d.fillText(String(o.limit), 62, 309); }
    if (this.street.textContent !== o.street) this.street.textContent = o.street; const T = this.tells; T.left.className = o.tells.left ? 'green' : ''; T.right.className = o.tells.right ? 'green' : ''; T.hazard.className = o.tells.hazard ? 'red' : ''; T.lights.className = o.tells.lights ? 'green' : ''; T.high.className = o.tells.high ? 'blue' : '';
    if (o.route && !o.racing) { const a = o.turn?.angle ?? 0, left = o.route.len - o.at, kind = !o.turn ? (left < 250 ? 'flag' : 'up') : Math.abs(a) > 2.5 ? 'ut' : a < 0 ? 'tl' : 'tr', word = kind === 'flag' ? meters(left) : kind === 'up' ? t('straight') : kind === 'ut' ? t('uturn') : a < 0 ? t('left') : t('right'), key = [kind, o.turn ? meters(o.turn.dist) : '', meters(left)].join(); if (key !== this.navKey) { this.navKey = key; this.navEl.hidden = false; this.navEl.innerHTML = ICON[kind as 'up']; this.navEl.append(h('div', {}, h('b', {}, o.turn ? `${meters(o.turn.dist)} ${word}` : word), h('span', {}, `${t('toGo')} ${meters(left)}`))); } } else if (!this.navEl.hidden) { this.navEl.hidden = true; this.navKey = ''; }
  }
}
function arrow(g: CanvasRenderingContext2D, x: number, z: number, yaw: number, s: number) { g.save(); g.translate(x, z); g.rotate(yaw); g.fillStyle = MAPC.me; g.strokeStyle = '#0c2226'; g.lineWidth = s * 0.16; g.beginPath(); g.moveTo(s, 0); g.lineTo(-s * 0.75, s * 0.68); g.lineTo(-s * 0.4, 0); g.lineTo(-s * 0.75, -s * 0.68); g.closePath(); g.fill(); g.stroke(); g.restore(); }
