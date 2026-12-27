import { clamp, rand, creatureName } from '@/lib/random';
import type { Genome } from '@/genetics/genome';

/**
 * Bestiary simulation engine — deliberately independent of React.
 *
 * Physics: custom Verlet integration over particles joined by distance
 * constraints. Bones hold lengths rigidly-ish; muscles are constraints
 * whose rest length oscillates over time. There are no walking
 * animations and no per-creature movement scripts: locomotion, if it
 * happens, emerges from genome → anatomy → oscillating muscles → ground.
 */

export const WORLD_W = 1650;
export const WORLD_H = 620;
export const GRAVITY = 980; // px/s^2
export const GENERATION_TIME = 25; // seconds of simulation per generation

export type EnvironmentId = 'flat' | 'stairs' | 'water';

export interface EnvironmentDef {
  id: EnvironmentId;
  label: string;
  blurb: string;
  /** y of the water surface, or null when there is no water. */
  waterLevel: number | null;
  /** x where the water region starts (Infinity for dry worlds). */
  waterFromX: number;
}

export const ENVIRONMENTS: EnvironmentDef[] = [
  {
    id: 'flat',
    label: 'Flat World',
    blurb: 'The baseline. Level ground, gravity, and food ahead. Where basic locomotion can first emerge.',
    waterLevel: null,
    waterFromX: Infinity,
  },
  {
    id: 'stairs',
    label: 'Stairs',
    blurb: 'Repeated elevation changes. Long limbs that excel on flat ground may stumble here; short, flexible limbs may thrive.',
    waterLevel: null,
    waterFromX: Infinity,
  },
  {
    id: 'water',
    label: 'Water World',
    blurb: 'A pool with buoyancy and drag (an approximation, not a fluid solver). Reduced effective gravity rewrites which bodies work.',
    waterLevel: 408,
    waterFromX: 840,
  },
];

const BASE_GROUND = 545;

/** Ground surface height (y) at world x for a given environment. */
export function groundHeightAt(env: EnvironmentId, x: number): number {
  if (env === 'stairs') {
    if (x < 800) return BASE_GROUND;
    const stepIdx = Math.min(5, Math.floor((x - 800) / 108));
    return BASE_GROUND - (stepIdx + 1) * 27;
  }
  return BASE_GROUND;
}

export function foodPositionFor(env: EnvironmentId): { x: number; y: number } {
  if (env === 'stairs') return { x: 1520, y: groundHeightAt('stairs', 1520) - 22 };
  if (env === 'water') return { x: rand(1420, 1570), y: 398 }; // floats at the surface
  return { x: rand(1380, 1560), y: BASE_GROUND - 22 };
}

// ---------------------------------------------------------------- particles

export interface Particle {
  x: number;
  y: number;
  px: number; // previous position (Verlet velocity lives here)
  py: number;
  fx: number; // applied acceleration this step (steering etc.)
  contact: boolean; // touching ground this step
}

export interface BoneConstraint {
  a: number;
  b: number;
  rest: number;
  stiffness: number;
  kind: 'bone' | 'brace'; // brace = angular/stability diagonal
}

export interface Muscle {
  a: number;
  b: number;
  baseRest: number;
  /** current target length, updated every step */
  target: number;
  /** current contraction value -1..1 (for rendering/renderer highlight) */
  contraction: number;
  phase: number; // radians
  freqScale: number; // multiplier on genome muscleFreq
  amp: number; // fractional amplitude already including genome amp
  strength: number; // 0..~1.5 constraint pull
  limb: number; // -1 for spine muscle
}

export interface LayoutPoint {
  x: number;
  y: number;
}

export interface CreatureLayout {
  spine: LayoutPoint[];
  legs: Array<{ hip: LayoutPoint; knee: LayoutPoint; foot: LayoutPoint }>;
}

/** Effective per-limb length multipliers after applying the symmetry gene. */
export function effectiveLegVars(g: Genome): number[] {
  const out = [...g.legVars];
  for (let i = 0; i < g.limbCount; i++) {
    const mirror = g.limbCount - 1 - i;
    if (mirror === i || mirror < 0) continue;
    const pairAvg = (g.legVars[i] + g.legVars[mirror]) / 2;
    out[i] = g.legVars[i] + (pairAvg - g.legVars[i]) * g.symmetry;
  }
  return out;
}

