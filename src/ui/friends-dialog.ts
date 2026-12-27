import { CARS } from '../car/specs';
import type { CarId } from '../career/rules';
import type { Friends } from '../friends/friends';
import { NAME_LENGTH, readCode } from '../friends/rules';
import { claudePage } from '../friends/lines';
import { fill, t } from '../i18n';
import { LAPS } from '../race/rules';
import { trackById } from '../race/track';
import { h, veil } from './dom';
import { carSelect, choice, few, rivalSwitch, trackFaces, type RaceHost } from './race-dialog';
import { trackName } from './race-look';

export interface FriendsHost extends RaceHost {
  readonly friends: Friends;
  /** What the player is called in a room. */
  readonly name: string;
  /** Goes into the room with this code, or opens a new one. */
  openRoom(name: string, code: string | null): void;
  leaveRoom(): void;
  /** Brings another car to the next race. */
  bring(car: CarId): void;
}

/** Puts text on the clipboard; a page inside another one may only do it the old way. */
async function copy(text: string) {
  try { await navigator.clipboard.writeText(text); return true; } catch { /* try the old way */ }
  const box = h('textarea', { style: 'position:fixed;opacity:0' }) as HTMLTextAreaElement; box.value = text; document.body.append(box); box.select(); const done = document.execCommand('copy'); box.remove(); return done;
}

/** The way into a room, and the room itself: who is here, the track, and the start. */
export class FriendsDialog {
  readonly el: HTMLElement; private body = h('div', { class: 'friends-body' }); private shown = ''; private cars: HTMLElement;
  constructor(private host: FriendsHost, private close: () => void, computer: () => void) {
    this.cars = carSelect(host.friends.party?.members.find((m) => m.me)?.seat.car ?? host.raceCar, (car) => host.bring(car)); this.cars.dataset.key = 'car';
    this.el = veil(h('div', { class: 'panel race-dialog friends-dialog', role: 'dialog', 'aria-modal': 'true', 'aria-label': t('withFriends'), tabindex: '-1' }, h('header', {}, h('h2', {}, t('race')), rivalSwitch('friends', computer)), this.body), () => this.back()); this.update();
  }
  /** Out of the room, and then out of the dialog. */
  back() { this.host.leaveRoom(); this.close(); }
  update() {
    const { party, code } = this.host.friends, now = !party ? 'door' : JSON.stringify([code, party.open, party.settled, party.closed, party.full, party.strangers, party.hosting, party.canCall, party.choice, party.members]); if (now === this.shown) return; this.shown = now;
    // What was being used stays in use when the list changes under it.
    const at = document.activeElement as HTMLElement | null, was = at && this.body.contains(at) ? at.dataset.key ?? (at.dataset.value && `[data-value="${at.dataset.value}"]`) : null;
    this.body.replaceChildren(...(party ? this.room() : this.door())); if (was) this.body.querySelector<HTMLElement>(was.startsWith('[') ? was : `[data-key="${was}"]`)?.focus();
  }
  private door() {
    const { host } = this, can = host.friends.possible, warn = h('p', { class: 'warn', role: 'status', hidden: can }, t('friendsNotYet')), name = h('input', { type: 'text', maxlength: String(NAME_LENGTH), autocomplete: 'nickname', 'data-key': 'name', id: 'friends-name' }) as HTMLInputElement, code = h('input', { type: 'text', class: 'code', autocomplete: 'off', autocapitalize: 'characters', spellcheck: 'false', 'data-key': 'code', id: 'friends-code', placeholder: 'ABC234', keydown: (e) => { if ((e as KeyboardEvent).key === 'Enter') enter(); } }) as HTMLInputElement; name.value = host.name;
    const enter = () => { const c = readCode(code.value); if (c) { host.openRoom(name.value, c); return; } warn.textContent = t('badCode'); warn.hidden = false; code.focus(); };
    return [h('p', {}, t(claudePage() ? 'friendsHere' : 'friendsIntro')), h('div', { class: 'row' }, h('label', { for: 'friends-name' }, t('yourName')), name),
      h('div', { class: 'doors' }, h('button', { type: 'button', class: 'go room-open', disabled: !can, click: () => host.openRoom(name.value, null) }, t('openRoom')), h('div', { class: 'row' }, h('label', { for: 'friends-code' }, t('roomCode')), h('div', { class: 'enter' }, code, h('button', { type: 'button', class: 'plain room-enter', disabled: !can, click: enter }, t('enterRoom'))))),
      warn, h('footer', {}, h('button', { type: 'button', class: 'plain', click: () => this.back() }, t('close')))];
  }
  private room() {
    const { host } = this, { friends } = host, party = friends.party!, { members, hosting } = party, pick = party.choice, leave = h('button', { type: 'button', class: 'plain room-leave', 'data-key': 'leave', click: () => { host.leaveRoom(); this.update(); } }, t('leaveRoom'));
    const share = friends.link, put = h('button', { type: 'button', class: 'plain', 'data-key': 'copy', click: async () => { if (await copy(share ?? friends.code)) put.textContent = t('copied'); } }, t(share ? 'copyLink' : 'copyCode'));
    const head = h('div', { class: 'room-code' }, h('span', {}, t('roomCode')), h('b', {}, friends.code), put), stop = party.closed ? 'roomClosed' : party.full ? 'roomFull' : !party.settled ? 'connecting' : null;
    if (stop) return [head, h('p', { class: 'warn', role: 'status' }, t(stop)), h('footer', {}, leave)];
    const names = (all: typeof members) => all.map((m) => m.seat.name).join(', '), out = members.filter((m) => m.driving && !m.me), lead = members.find((m) => m.host), track = trackById(pick.track)!;
    const list = h('ul', { class: 'people' }, ...members.map((m) => h('li', { class: m.me ? 'me' : undefined }, h('i', { style: `background:#${m.seat.color.toString(16).padStart(6, '0')}` }), h('b', {}, m.seat.name), h('span', {}, CARS.find((c) => c.id === m.seat.car)!.name), h('em', {}, [m.me && t('meToo'), m.host && t('host'), m.driving && t('drivingNow')].filter(Boolean).join(', ')))));
    const word = !party.open ? t('reconnecting') : party.strangers ? t('otherGame') : members.length < 2 ? t('waitFriends') : hosting && out.length ? fill('stillOut', { names: names(out) }) : '';
    const what = hosting ? [choice(t('track'), 'tracks', trackFaces(host.career), pick.track, (v) => party.choose({ track: v })), h('div', { class: 'row' }, h('span', {}, t('laps')), choice(t('laps'), 'seg', few(LAPS), pick.laps, (v) => party.choose({ laps: v })))]
      : [h('p', { class: 'chosen' }, h('b', {}, trackName(track)), `, ${t('laps').toLowerCase()}: ${pick.laps}. `, fill('hostStarts', { name: lead?.seat.name ?? '' }))];
    return [head, h('div', { class: 'scroll' }, h('div', { class: 'who-is-here' }, h('span', {}, fill('whoIsHere', { n: members.length })), list), ...what, h('div', { class: 'row' }, h('span', {}, t('raceCar')), this.cars)),
      h('p', { class: 'warn', role: 'status', hidden: !word }, word), h('footer', {}, leave, ...(hosting ? [h('button', { type: 'button', class: 'go room-start', 'data-key': 'start', disabled: !party.canCall, click: () => party.call() }, t('toGrid'))] : []))];
  }
}
