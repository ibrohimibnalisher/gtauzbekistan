import type { CareerCommand, CareerView, Refusal } from '../career/commands';
import type { Place, PlaceKind } from '../places';
import { h } from './dom';
import { fuelPanel } from './fuel-panel';
import { repairPanel } from './repair-panel';
import { showroomPanel } from './showroom';

export interface Business {
  career: CareerView; place: Place;
  /** Asks the core. Returns why it refused, or null when it was done; the panel is then drawn again. */
  ask(c: CareerCommand): Refusal['reason'] | null;
  /** Opens the showroom over the standing game. */
  browse(): void;
}
/** What opens beside the road when the car stops at a place of this kind. */
export const PANELS: Partial<Record<PlaceKind, (b: Business) => HTMLElement>> = { station: fuelPanel, workshop: repairPanel, showroom: showroomPanel };

/** Shows the panel of the place the car has stopped at. The game goes on meanwhile: driving off closes it. */
export class PanelHost {
  private place: Place | null = null; private drawn = '';
  readonly el = h('div', { class: 'panel business', hidden: true });
  constructor(private career: CareerView, private command: (c: CareerCommand) => Refusal['reason'] | null, private browse: () => void) {}
  /** Prices follow the money and the car: a salary may come in while the player stands here. */
  update() { if (this.place && this.key() !== this.drawn) this.show(this.place); }
  private key() { const { state, car } = this.career; return JSON.stringify([state.current, state.money, car]); }
  show(place: Place | null) {
    this.place = place; this.drawn = this.key();
    const make = place && PANELS[place.kind]; this.el.hidden = !make; this.el.replaceChildren(); if (!make) return;
    this.el.append(make({ career: this.career, place, ask: (c) => { const no = this.command(c); if (!no) this.show(place); return no; }, browse: this.browse }));
  }
}
