export interface LearningConcept {
  id: string;
  title: string;
  definition: string;
  /** Template with {event} placeholder replaced by what just happened in the sim. */
  inSimulation: string;
  why: string;
  realWorld: string;
  question: string;
}

export const CONCEPTS: LearningConcept[] = [
  {
    id: 'inheritance',
    title: 'Genetic Inheritance',
    definition:
      'Traits pass from parents to offspring through hereditary material. Offspring resemble their parents, but are never identical copies.',
    inSimulation:
      'When you bred two parents, each offspring received a mix of both genomes — some genes from parent A, some from parent B, some blended. {event}',
    why: 'Inherited variation is what selection acts on. Without inheritance, a successful creature’s advantages would die with it and every generation would start from zero.',
    realWorld:
      'Ducklings hatch looking like small ducks, not like their parents’ neighbours — and they inherit species traits that were refined over millions of generations.',
    question: 'Which parent does a given offspring resemble more — and can you find a gene where it differs from both?',
  },
  {
    id: 'mutation',
    title: 'Mutation',
    definition:
      'Random changes in hereditary material create new genetic variation. Mutations are not caused by need; they happen whether or not they help.',
    inSimulation:
      'Offspring produced in the Breeding Laboratory carry mutation notes (see the inspector). {event} Raise the mutation rate and watch bodies get stranger, faster.',
    why: 'Mutation is the ultimate source of new variation. Most mutations are neutral or harmful; a few turn out useful in the current environment, and those are the ones selection preserves.',
    realWorld:
      'A random change in a gene for fur colour might hide an animal from predators — or make it conspicuous. The mutation doesn’t know which; the environment decides.',
    question: 'Try a generation with the mutation rate at maximum. Did anything improve — or did most bodies break?',
  },
  {
    id: 'selection',
    title: 'Natural Selection',
    definition:
      'Heritable characteristics that improve reproductive success in a given environment become more common over generations.',
    inSimulation:
      'Creatures that travelled toward food, stayed stable, and kept their energy scored higher fitness. {event} When you choose breeders, you are the selection pressure.',
    why: 'Selection does not design organs or behaviours. It simply preserves, generation after generation, the variants that happen to work — and discards the rest of the variation.',
    realWorld:
      'In droughts, finches with larger beaks crack tough seeds more easily, so big-beaked parents leave more big-beaked offspring — until the rains return.',
    question: 'What happens to average fitness if you deliberately breed the *worst* creature? Selection works either way.',
  },
  {
    id: 'drift',
    title: 'Genetic Drift',
    definition:
      'Random changes in gene frequencies across generations. In a small population, traits can become common or vanish by chance alone — no fitness advantage required.',
    inSimulation:
      'Your breeders are the gene pool. Choosing the same two parents repeatedly narrows variation fast. {event} Small populations drift quickly.',
    why: 'Reproduction itself is a sampling process: only some genes get copied into the next generation, and the copies are a lottery, not a census.',
    realWorld:
      'An island population founded by a handful of animals can carry traits that would be rare on the mainland — not because they helped, but because the founders happened to have them.',
    question: 'Breed only mediocre-but-interesting creatures for a few generations. Do their traits spread anyway?',
  },
  {
    id: 'crossover',
    title: 'Crossover & Recombination',
    definition:
      'When two parents reproduce, their hereditary material is shuffled and combined, producing offspring with new combinations of parental traits.',
    inSimulation:
      'Bestiary’s crossover takes most genes whole from one parent and blends others. {event} That is why an offspring can have its mother’s legs and its father’s muscle rhythm.',
    why: 'Recombination assembles useful gene combinations faster than mutation alone, and breaks up combinations that no longer work.',
    realWorld:
      'Siblings differ because each inherits a different shuffle of the same parental genes — which is why siblings can look strikingly different.',
    question: 'Find an offspring that combines the best trait of each parent. Was that luck, or does crossover make it likely?',
  },
  {
    id: 'phenotype',
    title: 'Phenotype & Genotype',
    definition:
      'The genotype is the genetic instruction set; the phenotype is the observable creature those instructions build in a particular environment.',
    inSimulation:
      'The genome panel is the genotype. The jointed body on canvas is the phenotype. {event} The same genome on stairs builds the same body — but performs differently.',
    why: 'Genes do not directly insert legs; they guide development. Physics and environment then turn the blueprint into a struggling, moving animal.',
    realWorld:
      'Identical-twin plants grown in different soil can look very different. Same instructions, different outcomes.',
    question: 'Take a champion on Flat World and run it on Stairs. Same genotype — what changed in the phenotype you observe?',
  },
  {
    id: 'selection-pressure',
    title: 'Selection Pressure',
    definition:
      'Environmental conditions determine which heritable characteristics are advantageous. There is no universally “best” body — only bodies that fit a place.',
    inSimulation:
      'You switched environments. {event} Compare which creatures win on flat ground versus stairs or in water: the ranking should shuffle.',
    why: 'Changing the environment changes the definition of success without changing any creature. Selection always acts relative to conditions.',
    realWorld:
      'Long legs help a gazelle outrun predators on open ground but snag in dense brush. The same legs, a different verdict.',
    question: 'Which body plan dominates in Water World? Would it have won on land?',
  },
  {
    id: 'adaptation',
    title: 'Adaptation',
    definition:
      'Heritable characteristics become more prevalent over generations because they helped ancestors reproduce. No individual creature adapts during its lifetime.',
    inSimulation:
      'Watch the Evolution Timeline: best fitness per generation rarely jumps. {event} Improvement, when it comes, is the population changing — not a creature trying harder.',
    why: 'Adaptation is a population-level pattern accumulated over generations of variation and selection. It only looks purposeful in hindsight.',
    realWorld:
      'Moth populations darkened during industrial pollution because dark variants survived birds better — the moths didn’t decide to change colour.',
    question: 'Is your generation-5 champion faster because it “learned”, or because its grandparents were already different?',
  },
  {
    id: 'diversity',
    title: 'Genetic Diversity',
    definition:
      'Variation within a population. Diverse populations are more resilient, because some variant usually fits new conditions when the world changes.',
    inSimulation:
      'The diversity index measures average genome distance. {event} If it collapses toward zero, the whole population is nearly one creature copied many times.',
    why: 'Diversity is insurance. A uniform population is a single point of failure; a varied one contains many possible answers to a changed environment.',
    realWorld:
      'Crop monocultures can be wiped out by a single disease strain, while wild relatives carrying varied resistance genes survive.',
    question: 'Switch the environment after several generations of narrow breeding. Does low diversity hurt?',
  },
  {
    id: 'convergent',
    title: 'Convergent Evolution',
    definition:
      'Different lineages independently evolve similar solutions to similar problems, because physics rewards only a few workable designs.',
    inSimulation:
      'In Bestiary, separate breeding lines often settle on similar limb counts and rhythms. {event} Nobody programmed “the answer” — the environment kept selecting different roads to it.',
    why: 'When the task is fixed (move efficiently toward food on this ground), similar constraints produce similar structures, whatever the starting point.',
    realWorld:
      'Sharks, dolphins and ichthyosaurs evolved streamlined bodies independently — different ancestors, same physics.',
    question: 'Evolve two populations separately on Flat World. Do their champions end up looking alike?',
  },
];

export function getConcept(id: string): LearningConcept {
  return CONCEPTS.find((c) => c.id === id) ?? CONCEPTS[0];
}