/**
 * Pure layout of a body from a genome — the "phenotype" before physics.
 * Spine runs horizontally; each limb hangs from a spine attachment,
 * alternating its forward/backward reach so gaits can emerge.
 * Creature faces +x (toward food).
 */
export function buildLayout(g: Genome, originX: number, groundYAtOrigin: number): CreatureLayout {
  const legVars = effectiveLegVars(g);
  const n = g.bodySegments;
  const spine: LayoutPoint[] = [];
  const stance = (g.upperLegLen + g.lowerLegLen) * 0.82;
  const spineY = groundYAtOrigin - stance;
  for (let i = 0; i < n; i++) {
    const t = n === 1 ? 0.5 : i / (n - 1);
    spine.push({ x: originX + (t - 0.5) * g.bodyLength, y: spineY });
  }
  const legs: CreatureLayout['legs'] = [];
  for (let i = 0; i < g.limbCount; i++) {
    const t = g.limbCount === 1 ? 0.5 : i / (g.limbCount - 1);
    // attach along the spine, interpolating between spine nodes
    const attachT = t * (n - 1);
    const idx = Math.min(n - 2, Math.floor(attachT));
    const frac = attachT - idx;
    const hip = {
      x: spine[idx].x + (spine[idx + 1].x - spine[idx].x) * frac,
      y: spine[idx].y + (spine[idx + 1].y - spine[idx].y) * frac,
    };
    const v = legVars[i] ?? 1;
    const upper = g.upperLegLen * v;
    const lower = g.lowerLegLen * v;
    // Alternate limbs reaching forward / backward; stanceWidth sets spread.
    const dirSign = i % 2 === 0 ? 1 : -1;
    const spread = g.stanceWidth;
    const knee = {
      x: hip.x + dirSign * upper * (0.25 + 0.45 * spread),
      y: hip.y + upper * 0.88,
    };
    const foot = {
      x: knee.x - dirSign * lower * (0.1 + 0.35 * spread) + dirSign * 4 * spread,
      y: knee.y + lower * 0.85,
    };
    // keep the foot near the ground plane initially
    foot.y = Math.min(foot.y, groundYAtOrigin - 2);
    legs.push({ hip, knee, foot });
  }
  return { spine, legs };
}

export const CREATURE_COLORS = [
  '#c05a3a', '#2f6f6a', '#c99a2e', '#7466a8', '#4778a8', '#b04e78',
  '#5f8f4e', '#96702f', '#3e8a91', '#a85f3f', '#5b7a99', '#8f6f8f',
  '#7a8b3d', '#9c4a32', '#4e7a6a', '#83665a', '#5f6fb0', '#a8732a',
];

// ---------------------------------------------------------------- creature

export interface Creature {
  id: string;
  name: string;
  color: string;
  genome: Genome;
  generation: number;
  parents: [string, string] | null;
  mutationHistory: string[];
  particles: Particle[];
  bones: BoneConstraint[];
  muscles: Muscle[];
  spineIdx: number[];
  coreIdx: number;
  footIdx: number[];
  startX: number;
  bestX: number;
  energy: number;
  energyUsed: number;
  alive: boolean;
  deathTime: number | null;
  foodEaten: number;
  firstFoodTime: number | null;
  stableSamples: number;
  samples: number;
  trail: Array<{ x: number; y: number }>;
  trailTimer: number;
  /** accumulated path length of the core (for efficiency display only) */
  pathLength: number;
  lastCoreX: number;
}

let idCounter = 0;
function nextId(): string {
  idCounter += 1;
  return `c${idCounter}-${Math.floor(Math.random() * 1e6).toString(36)}`;
}

const dist = (ax: number, ay: number, bx: number, by: number) => Math.hypot(bx - ax, by - ay);

