import type { CareerCommand, CareerView, Refusal } from '../career/commands';
import type { Place, PlaceKind } from '../places';
import { h } from './dom';

export interface Business {
  career: CareerView; place: Place;
  /** Asks the core. Returns why it refused, or null when it was done; the panel is then drawn again. */
  ask(c: CareerCommand): Refusal['reason'] | null;
}
/** What opens beside the road when the car stops at a place of this kind. */
export const PANELS: Partial<Record<PlaceKind, (b: Business) => HTMLElement>> = {};

/** Shows the panel of the place the car has stopped at. The game goes on meanwhile: driving off closes it. */
export class PanelHost {
  readonly el = h('div', { class: 'panel business', hidden: true });
  constructor(private career: CareerView, private command: (c: CareerCommand) => Refusal['reason'] | null) {}
  show(place: Place | null) {
    const make = place && PANELS[place.kind]; this.el.hidden = !make; this.el.replaceChildren(); if (!make) return;
    this.el.append(make({ career: this.career, place, ask: (c) => { const no = this.command(c); if (!no) this.show(place); return no; } }));
  }
}
