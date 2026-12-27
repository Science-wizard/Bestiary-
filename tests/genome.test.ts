import { describe, it, expect } from 'vitest';
import {
  randomGenome,
  crossover,
  mutate,
  cloneGenome,
  geneticDistance,
  averageDiversity,
} from '../src/genetics/genome';

describe('genome', () => {
  it('random genomes stay within anatomical limits', () => {
    for (let i = 0; i < 200; i++) {
      const g = randomGenome();
      expect(g.limbCount).toBeGreaterThanOrEqual(2);
      expect(g.limbCount).toBeLessThanOrEqual(6);
      expect(g.bodySegments).toBeGreaterThanOrEqual(2);
      expect(g.bodySegments).toBeLessThanOrEqual(4);
      expect(g.muscleAmp).toBeGreaterThan(0);
      expect(g.legVars).toHaveLength(6);
    }
  });

  it('crossover inherits genes from both parents and stays valid', () => {
    const a = randomGenome();
    const b = randomGenome();
    for (let i = 0; i < 100; i++) {
      const c = crossover(a, b);
      expect([a.limbCount, b.limbCount]).toContain(c.limbCount);
      expect([a.bodySegments, b.bodySegments]).toContain(c.bodySegments);
      expect(c.muscleFreq).toBeGreaterThan(0);
      expect(c.legVars).toHaveLength(6);
    }
  });

  it('mutation at rate 0 changes nothing; high rate records history', () => {
    const base = randomGenome();
    const none = mutate(base, 0, 1);
    expect(none.genome).toEqual(base);
    const cloneBefore = cloneGenome(base);
    const wild = mutate(cloneBefore, 0.6, 2);
    expect(wild.history.length).toBeGreaterThan(0);
    expect(cloneBefore.bodyLength).toBe(base.bodyLength); // input not mutated in place
    const g = wild.genome;
    expect(g.limbCount).toBeGreaterThanOrEqual(2);
    expect(g.limbCount).toBeLessThanOrEqual(6);
    expect(g.muscleAmp).toBeGreaterThanOrEqual(0.04);
    expect(g.muscleAmp).toBeLessThanOrEqual(0.55);
    expect(g.stiffness).toBeLessThanOrEqual(1);
  });

  it('genetic distance is 0 for identical genomes and > 0 otherwise', () => {
    const a = randomGenome();
    const b = randomGenome();
    expect(geneticDistance(a, cloneGenome(a))).toBeCloseTo(0, 10);
    expect(geneticDistance(a, b)).toBeGreaterThan(0);
    expect(averageDiversity([a, cloneGenome(a)])).toBeCloseTo(0, 10);
    expect(averageDiversity([a, b])).toBeGreaterThan(0);
  });
});