export function buildCreature(
  genome: Genome,
  opts: { x: number; generation: number; parents: [string, string] | null; mutationHistory: string[]; index: number; env: EnvironmentId },
): Creature {
  const groundY = groundHeightAt(opts.env, opts.x);
  const layout = buildLayout(genome, opts.x, groundY);

  const points: LayoutPoint[] = [...layout.spine];
  const spineIdx = layout.spine.map((_, i) => i);
  const legStart = points.length;
  layout.legs.forEach((leg, li) => {
    points.push(leg.knee, leg.foot);
    void li;
    void legStart;
  });
  // hip is interpolated on the spine line; legs attach via a dedicated
  // hip particle so constraints stay simple and stable.
  const hipIdx: number[] = [];
  layout.legs.forEach((leg) => {
    hipIdx.push(points.length);
    points.push(leg.hip);
  });

  const particles: Particle[] = points.map((p) => ({ x: p.x, y: p.y, px: p.x, py: p.y, fx: 0, contact: false }));
  const bones: BoneConstraint[] = [];
  const muscles: Muscle[] = [];

  const addBone = (a: number, b: number, stiffness = genome.stiffness, kind: BoneConstraint['kind'] = 'bone') => {
    const pa = points[a];
    const pb = points[b];
    bones.push({ a, b, rest: dist(pa.x, pa.y, pb.x, pb.y), stiffness, kind });
  };

  // spine chain + end-to-end brace (keeps the body from folding flat)
  for (let i = 0; i < spineIdx.length - 1; i++) addBone(spineIdx[i], spineIdx[i + 1], Math.min(1, genome.stiffness + 0.05));
  if (spineIdx.length > 2) {
    bones.push({
      a: spineIdx[0],
      b: spineIdx[spineIdx.length - 1],
      rest: genome.bodyLength * 0.98,
      stiffness: 0.45,
      kind: 'brace',
    });
  }

  const legVars = effectiveLegVars(genome);
  void legVars;

  layout.legs.forEach((leg, li) => {
    const kneeIdx = points.indexOf(leg.knee);
    const footIdxP = points.indexOf(leg.foot);
    const hip = hipIdx[li];
    // rigid link from hip particle into the spine (nearest spine node)
    let nearest = spineIdx[0];
    let bestD = Infinity;
    for (const si of spineIdx) {
      const d = dist(points[si].x, points[si].y, leg.hip.x, leg.hip.y);
      if (d < bestD) {
        bestD = d;
        nearest = si;
      }
    }
    addBone(hip, nearest, 0.95);
    addBone(hip, kneeIdx, Math.min(1, genome.stiffness), 'bone');

    const phase = (li / Math.max(1, genome.limbCount)) * Math.PI * 2 * genome.phaseSpread + (li % 2) * Math.PI * (1 - genome.phaseSpread) * 0.5;
    // Primary muscle: hip -> foot, the actuated "kick" that does the work.
    muscles.push({
      a: hip,
      b: footIdxP,
      baseRest: dist(leg.hip.x, leg.hip.y, leg.foot.x, leg.foot.y),
      target: dist(leg.hip.x, leg.hip.y, leg.foot.x, leg.foot.y),
      contraction: 0,
      phase,
      freqScale: 1,
      amp: genome.muscleAmp * 0.8,
      strength: clamp(genome.muscleStrength * 0.55, 0.15, 1.2),
      limb: li,
    });
    // Secondary muscle: hip -> knee, folds/unfolds the limb.
    muscles.push({
      a: hip,
      b: kneeIdx,
      baseRest: dist(leg.hip.x, leg.hip.y, leg.knee.x, leg.knee.y),
      target: dist(leg.hip.x, leg.hip.y, leg.knee.x, leg.knee.y),
      contraction: 0,
      phase: phase + 1.1,
      freqScale: 1,
      amp: genome.muscleAmp * 0.5,
      strength: clamp(genome.muscleStrength * 0.4, 0.1, 1),
      limb: li,
    });
    // knee -> foot stays a bone so the limb has a backbone.
    addBone(kneeIdx, footIdxP, Math.min(1, genome.stiffness + 0.05));
  });

  // spine muscle: gentle undulation between head and tail
  if (spineIdx.length >= 2 && genome.spineMuscleAmp > 0.02) {
    const a = spineIdx[0];
    const b = spineIdx[spineIdx.length - 1];
    muscles.push({
      a,
      b,
      baseRest: dist(points[a].x, points[a].y, points[b].x, points[b].y),
      target: dist(points[a].x, points[a].y, points[b].x, points[b].y),
      contraction: 0,
      phase: 0.6,
      freqScale: 0.8,
      amp: genome.spineMuscleAmp,
      strength: clamp(genome.muscleStrength * 0.35, 0.08, 0.9),
      limb: -1,
    });
  }

  const coreIdx = spineIdx[Math.floor(spineIdx.length / 2)];
  const footIdx = layout.legs.map((leg) => points.indexOf(leg.foot));

  return {
    id: nextId(),
    name: creatureName(),
    color: CREATURE_COLORS[opts.index % CREATURE_COLORS.length],
    genome,
    generation: opts.generation,
    parents: opts.parents,
    mutationHistory: opts.mutationHistory,
    particles,
    bones,
    muscles,
    spineIdx,
    coreIdx,
    footIdx,
    startX: points[coreIdx].x,
    bestX: points[coreIdx].x,
    energy: 100,
    energyUsed: 0,
    alive: true,
    deathTime: null,
    foodEaten: 0,
    firstFoodTime: null,
    stableSamples: 0,
    samples: 0,
    trail: [],
    trailTimer: 0,
    pathLength: 0,
    lastCoreX: points[coreIdx].x,
  };
}

