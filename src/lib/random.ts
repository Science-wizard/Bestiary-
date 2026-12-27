export const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

/** Seeded-ish uniform in [lo, hi). */
export function rand(lo: number, hi: number): number {
  return lo + Math.random() * (hi - lo);
}
export function randInt(lo: number, hi: number): number {
  return Math.floor(rand(lo, hi + 1));
}
export function pick<T>(arr: readonly T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}
/** Approximately N(0,1) via Box–Muller (spare-value free, simple is fine here). */
export function gauss(): number {
  let u = 0;
  let v = 0;
  while (u === 0) u = Math.random();
  while (v === 0) v = Math.random();
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
}
export function chance(p: number): boolean {
  return Math.random() < p;
}
export function hashString(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

const NAME_A = ['Pip', 'Moss', 'Fern', 'Bram', 'Od', 'Wex', 'Tilda', 'Gorn', 'Luma', 'Pell', 'Sorn', 'Vett', 'Ila', 'Nor', 'Ket', 'Uma', 'Rill', 'Thom', 'Aza', 'Borin'];
const NAME_B = ['wick', 'fern', 'le', 'mar', 'set', 'lin', 'tor', 'wick', 'bel', 'rin', 'shaw', 'mole', 'fin', 'gar', 'sley', 'din'];
export function creatureName(): string {
  return pick(NAME_A) + pick(NAME_B);
}
