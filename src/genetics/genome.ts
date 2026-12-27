import { clamp, rand, gauss, chance } from '@/lib/random';

/**
 * The genome: a small, inspectable, structured blueprint.
 * Morphology genes describe the body, muscle genes describe movement
 * capability, behavioural genes describe simple sensor responses.
 * Nothing here knows how to walk — walking (if any) must emerge from
 * these numbers interacting with Verlet physics.
 */
export interface Genome {
  // Morphology
  limbCount: number; // 2..6
  bodySegments: number; // 2..4 spine nodes
  bodyLength: number; // px along the spine
  upperLegLen: number;
  lowerLegLen: number;
  stanceWidth: number; // how far feet spread front/back (0..1)
  symmetry: number; // 0 = left/right pairs independent, 1 = mirrored pairs identical
  legVars: number[]; // per-limb length multipliers, length 6
  // Muscles
  muscleFreq: number; // Hz of contraction oscillation
  muscleAmp: number; // fractional rest-length swing
  muscleStrength: number; // constraint strength multiplier
  phaseSpread: number; // 0 = all limbs in phase, 1 = evenly staggered phases
  spineMuscleAmp: number; // spine undulation amount
  stiffness: number; // bone constraint stiffness 0..1
  // Behavioural / regulatory
  sensorResponse: number; // -1..1 steering toward/away from food bearing
  groundResponse: number; // 0..1 extra contraction when a foot touches ground
  energyEfficiency: number; // >1 drains less energy
}

export const MAX_LIMBS = 6;

export interface GeneBounds {
  bodyLength: [number, number];
  upperLegLen: [number, number];
  lowerLegLen: [number, number];
  muscleFreq: [number, number];
  muscleAmp: [number, number];
  muscleStrength: [number, number];
  energyEfficiency: [number, number];
}

export function randomGenome(): Genome {
  return {
    limbCount: Math.floor(rand(2, 6.99)),
    bodySegments: Math.floor(rand(2, 4.99)),
    bodyLength: rand(64, 128),
    upperLegLen: rand(30, 58),
    lowerLegLen: rand(26, 54),
    stanceWidth: rand(0.1, 1),
    symmetry: rand(0, 1),
    legVars: Array.from({ length: MAX_LIMBS }, () => rand(0.75, 1.3)),
    muscleFreq: rand(0.6, 3.0),
    muscleAmp: rand(0.12, 0.42),
    muscleStrength: rand(0.5, 1.5),
    phaseSpread: rand(0, 1),
    spineMuscleAmp: rand(0, 0.25),
    stiffness: rand(0.65, 1),
    sensorResponse: rand(-1, 1),
    groundResponse: rand(0, 1),
    energyEfficiency: rand(0.7, 1.5),
  };
}

export function cloneGenome(g: Genome): Genome {
  return { ...g, legVars: [...g.legVars] };
}

/**
 * Crossover: each gene is taken from one parent or blended.
 * Offspring are not a plain average — discrete genes (limb count,
 * segments) come whole from one parent, continuous genes usually
 * pick a parent and sometimes blend toward the midpoint.
 */
export function crossover(a: Genome, b: Genome): Genome {
  const cont = (x: number, y: number) => {
    const r = Math.random();
    if (r < 0.4) return x;
    if (r < 0.8) return y;
    return (x + y) / 2 + (x - y) * rand(-0.15, 0.15);
  };
  const pickParent = () => (chance(0.5) ? a : b);
  const src = pickParent();
  return {
    limbCount: src.limbCount,
    bodySegments: src.bodySegments,
    bodyLength: cont(a.bodyLength, b.bodyLength),
    upperLegLen: cont(a.upperLegLen, b.upperLegLen),
    lowerLegLen: cont(a.lowerLegLen, b.lowerLegLen),
    stanceWidth: cont(a.stanceWidth, b.stanceWidth),
    symmetry: cont(a.symmetry, b.symmetry),
    legVars: Array.from({ length: MAX_LIMBS }, (_, i) =>
      chance(0.5) ? a.legVars[i] : b.legVars[i],
    ),
    muscleFreq: cont(a.muscleFreq, b.muscleFreq),
    muscleAmp: cont(a.muscleAmp, b.muscleAmp),
    muscleStrength: cont(a.muscleStrength, b.muscleStrength),
    phaseSpread: cont(a.phaseSpread, b.phaseSpread),
    spineMuscleAmp: cont(a.spineMuscleAmp, b.spineMuscleAmp),
    stiffness: cont(a.stiffness, b.stiffness),
    sensorResponse: cont(a.sensorResponse, b.sensorResponse),
    groundResponse: cont(a.groundResponse, b.groundResponse),
    energyEfficiency: cont(a.energyEfficiency, b.energyEfficiency),
  };
}

export interface MutationResult {
  genome: Genome;
  /** Human-readable descriptions of what actually changed. */
  history: string[];
}