// ---------------------------------------------------------------- engine state

export interface Food {
  x: number;
  y: number;
  respawns: number;
  pulse: number; // animation timer
  /** >0 while the next food is still "growing" — prevents instant re-eating exploits. */
  cooldown: number;
}

export interface EngineState {
  env: EnvironmentId;
  creatures: Creature[];
  generation: number;
  time: number; // simulation seconds elapsed this generation
  food: Food;
  initialFoodX: number;
  finished: boolean;
}

export function createEngine(env: EnvironmentId, generation: number): EngineState {
  const food = foodPositionFor(env);
  return {
    env,
    creatures: [],
    generation,
    time: 0,
    food: { ...food, respawns: 0, pulse: 0, cooldown: 0 },
    initialFoodX: food.x,
    finished: false,
  };
}

export function spawnIntoEngine(
  engine: EngineState,
  specs: Array<{ genome: Genome; parents: [string, string] | null; mutationHistory: string[] }>,
): Creature[] {
  const made: Creature[] = specs.map((spec, i) => {
    const x = 110 + i * 62 + rand(-8, 8);
    return buildCreature(spec.genome, {
      x,
      generation: engine.generation,
      parents: spec.parents,
      mutationHistory: spec.mutationHistory,
      index: i,
      env: engine.env,
    });
  });
  engine.creatures = made;
  engine.time = 0;
  engine.finished = false;
  const food = foodPositionFor(engine.env);
  engine.food = { ...food, respawns: 0, pulse: 0, cooldown: 0 };
  engine.initialFoodX = food.x;
  return made;
}

export function setEnvironment(engine: EngineState, env: EnvironmentId): void {
  engine.env = env;
  const food = foodPositionFor(env);
  engine.food = { ...food, respawns: engine.food.respawns, pulse: 0, cooldown: 0 };
  engine.initialFoodX = food.x;
}

// ---------------------------------------------------------------- stepping

function solveDistance(particles: Particle[], a: number, b: number, rest: number, stiffness: number): void {
  const pa = particles[a];
  const pb = particles[b];
  let dx = pb.x - pa.x;
  let dy = pb.y - pa.y;
  let d = Math.hypot(dx, dy);
  if (d < 1e-6) {
    dx = 1;
    dy = 0;
    d = 1;
  }
  const diff = ((d - rest) / d) * 0.5 * stiffness;
  const ox = dx * diff;
  const oy = dy * diff;
  pa.x += ox;
  pa.y += oy;
  pb.x -= ox;
  pb.y -= oy;
}

