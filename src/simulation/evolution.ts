import { cloneGenome, describeMorphology, averageDiversity, geneticDistance, type Genome } from '@/genetics/genome';
import { computeFitness, type Creature, type EngineState } from '@/simulation/engine';
import type { Fossil, TimelineEntry } from '@/store/store';
import { rand } from '@/lib/random';

export interface GenerationReport {
  fossils: Fossil[];
  timeline: TimelineEntry;
  ranked: Array<{ creature: Creature; fitness: number }>;
  diversity: number;
}

/** Snapshot champions + timeline stats for a finished generation. */
export function buildGenerationReport(engine: EngineState): GenerationReport {
  const withFitness = engine.creatures.map((c) => ({ creature: c, ...computeFitness(engine, c) }));
  const ranked = [...withFitness].sort((a, b) => b.fitness - a.fitness);
  const genomes = engine.creatures.map((c) => c.genome);
  const diversity = averageDiversity(genomes);
  const best = ranked[0];

  const makeFossil = (kind: string, c: Creature, fitness: number, progressPct: number, survivalTime: number): Fossil => ({
    id: `fossil-${c.id}-${engine.generation}-${kind}`,
    kind,
    name: c.name,
    generation: engine.generation,
    fitness,
    progressPct,
    survivalTime,
    foodEaten: c.foodEaten,
    environment: engine.env,
    genome: cloneGenome(c.genome),
    morphology: describeMorphology(c.genome),
    parents: c.parents ? [...c.parents] : null,
    mutationHistory: [...c.mutationHistory],
  });

  const fossils: Fossil[] = [];
  if (best) fossils.push(makeFossil('Generation champion', best.creature, best.fitness, best.progressPct, best.survivalTime));

  const longest = [...withFitness].sort((a, b) => b.survivalTime - a.survivalTime)[0];
  if (longest && longest.creature !== best?.creature)
    fossils.push(makeFossil('Longest surviving', longest.creature, longest.fitness, longest.progressPct, longest.survivalTime));

  const foodies = withFitness.filter((w) => w.creature.firstFoodTime !== null).sort((a, b) => (a.creature.firstFoodTime ?? 99) - (b.creature.firstFoodTime ?? 99));
  if (foodies[0] && foodies[0].creature !== best?.creature)
    fossils.push(makeFossil('Fastest food collector', foodies[0].creature, foodies[0].fitness, foodies[0].progressPct, foodies[0].survivalTime));

  // Most genetically distinct: largest mean distance to the rest of the population.
  let distinct: (typeof withFitness)[number] | null = null;
  let distinctScore = -1;
  for (const w of withFitness) {
    const others = genomes.filter((_, i) => engine.creatures[i] !== w.creature);
    if (!others.length) continue;
    const mean = others.reduce((s, g) => s + geneticDistance(w.creature.genome, g), 0) / others.length;
    if (mean > distinctScore) {
      distinctScore = mean;
      distinct = w;
    }
  }
  if (distinct && distinct.creature !== best?.creature)
    fossils.push(makeFossil('Most genetically distinct', distinct.creature, distinct.fitness, distinct.progressPct, distinct.survivalTime));

  // Most unusual morphology: extreme limb count / body proportions relative to the population.
  const meanLimbs = genomes.reduce((s, g) => s + g.limbCount, 0) / Math.max(1, genomes.length);
  const unusual = [...withFitness].sort((a, b) => {
    const score = (w: (typeof withFitness)[number]) =>
      Math.abs(w.creature.genome.limbCount - meanLimbs) * 2 +
      Math.abs(w.creature.genome.bodyLength - 96) / 40 +
      Math.abs(w.creature.genome.symmetry - 0.5);
    return score(b) - score(a);
  })[0];
  if (unusual && unusual.creature !== best?.creature)
    fossils.push(makeFossil('Most unusual morphology', unusual.creature, unusual.fitness, unusual.progressPct, unusual.survivalTime));

  const timeline: TimelineEntry = {
    generation: engine.generation,
    bestFitness: best?.fitness ?? 0,
    averageFitness: Math.round((withFitness.reduce((s, w) => s + w.fitness, 0) / Math.max(1, withFitness.length)) * 10) / 10,
    diversity: Math.round(diversity * 1000) / 1000,
    averageLimbs: Math.round((genomes.reduce((s, g) => s + g.limbCount, 0) / Math.max(1, genomes.length)) * 10) / 10,
    averageEfficiency: Math.round((withFitness.reduce((s, w) => s + w.efficiency, 0) / Math.max(1, withFitness.length)) * 10) / 10,
    survivalRate: Math.round((engine.creatures.filter((c) => c.alive).length / Math.max(1, engine.creatures.length)) * 100) / 100,
    bestName: best?.creature.name ?? '—',
    environment: engine.env,
  };

  return { fossils, timeline, ranked: ranked.map((r) => ({ creature: r.creature, fitness: r.fitness })), diversity };
}

/** Fitness-weighted random pick (automatic selection). */
export function weightedPick<T extends { fitness: number }>(ranked: T[]): T {
  const weights = ranked.map((r) => Math.exp(r.fitness / 25) + 0.05);
  const total = weights.reduce((s, w) => s + w, 0);
  let roll = rand(0, total);
  for (let i = 0; i < ranked.length; i++) {
    roll -= weights[i];
    if (roll <= 0) return ranked[i];
  }
  return ranked[ranked.length - 1];
}

export function genomeOf(c: Creature): Genome {
  return c.genome;
}
