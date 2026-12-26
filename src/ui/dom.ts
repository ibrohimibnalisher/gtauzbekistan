export type Attrs = Record<string, string | boolean | ((e: Event) => void) | undefined>;
/** Makes an element. Text children are never read as HTML; only the `html` attribute is. */
export function h(tag: string, a: Attrs = {}, ...kids: (Node | string)[]) { const e = document.createElement(tag); for (const [k, v] of Object.entries(a)) { if (typeof v === 'function') e.addEventListener(k, v); else if (k === 'html') e.innerHTML = v as string; else if (typeof v === 'boolean') e.toggleAttribute(k, v); else if (v !== undefined) e.setAttribute(k, v); } e.append(...kids); return e; }
/** Covers the game behind a dialog. Esc goes one step back, not straight to the road. */
export const veil = (dialog: HTMLElement, back: () => void) => h('div', { class: 'veil', keydown: (e) => { if ((e as KeyboardEvent).code === 'Escape') { e.stopPropagation(); back(); } } }, dialog);
/** One line of a `dl`: what it is and how much. */
export const fact = (label: string, value: string, tone = '') => h('div', { class: tone || undefined }, h('dt', {}, label), h('dd', {}, value));