function collideGround(engine: EngineState, p: Particle): void {
  const gy = groundHeightAt(engine.env, p.x);
  p.contact = false;
  if (p.y > gy) {
    p.y = gy;
    p.contact = true;
    // friction: bleed most horizontal velocity, kill downward velocity
    p.px = p.x - (p.x - p.px) * 0.22;
    p.py = p.y;
  }
  if (p.x < 16) {
    p.x = 16;
    p.px = p.x;
  }
  if (p.x > WORLD_W - 16) {
    p.x = WORLD_W - 16;
    p.px = p.x;
  }
  if (p.y < 12) {
    p.y = 12;
    p.py = p.y;
  }
}

const SUBSTEPS = 2;
const ITERATIONS = 4;

export function stepEngine(engine: EngineState, dtRaw: number): void {
  if (engine.finished) return;
  const envDef = ENVIRONMENTS.find((e) => e.id === engine.env)!;
  const dt = dtRaw / SUBSTEPS;
  const t = engine.time;

  for (let sub = 0; sub < SUBSTEPS; sub++) {
    const subT = t + dt * sub;

    for (const c of engine.creatures) {
      const g = c.genome;
      // --- muscle targets (only living creatures actuate)
      const grounded = c.alive && c.footIdx.some((fi) => c.particles[fi].contact);
      const groundBoost = 1 + (grounded ? g.groundResponse * 0.6 : 0);
      for (const m of c.muscles) {
        if (c.alive) {
          m.contraction = Math.sin(2 * Math.PI * g.muscleFreq * m.freqScale * subT + m.phase);
          const amp = m.amp * groundBoost;
          m.target = m.baseRest * (1 + amp * m.contraction);
        } else {
          m.contraction = 0;
          m.target = m.baseRest;
        }
      }

      // --- steering: behavioural gene biases the core toward/away from food
      const core = c.particles[c.coreIdx];
      let steerFx = 0;
      if (c.alive && Math.abs(g.sensorResponse) > 0.02) {
        const dx = engine.food.x - core.x;
        const dy = engine.food.y - core.y;
        const d = Math.hypot(dx, dy) || 1;
        const strength = 260 * g.sensorResponse;
        steerFx = (dx / d) * strength;
        void dy;
      }

      // --- integrate particles (Verlet)
      for (let pi = 0; pi < c.particles.length; pi++) {
        const p = c.particles[pi];
        const inWater =
          envDef.waterLevel !== null && p.x >= envDef.waterFromX && p.y > envDef.waterLevel - 30;
        let vx = p.x - p.px;
        let vy = p.y - p.py;
        if (inWater) {
          vx *= 0.88;
          vy *= 0.88;
        } else {
          vx *= 0.995;
          vy *= 0.995;
        }
        let ay = GRAVITY;
        if (inWater && envDef.waterLevel !== null) {
          const depth = clamp((p.y - envDef.waterLevel) / 120, 0, 1);
          ay = GRAVITY * (1 - 0.92 * depth) - 60; // buoyancy: near-weightless when submerged
        }
        const ax = pi === c.coreIdx ? steerFx : steerFx * 0.35;
        p.px = p.x;
        p.py = p.y;
        p.x += vx + ax * dt * dt;
        p.y += vy + ay * dt * dt;
        p.fx = ax;
      }
    }

    // --- constraint iterations
    for (let iter = 0; iter < ITERATIONS; iter++) {
      for (const c of engine.creatures) {
        for (const b of c.bones) solveDistance(c.particles, b.a, b.b, b.rest, b.stiffness);
        for (const m of c.muscles) solveDistance(c.particles, m.a, m.b, m.target, clamp(m.strength, 0.05, 1));
        for (const p of c.particles) collideGround(engine, p);
      }
    }
  }

  engine.time += dtRaw;

  // --- per-creature bookkeeping (once per step)
  for (const c of engine.creatures) {
    const core = c.particles[c.coreIdx];
    c.pathLength += Math.abs(core.x - c.lastCoreX);
    c.lastCoreX = core.x;
    if (core.x > c.bestX) c.bestX = core.x;

    // stability sample: spine roughly horizontal and carried above ground
    c.samples++;
    const spinePts = c.spineIdx.map((i) => c.particles[i]);
    const first = spinePts[0];
    const last = spinePts[spinePts.length - 1];
    const angle = Math.abs(Math.atan2(last.y - first.y, last.x - first.x));
    const spineAboveGround = groundHeightAt(engine.env, core.x) - core.y;
    if (angle < 0.6 && spineAboveGround > 18) c.stableSamples++;

    // trail
    c.trailTimer += dtRaw;
    if (c.trailTimer > 0.12) {
      c.trailTimer = 0;
      c.trail.push({ x: core.x, y: core.y });
      if (c.trail.length > 42) c.trail.shift();
    }

    // energy
    if (c.alive) {
      const g = c.genome;
      const drain =
        (1.1 + g.muscleAmp * g.muscleFreq * g.muscleStrength * 2.2) / g.energyEfficiency +
        (c.pathLength > 0 ? 0.35 : 0);
      const spent = drain * dtRaw;
      c.energyUsed += spent;
      c.energy -= spent;
      if (c.energy <= 0) {
        c.energy = 0;
        c.alive = false;
        c.deathTime = engine.time;
      }
    }

    // food (only once the current food has finished growing back)
    if (c.alive && engine.food.cooldown <= 0) {
      let ate = false;
      const fd = dist(core.x, core.y, engine.food.x, engine.food.y);
      if (fd < 36) ate = true;
      if (!ate) {
        for (const p of c.particles) {
          if (dist(p.x, p.y, engine.food.x, engine.food.y) < 24) {
            ate = true;
            break;
          }
        }
      }
      if (ate) {
        c.foodEaten++;
        if (c.firstFoodTime === null) c.firstFoodTime = engine.time;
        c.energy = clamp(c.energy + 45, 0, 140);
        const nf = foodPositionFor(engine.env);
        engine.food = { ...nf, respawns: engine.food.respawns + 1, pulse: 0, cooldown: 1.6 };
      }
    }
  }

  engine.food.pulse += dtRaw;
  if (engine.food.cooldown > 0) engine.food.cooldown = Math.max(0, engine.food.cooldown - dtRaw);
  if (engine.time >= GENERATION_TIME) engine.finished = true;
}