const NUM_GENES: Array<{
  key:
    | 'bodyLength'
    | 'upperLegLen'
    | 'lowerLegLen'
    | 'stanceWidth'
    | 'symmetry'
    | 'muscleFreq'
    | 'muscleAmp'
    | 'muscleStrength'
    | 'phaseSpread'
    | 'spineMuscleAmp'
    | 'stiffness'
    | 'sensorResponse'
    | 'groundResponse'
    | 'energyEfficiency';
  lo: number;
  hi: number;
  label: string;
  fmt?: (v: number) => string;
}> = [
  { key: 'bodyLength', lo: 48, hi: 160, label: 'body length' },
  { key: 'upperLegLen', lo: 22, hi: 72, label: 'upper-limb length' },
  { key: 'lowerLegLen', lo: 20, hi: 68, label: 'lower-limb length' },
  { key: 'stanceWidth', lo: 0, hi: 1, label: 'stance width', fmt: (v) => v.toFixed(2) },
  { key: 'symmetry', lo: 0, hi: 1, label: 'limb symmetry', fmt: (v) => v.toFixed(2) },
  { key: 'muscleFreq', lo: 0.3, hi: 4, label: 'muscle frequency', fmt: (v) => `${v.toFixed(2)} Hz` },
  { key: 'muscleAmp', lo: 0.04, hi: 0.55, label: 'contraction amplitude', fmt: (v) => v.toFixed(2) },
  { key: 'muscleStrength', lo: 0.3, hi: 2, label: 'muscle strength', fmt: (v) => v.toFixed(2) },
  { key: 'phaseSpread', lo: 0, hi: 1, label: 'phase spread', fmt: (v) => v.toFixed(2) },
  { key: 'spineMuscleAmp', lo: 0, hi: 0.4, label: 'spine undulation', fmt: (v) => v.toFixed(2) },
  { key: 'stiffness', lo: 0.4, hi: 1, label: 'bone stiffness', fmt: (v) => v.toFixed(2) },
  { key: 'sensorResponse', lo: -1, hi: 1, label: 'food-sensor response', fmt: (v) => v.toFixed(2) },
  { key: 'groundResponse', lo: 0, hi: 1, label: 'ground-contact response', fmt: (v) => v.toFixed(2) },
  { key: 'energyEfficiency', lo: 0.5, hi: 2, label: 'energy efficiency', fmt: (v) => v.toFixed(2) },
];

/**
 * Mutate a genome in place on a clone.
 * `rate` = probability each gene mutates (user-controlled).
 * `magnitude` scales Gaussian steps relative to each gene's range.
 * Structural mutations (limb/segment count) are rarer.
 */
export function mutate(input: Genome, rate: number, magnitude: number): MutationResult {
  const g = cloneGenome(input);
  const history: string[] = [];

  for (const spec of NUM_GENES) {
    if (!chance(rate)) continue;
    const range = spec.hi - spec.lo;
    const before = g[spec.key];
    const after = clamp(before + gauss() * magnitude * range * 0.18, spec.lo, spec.hi);
    if (Math.abs(after - before) < 1e-4) continue;
    g[spec.key] = after;
    history.push(
      `${spec.label} ${spec.fmt ? spec.fmt(before) : before.toFixed(0)} → ${spec.fmt ? spec.fmt(after) : after.toFixed(0)}`,
    );
  }

  // Per-limb length variation (symmetry mutation source)
  for (let i = 0; i < MAX_LIMBS; i++) {
    if (chance(rate * 0.8)) {
      const before = g.legVars[i];
      const after = clamp(before + gauss() * magnitude * 0.22, 0.55, 1.6);
      g.legVars[i] = after;
      if (Math.abs(after - before) > 0.01) history.push(`limb ${i + 1} length ×${before.toFixed(2)} → ×${after.toFixed(2)}`);
    }
  }

  // Structural mutations: rarer, always within safe anatomical limits.
  if (chance(rate * 0.35)) {
    const delta = chance(0.5) ? 1 : -1;
    const next = clamp(g.limbCount + delta, 2, MAX_LIMBS);
    if (next !== g.limbCount) {
      history.push(`limb count ${g.limbCount} → ${next}`);
      g.limbCount = next;
    }
  }
  if (chance(rate * 0.2)) {
    const delta = chance(0.5) ? 1 : -1;
    const next = clamp(g.bodySegments + delta, 2, 4);
    if (next !== g.bodySegments) {
      history.push(`body segments ${g.bodySegments} → ${next}`);
      g.bodySegments = next;
    }
  }

  // Enforce symmetry gene: mirror pair multipliers toward each other.
  // (Applied at build time too; here we just keep values sane.)
  for (let i = 0; i < MAX_LIMBS; i++) g.legVars[i] = clamp(g.legVars[i], 0.55, 1.6);

  return { genome: g, history };
}

/** Normalised distance between two genomes (0 = identical, ~1+ = very different). */
export function geneticDistance(a: Genome, b: Genome): number {
  const num = (x: number, y: number, lo: number, hi: number) => ((x - y) / (hi - lo)) ** 2;
  let sum = 0;
  let n = 0;
  for (const spec of NUM_GENES) {
    sum += num(a[spec.key], b[spec.key], spec.lo, spec.hi);
    n++;
  }
  sum += ((a.limbCount - b.limbCount) / 4) ** 2 * 2;
  sum += ((a.bodySegments - b.bodySegments) / 2) ** 2;
  n += 2;
  for (let i = 0; i < MAX_LIMBS; i++) sum += ((a.legVars[i] - b.legVars[i]) / 1.05) ** 2 * 0.5;
  return Math.sqrt(sum / n);
}

export function averageDiversity(genomes: Genome[]): number {
  if (genomes.length < 2) return 0;
  let sum = 0;
  let count = 0;
  for (let i = 0; i < genomes.length; i++) {
    for (let j = i + 1; j < genomes.length; j++) {
      sum += geneticDistance(genomes[i], genomes[j]);
      count++;
    }
  }
  return count ? sum / count : 0;
}

/** A short morphology descriptor, e.g. "4 limbs · 3 segments · long upper limbs". */
export function describeMorphology(g: Genome): string {
  const limbDesc =
    g.upperLegLen + g.lowerLegLen > 95 ? 'long limbs' : g.upperLegLen + g.lowerLegLen < 62 ? 'short limbs' : 'mid-length limbs';
  const sym = g.symmetry > 0.7 ? 'symmetrical' : g.symmetry < 0.35 ? 'asymmetrical' : 'near-symmetrical';
  return `${g.limbCount} limbs · ${g.bodySegments} segments · ${limbDesc} · ${sym}`;
}
