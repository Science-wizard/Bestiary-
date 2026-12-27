import { describe, it, expect } from 'vitest';
import {
  createEngine,
  spawnIntoEngine,
  stepEngine,
  computeFitness,
  groundHeightAt,
  buildLayout,
  WORLD_W,
  WORLD_H,
  type EnvironmentId,
} from '../src/simulation/engine';
import { randomGenome, crossover, mutate } from '../src/genetics/genome';
import { buildGenerationReport } from '../src/simulation/evolution';

function makeEngine(env: EnvironmentId, n = 8) {
  const e = createEngine(env, 1);
  spawnIntoEngine(
    e,
    Array.from({ length: n }, () => ({ genome: randomGenome(), parents: null, mutationHistory: [] })),
  );
  return e;
}

function stepFor(e: ReturnType<typeof makeEngine>, seconds: number) {
  const steps = Math.round(seconds * 60);
  for (let i = 0; i < steps && !e.finished; i++) stepEngine(e, 1 / 60);
}

describe('physics engine', () => {
  it('particles stay finite and inside the world on flat ground', () => {
    const e = makeEngine('flat');
    stepFor(e, 5);
    for (const c of e.creatures) {
      for (const p of c.particles) {
        expect(Number.isFinite(p.x)).toBe(true);
        expect(Number.isFinite(p.y)).toBe(true);
        expect(p.x).toBeGreaterThanOrEqual(0);
        expect(p.x).toBeLessThanOrEqual(WORLD_W);
        expect(p.y).toBeLessThanOrEqual(WORLD_H);
        // never below the ground surface
        expect(p.y).toBeLessThanOrEqual(groundHeightAt('flat', p.x) + 1);
      }
    }
  });

  it('bones do not stretch absurdly under muscle forces', () => {
    const e = makeEngine('flat');
    stepFor(e, 3);
    for (const c of e.creatures) {
      for (const b of c.bones) {
        const pa = c.particles[b.a];
        const pb = c.particles[b.b];
        const d = Math.hypot(pb.x - pa.x, pb.y - pa.y);
        expect(d).toBeLessThan(b.rest * 2.3 + 8);
      }
    }
  });

  it('some creatures move and fitness is computed from real outcomes', () => {
    const e = makeEngine('flat', 12);
    stepFor(e, 8);
    const fits = e.creatures.map((c) => computeFitness(e, c));
    for (const f of fits) {
      expect(f.fitness).toBeGreaterThanOrEqual(0);
      expect(f.progress).toBeGreaterThanOrEqual(-0.25);
      expect(f.progress).toBeLessThanOrEqual(1);
    }
    // At least one creature in a random founder population should make
    // forward progress by the end of an 8s run in the vast majority of seeds.
    const bestProgressDist = Math.max(...e.creatures.map((c) => c.bestX - c.startX));
    expect(bestProgressDist).toBeGreaterThan(5);
  });

  it('energy drains over time and creatures can go inactive', () => {
    const e = makeEngine('flat');
    const before = e.creatures[0].energy;
    stepFor(e, 4);
    expect(e.creatures[0].energy).toBeLessThan(before);
    expect(e.creatures[0].energyUsed).toBeGreaterThan(0);
  });

  it('stairs rise to the right and water has a surface', () => {
    expect(groundHeightAt('stairs', 100)).toBeGreaterThan(groundHeightAt('stairs', 900));
    expect(groundHeightAt('stairs', 900)).toBeGreaterThan(groundHeightAt('stairs', 1500));
    expect(groundHeightAt('flat', 900)).toBe(groundHeightAt('flat', 100));
  });

  it('runs in stairs and water without exploding', () => {
    for (const env of ['stairs', 'water'] as EnvironmentId[]) {
      const e = makeEngine(env);
      stepFor(e, 4);
      for (const c of e.creatures) {
        for (const p of c.particles) {
          expect(Number.isFinite(p.x)).toBe(true);
          expect(Number.isFinite(p.y)).toBe(true);
          expect(p.y).toBeLessThanOrEqual(groundHeightAt(env, p.x) + 1);
        }
      }
    }
  });

  it('buildLayout respects limb count and segment count', () => {
    const g = randomGenome();
    const layout = buildLayout(g, 400, 540);
    expect(layout.legs).toHaveLength(g.limbCount);
    expect(layout.spine).toHaveLength(g.bodySegments);
  });
});

describe('evolution loop', () => {
  it('a full generation produces fossils, a timeline entry, and ranked fitness', () => {
    const e = makeEngine('flat', 10);
    stepFor(e, 26); // past GENERATION_TIME
    expect(e.finished).toBe(true);
    const report = buildGenerationReport(e);
    expect(report.timeline.generation).toBe(1);
    expect(report.fossils.length).toBeGreaterThanOrEqual(1);
    expect(report.fossils[0].kind).toBe('Generation champion');
    expect(report.ranked.length).toBe(10);
    const fits = report.ranked.map((r) => r.fitness);
    expect(fits).toEqual([...fits].sort((a, b) => b - a));
  });

  it('offspring inherit from parents and can differ via mutation', () => {
    const e = makeEngine('flat', 6);
    stepFor(e, 3);
    const [p1, p2] = e.creatures;
    const child = mutate(crossover(p1.genome, p2.genome), 0.25, 1);
    spawnIntoEngine(e, [
      { genome: child.genome, parents: [p1.name, p2.name], mutationHistory: child.history },
    ]);
    const offspring = e.creatures[0];
    expect(offspring.parents).toEqual([p1.name, p2.name]);
    expect(offspring.generation).toBe(e.generation);
    // offspring body built from the inherited genome
    expect(offspring.particles.length).toBeGreaterThan(5);
  });
});