// ---------------------------------------------------------------- fitness

export interface FitnessBreakdown {
  fitness: number;
  progress: number; // -0.25..1 signed progress toward the initial food
  progressPct: number;
  foodScore: number;
  survivalScore: number; // 0..1
  stabilityScore: number; // 0..1
  efficiency: number; // px of progress per unit energy used
  survivalTime: number;
}

export function computeFitness(engine: EngineState, c: Creature): FitnessBreakdown {
  const denom = Math.max(200, engine.initialFoodX - c.startX);
  const progress = clamp((c.bestX - c.startX) / denom, -0.25, 1);
  const survivalTime = c.deathTime ?? Math.min(engine.time, GENERATION_TIME);
  const survivalScore = clamp(survivalTime / GENERATION_TIME, 0, 1);
  const stabilityScore = c.samples ? c.stableSamples / c.samples : 0;
  const foodScore = clamp(c.foodEaten / 2, 0, 1.5);
  const progressDist = Math.max(0, c.bestX - c.startX);
  const efficiency = progressDist / Math.max(1, c.energyUsed);

  // Weighted fitness. Signed progress keeps backward/jittery movement from
  // scoring well; food, survival and stability can only add so much.
  const fitness =
    100 *
      (0.52 * Math.max(0, progress) +
        0.06 * progress +
        0.22 * foodScore +
        0.08 * survivalScore +
        0.12 * stabilityScore) -
    Math.min(12, c.energyUsed * 0.04);

  return {
    fitness: Math.round(Math.max(0, fitness) * 10) / 10,
    progress,
    progressPct: Math.round(progress * 100),
    foodScore,
    survivalScore,
    stabilityScore,
    efficiency: Math.round(efficiency * 10) / 10,
    survivalTime: Math.round(survivalTime * 10) / 10,
  };
}
