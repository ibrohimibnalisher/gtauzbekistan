/** Traffic lights share one clock per junction: two phases, each green, amber, then all red. */
export const CYCLE = 34;
export function signalColor(group: number, phase: number, time: number): 'red' | 'amber' | 'green' { const t = (time + group * 7.3) % CYCLE, q = phase ? (t + CYCLE / 2) % CYCLE : t; return q < 12.5 ? 'green' : q < 15 ? 'amber' : 'red'; }
