# Bestiary-
Evolve creatures!


# Bestiary
### Evolve creatures. Don't program them.

> Give a creature a body, a world, and a reason to move. Then let evolution write the code.

Bestiary is an interactive artificial-life simulation where small, jointed paper creatures evolve locomotion through natural selection.

There are no predefined walking animations, manually programmed movement patterns, or creature-specific behavioral scripts. Every creature starts with a randomly generated body. Its movement emerges from its physical structure, joint configuration, and interaction with the environment.

Creatures hop, crawl, stumble, stretch, and occasionally discover surprisingly effective ways to move.

Some survive. Some reproduce. Some disappear.

Over generations, the simulation develops increasingly capable creatures, and the user becomes an observer, breeder, and experimental scientist.

Bestiary makes evolutionary biology, genetic inheritance, mutation, natural selection, biomechanics, and artificial life tangible through experimentation.

---

# 1. The Core Idea

Imagine opening a laboratory containing a population of unfamiliar paper creatures.

Each creature consists of:
- A collection of physical nodes representing its body.
- Connections between nodes representing bones and joints.
- Muscles that periodically contract and expand.
- A genetic blueprint controlling its physical structure.
- A fitness score determined by its interaction with the environment.

The creatures are initially terrible at moving.

Some collapse immediately. Others twitch uncontrollably. A few accidentally move forward.

The user selects successful creatures as breeders. Their offspring inherit characteristics from their parents, with occasional mutations.

Across generations, natural selection favors creatures that become better at reaching food.

Eventually, the population may develop recognizable locomotion strategies without anyone explicitly programming them.

**The important distinction:**

Bestiary does not program a creature to walk.

It evolves physical structures and movement parameters that make walking possible.

---

# 2. Design Philosophy

Bestiary should feel like a combination of:

- A biological research laboratory.
- A physics sandbox.
- A miniature evolutionary ecosystem.
- An interactive scientific textbook.
- A digital fossil museum.

The experience should prioritize experimentation over passive observation.

Users should be able to change environmental conditions, manipulate breeding populations, introduce mutations, and observe the consequences.

Every interesting evolutionary event should become an opportunity to learn something about biology or computer science.

### Five fundamental principles

**1. Emergence over scripting**

Movement should emerge from physics and muscle activation rather than predefined animation sequences.

**2. Selection over direct control**

Users influence evolution by selecting breeders rather than manually designing every successful creature.

**3. Observable science**

Every genetic change should be visible, measurable, and explainable.

**4. Failure is information**

A creature that cannot move is not necessarily useless. It demonstrates the relationship between morphology, physics, and environmental constraints.

**5. Evolution takes time**

The simulation should make generations, inheritance, and gradual improvement observable rather than instantly generating optimized creatures.

---

# 3. The Simulation Engine

The entire experience revolves around a custom physics engine.

Use a custom Verlet integration system to simulate creature movement.

Do not rely on animated sprites or canned movement cycles.

## 3.1 Verlet Integration

Represent every creature as a collection of particles.

Each particle maintains:

- Current position.
- Previous position.
- Acceleration.
- Mass.
- Physical constraints.

Instead of storing velocity directly, Verlet integration approximates velocity using the difference between current and previous positions.

Conceptually:

`new_position = current_position + (current_position - previous_position) + acceleration × dt²`

This makes it particularly convenient for simulating flexible bodies and constraint-based structures.

### Particle constraints

Implement:

- Distance constraints.
- Joint constraints.
- Angular constraints.
- Ground collision.
- Environmental collision.
- Body stability constraints.

Distance constraints maintain approximate bone lengths between connected particles.

Use iterative constraint solving to prevent creatures from stretching unrealistically.

### Simulation loop

Each physics frame should:

1. Apply gravity.
2. Apply muscle forces.
3. Integrate particle positions.
4. Resolve distance constraints.
5. Resolve joint constraints.
6. Resolve collisions.
7. Update creature energy.
8. Evaluate movement and environmental interactions.

Use a fixed physics timestep independent of rendering FPS.

---

# 4. Creature Anatomy

Every creature is constructed from a genetic blueprint.

A creature should resemble a little jointed paper organism rather than a conventional cartoon character.

## 4.1 Body Structure

Represent the creature using:

**Nodes**

Physical points representing body segments and joints.

**Bones**

Connections maintaining structural relationships between nodes.

**Muscles**

Actuated connections that periodically change their target lengths.

**Sensors**

Optional environmental inputs such as ground contact, food direction, and body orientation.

**Core**

A designated body region used for tracking creature position, survival, and fitness.

## 4.2 Procedural Anatomy

Generate creatures using a configurable morphology system.

Possible structures include:

- Central body segments.
- Multiple limbs.
- Asymmetrical limb arrangements.
- Different limb lengths.
- Different joint arrangements.
- Variable body proportions.
- Different muscle distributions.

The initial implementation should support a manageable number of nodes and joints.

Avoid unrestricted procedural anatomy initially. It makes physics stability and mutation considerably harder.

Start with valid body graphs and gradually introduce additional structural complexity.

## 4.3 Paper-Creature Rendering

The creatures should look like illustrated paper organisms brought to life.

Visual treatment:

- Thin connecting bones.
- Circular joints.
- Slightly irregular body shapes.
- Subtle paper-like textures.
- Expressive but understated movement.
- Soft shadows beneath creatures.
- Small visual indicators for muscle contractions.

Use SVG or canvas-based rendering.

The creatures should remain recognizable even when their bodies are physically distorted.

---

# 5. Genetics and Inheritance

This is the intellectual heart of Bestiary.

Every creature possesses a genome.

The genome contains instructions describing its physical structure and movement characteristics.

It is passed from parents to offspring.

## 5.1 Genome Representation

Use a structured genome containing:

### Morphology genes

Describe the physical body.

- Number of limbs.
- Limb lengths.
- Body proportions.
- Joint positions.
- Bone connectivity.
- Segment dimensions.
- Structural symmetry.

### Muscle genes

Describe movement capabilities.

- Muscle activation frequency.
- Contraction amplitude.
- Phase offsets.
- Muscle strength.
- Resting lengths.
- Activation patterns.

### Behavioral genes

Describe simple control parameters.

- Response to food direction.
- Response to ground contact.
- Movement frequency.
- Balance-related control parameters.
- Sensor sensitivity.

Keep the initial genome relatively small and interpretable.

A creature should have a genome that can be inspected through the interface.

## 5.2 Reproduction

Allow users to select two creatures as breeders.

Their offspring inherit genetic characteristics from both parents.

Implement crossover:

- Select genes from either parent.
- Combine compatible numerical parameters.
- Preserve valid structural connections.
- Validate the resulting morphology.

The offspring should not simply become an average of its parents.

Genetic recombination should introduce meaningful variation while preserving the possibility of inheriting successful traits.

## 5.3 Mutation

Mutation introduces random changes into inherited genetic material.

Expose mutation rate as a user-controlled parameter.

Support several mutation types:

**Parameter mutation**

Small changes to numerical values such as limb length or muscle frequency.

**Structural mutation**

Changes to morphology, such as adding or removing a limb, within safe anatomical limits.

**Regulatory mutation**

Changes to muscle activation patterns or control parameters.

**Symmetry mutation**

Introduces differences between corresponding body structures.

Make mutation magnitude independently configurable where practical.

The user should be able to observe the difference between small mutations and aggressive mutations.

## 5.4 Genetic Diversity

Track population diversity.

Useful measurements:

- Average genome distance.
- Number of unique morphology configurations.
- Distribution of limb counts.
- Distribution of body proportions.
- Genetic similarity between individuals.

Introduce optional inbreeding controls and diversity-preservation mechanisms.

Avoid allowing the entire population to become genetically identical too quickly.

---

# 6. Natural Selection

Creatures do not survive because they look interesting.

They survive because their characteristics help them perform in the environment.

## 6.1 Fitness Evaluation

The primary objective is reaching food.

Measure:

- Distance traveled toward food.
- Time taken to reach food.
- Food collected.
- Energy consumed.
- Stability.
- Ability to remain mobile.
- Survival duration.

Create a weighted fitness function.

For example:

`fitness = progress_score + food_score + survival_score - energy_penalty`

Normalize the individual components so that one metric cannot overwhelm all the others.

Avoid rewarding raw movement distance alone.

Otherwise, a creature that moves backward or repeatedly jumps in place might receive an undeserved advantage.

## 6.2 Selection

After evaluation:

1. Rank creatures by fitness.
2. Display their performance.
3. Allow the user to select breeders.
4. Generate offspring.
5. Introduce mutations.
6. Replace or replenish the population.
7. Begin another generation.

Provide two selection modes:

**Manual selection**

The user personally chooses which creatures reproduce.

**Automatic selection**

The simulation selects breeders using fitness-based probabilities.

Manual selection should be the primary experience.

It makes users feel like experimental evolutionary biologists rather than operators of an optimization algorithm.

---

# 7. The Environment

The world is not just a background.

It is a selective pressure.

A creature that performs exceptionally well on flat terrain may fail completely when introduced to stairs.

Bestiary should initially provide three environments.

## 7.1 Flat World

The baseline environment.

Characteristics:

- Horizontal ground.
- Gravity.
- Food placed ahead of the population.
- Minimal obstacles.

Purpose:

Observe the emergence of basic locomotion.

## 7.2 Stairs

An environment containing ascending and descending steps.

Characteristics:

- Repeated elevation changes.
- Collision geometry.
- Different foothold positions.
- Increased stability requirements.

Purpose:

Observe how environmental complexity changes which body structures are advantageous.

A long-legged creature might perform well on flat terrain but struggle with stairs.

A creature with shorter, more flexible limbs might perform better.

## 7.3 Water World

An experimental environment simulating movement through water.

Characteristics:

- Buoyancy.
- Drag.
- Reduced effective gravity.
- Fluid resistance.
- Optional simplified propulsion forces.

Purpose:

Explore how the physical environment changes locomotion.

Water simulation should initially be approximate rather than a full fluid-dynamics solver.

Make the distinction clear in the educational material.

---

# 8. Food and Energy

Food gives creatures a reason to move.

Without an objective, the simulation becomes a collection of randomly moving physical structures.

Implement a simple energy system.

Every creature has an energy reserve.

Energy decreases through:

- Muscle activation.
- Movement.
- Time spent alive.
- Physical exertion.

Energy increases when the creature reaches food.

If energy reaches zero, the creature becomes inactive or dies.

Food should appear at configurable positions.

Introduce:

- Single food targets.
- Multiple food sources.
- Randomized food placement.
- Food respawn.
- Optional resource competition.

The primary objective should remain simple: move toward food and collect it.

Avoid adding complicated ecological mechanics before the core evolutionary loop works.

---

# 9. The Fossil Shelf

The fossil shelf is the museum of evolutionary history.

It preserves creatures that achieved noteworthy results.

It should not simply be a leaderboard.

Every champion represents a particular evolutionary outcome.

## 9.1 Fossil Collection

Automatically preserve:

- Highest-fitness creature.
- Longest-surviving creature.
- Fastest food collector.
- Most unusual morphology.
- Most genetically distinct creature.
- Historical generation champions.

Each fossil should contain:

- Creature name.
- Generation number.
- Fitness score.
- Morphology.
- Genome snapshot.
- Environmental conditions.
- Parent information.
- Mutation history.

Allow users to revisit historical creatures and inspect their anatomy.

## 9.2 Evolutionary Timeline

Create a timeline displaying population development.

Track:

- Best fitness per generation.
- Average population fitness.
- Genetic diversity.
- Average number of limbs.
- Average movement efficiency.
- Survival rate.

Allow users to compare early and later generations.

The most satisfying moment should be seeing a creature from generation 40 outperform its ancestors from generation 1.

## 9.3 Champion Comparison

Allow two fossil creatures to be compared side by side.

Display:

- Their physical structures.
- Their genomes.
- Their movement performance.
- Their environmental performance.
- Their ancestry.

This turns the fossil shelf into a visual record of evolutionary change.

---

# 10. MLAtoms-Style Genetic Learning Cards

Every interesting evolutionary concept should have an accompanying educational card.

The cards should explain the science behind what the user is observing.

Do not turn this into a generic textbook.

The explanation should be contextual.

For example, if the user notices that a creature has developed longer limbs over several generations, the corresponding card should explain inheritance, variation, and selection.

## Learning Card Categories

### 1. Genetic Inheritance

**Concept:** Traits pass from parents to offspring.

Explain how offspring receive genetic information from their parents.

### 2. Mutation

**Concept:** Random changes introduce genetic variation.

Explain how mutations create differences between individuals.

### 3. Natural Selection

**Concept:** Heritable characteristics influence reproductive success.

Explain why creatures with advantageous characteristics may become more common.

### 4. Genetic Drift

**Concept:** Random changes in allele frequencies across generations.

Demonstrate how traits can become common or disappear even without providing a direct fitness advantage.

### 5. Crossover and Recombination

**Concept:** Genetic material from two parents is combined.

Explain how offspring can inherit different combinations of parental traits.

### 6. Phenotype and Genotype

**Concept:** Genetic instructions and observable characteristics are different things.

Explain how a genome produces a physical creature.

### 7. Selection Pressure

**Concept:** Environmental conditions influence which characteristics are advantageous.

Compare the same population across flat terrain and stairs.

### 8. Adaptation

**Concept:** Heritable characteristics become more prevalent through evolutionary processes.

Explain adaptation across generations rather than individual creatures consciously changing themselves.

### 9. Genetic Diversity

**Concept:** Variation within a population.

Explain why genetically similar populations may become less resilient.

### 10. Convergent Evolution

**Concept:** Different evolutionary lineages can independently develop similar solutions.

Demonstrate this using populations evolving under similar environmental conditions.

### Card Design

Each card should contain:

- Concept name.
- Short definition.
- What happened in the simulation.
- Why it happened.
- A real-world biological example.
- One interesting question.

The educational content should be stored separately from the simulation engine.

---

# 11. User Interface

Bestiary should feel like an interactive research laboratory.

Avoid a conventional game HUD filled with unnecessary buttons.

The interface should prioritize the creatures.

## Main Layout

### A. Top Navigation

Display:

- Bestiary logo.
- Current generation.
- Population size.
- Simulation speed.
- Pause/play.
- Reset.

### B. Main Simulation Canvas

This occupies most of the screen.

Display:

- Environment.
- Creatures.
- Food.
- Physics interactions.
- Movement trails.
- Selected creature highlights.

The simulation should remain visually understandable even when multiple creatures are present.

### C. Population Panel

Show the current population as small creature thumbnails.

Each entry displays:

- Creature identity.
- Fitness.
- Generation.
- Energy.
- Selection status.

Selecting a creature should open its detailed inspection panel.

### D. Breeding Laboratory

Controls:

- Select parent A.
- Select parent B.
- Mutation rate.
- Mutation magnitude.
- Offspring count.
- Generate next generation.

Clearly display the genetic contribution from both parents.

### E. Environment Controls

Switch between:

- Flat.
- Stairs.
- Water.

Changing the environment should allow users to compare how the same genetic population performs under different conditions.

### F. Fossil Shelf

A dedicated section displaying historical champions.

Use specimen-card styling rather than ordinary leaderboard rows.

### G. Learning Panel

Display contextual genetic concepts and explanations.

The learning panel should never obstruct the primary simulation.

---

# 12. Visual Direction

The visual identity should feel like a blend of a natural history museum and a modern scientific instrument.

### Aesthetic

- Editorial scientific illustration.
- Warm paper-like surfaces.
- Fine technical outlines.
- Minimalist typography.
- Organic creature silhouettes.
- Subtle laboratory annotations.
- Carefully designed data visualization.

### Typography

Use a combination of:

- A distinctive serif for major headings.
- A clean sans-serif for interface text.
- A monospace font for numerical values and genetic information.

### Color Language

Use colors to communicate information rather than decoration.

Possible visual assignments:

- Neutral tones for the environment.
- Distinct colors for individual creatures.
- Highlighted nodes for active muscles.
- Warm accents for food.
- Muted colors for inactive or extinct creatures.
- Contrasting colors for parent contributions.

### Motion Design

Movement should feel physical.

Include:

- Smooth camera tracking.
- Subtle selection transitions.
- Muscle contraction visualization.
- Generation transition animations.
- Fossil collection animations.
- Small particle effects when food is consumed.

Avoid excessive animations that distract from the physics.

---

# 13. Technical Architecture

The application should separate simulation, genetics, rendering, and interface logic.

Do not put the entire simulation inside a React component.

Suggested architecture:

```text
bestiary/
│
├── public/
│   ├── textures/
│   └── illustrations/
│
├── src/
│   │
│   ├── app/
│   │   ├── App.tsx
│   │   ├── Layout.tsx
│   │   └── routes.tsx
│   │
│   ├── simulation/
│   │   ├── Simulation.ts
│   │   ├── SimulationClock.ts
│   │   ├── World.ts
│   │   ├── Population.ts
│   │   └── SimulationConfig.ts
│   │
│   ├── physics/
│   │   ├── VerletParticle.ts
│   │   ├── VerletSolver.ts
│   │   ├── DistanceConstraint.ts
│   │   ├── AngularConstraint.ts
│   │   ├── Collision.ts
│   │   ├── Ground.ts
│   │   └── FluidForces.ts
│   │
│   ├── creature/
│   │   ├── Creature.ts
│   │   ├── CreatureBuilder.ts
│   │   ├── Anatomy.ts
│   │   ├── Node.ts
│   │   ├── Bone.ts
│   │   ├── Muscle.ts
│   │   ├── Sensor.ts
│   │   └── CreatureState.ts
│   │
│   ├── genetics/
│   │   ├── Genome.ts
│   │   ├── Gene.ts
│   │   ├── Mutation.ts
│   │   ├── Crossover.ts
│   │   ├── Reproduction.ts
│   │   ├── Selection.ts
│   │   └── GeneticDistance.ts
│   │
│   ├── evolution/
│   │   ├── Generation.ts
│   │   ├── Fitness.ts
│   │   ├── EvolutionEngine.ts
│   │   ├── PopulationMetrics.ts
│   │   └── Ancestry.ts
│   │
│   ├── environments/
│   │   ├── Environment.ts
│   │   ├── FlatWorld.ts
│   │   ├── StairWorld.ts
│   │   ├── WaterWorld.ts
│   │   ├── Food.ts
│   │   └── EnvironmentFactory.ts
│   │
│   ├── museum/
│   │   ├── Fossil.ts
│   │   ├── FossilArchive.ts
│   │   └── ChampionTracker.ts
│   │
│   ├── education/
│   │   ├── concepts.ts
│   │   ├── LearningCard.tsx
│   │   └── ContextualLearning.ts
│   │
│   ├── rendering/
│   │   ├── Renderer.ts
│   │   ├── CreatureRenderer.ts
│   │   ├── WorldRenderer.ts
│   │   ├── Camera.ts
│   │   └── Effects.ts
│   │
│   ├── components/
│   │   ├── TopBar.tsx
│   │   ├── SimulationCanvas.tsx
│   │   ├── PopulationPanel.tsx
│   │   ├── BreedingPanel.tsx
│   │   ├── EnvironmentSelector.tsx
│   │   ├── CreatureInspector.tsx
│   │   ├── FossilShelf.tsx
│   │   ├── EvolutionTimeline.tsx
│   │   └── LearningPanel.tsx
│   │
│   ├── hooks/
│   │   ├── useSimulation.ts
│   │   └── usePopulation.ts
│   │
│   ├── store/
│   │   └── simulationStore.ts
│   │
│   ├── utils/
│   │   ├── random.ts
│   │   ├── math.ts
│   │   └── validation.ts
│   │
│   └── main.tsx
│
├── tests/
│   ├── physics/
│   ├── genetics/
│   └── evolution/
│
├── README.md
├── package.json
└── tsconfig.json
```

---

# 14. Recommended Technology Stack

Build Bestiary as a browser-based application.

### Frontend

- React.
- TypeScript.
- Vite.
- Tailwind CSS.

### Rendering

Use HTML Canvas for the primary simulation renderer.

SVG can be used for smaller illustrations and interface elements.

### Physics

Implement custom Verlet physics.

Do not introduce a heavyweight physics engine unless the custom implementation reaches a genuine limitation.

### State Management

Use Zustand for interface state.

Keep the simulation engine independent of React state.

The physics loop should not trigger React re-renders for every particle update.

### Data Visualization

Use lightweight SVG-based charts or a suitable charting library.

### Persistence

Use localStorage or IndexedDB to preserve:

- Current simulation settings.
- Fossil collection.
- Generation history.
- User-selected champions.

### Testing

Use Vitest for:

- Physics calculations.
- Genome inheritance.
- Mutation boundaries.
- Fitness calculations.
- Population evolution.
- Environmental collision behavior.

---

# 15. Performance Requirements

The simulation should remain responsive with multiple creatures.

Important considerations:

**Fixed timestep**

Physics calculations should use a fixed timestep.

**Separated rendering**

Rendering frequency should be independent of simulation frequency.

**Constraint optimization**

Avoid excessive iterations for every creature.

**Population limits**

Start with manageable population sizes and expose configurable limits.

**Efficient rendering**

Batch drawing operations where possible.

**Simulation speed**

Provide multiple simulation speeds:

- 1×: Normal.
- 2×: Faster.
- 5×: Accelerated.
- 10×: Rapid generation testing.

Pause should stop the simulation without destroying its state.

---

# 16. The First-Time Experience

The first launch should immediately communicate what Bestiary is.

Do not begin with a lengthy tutorial.

Instead:

1. Introduce the user to a population of randomly generated creatures.
2. Start the physics simulation automatically.
3. Let the creatures attempt to reach food.
4. Allow the user to inspect their anatomy.
5. Complete the first generation.
6. Show fitness differences.
7. Let the user select two breeders.
8. Introduce mutation.
9. Generate offspring.
10. Show how the next generation differs from its parents.

The first successful breeding cycle should happen quickly.

The user should understand the central evolutionary loop within the first few minutes.

---

# 17. Development Roadmap

Build the project in carefully separated milestones.

Do not attempt the entire biological ecosystem immediately.

## Phase 1 — Bring Creatures to Life

Goal: Build the physics engine.

Implement:

- Verlet particles.
- Distance constraints.
- Jointed bodies.
- Gravity.
- Ground collision.
- Basic muscle contraction.
- Canvas rendering.

Deliverable:

A small collection of creatures that physically move, fall, collide, and interact with the ground.

No genetics yet.

## Phase 2 — Introduce Genetics

Goal: Give every creature a genome.

Implement:

- Genome representation.
- Morphology encoding.
- Muscle parameters.
- Parent selection.
- Genetic crossover.
- Mutation.
- Offspring generation.

Deliverable:

Two creatures can produce genetically varied offspring.

## Phase 3 — Introduce Evolution

Goal: Create generations.

Implement:

- Population management.
- Food targets.
- Energy.
- Fitness evaluation.
- Natural selection.
- Manual breeding.
- Automatic selection.

Deliverable:

A complete evolutionary cycle.

## Phase 4 — Introduce Environments

Goal: Make the world influence evolutionary outcomes.

Implement:

- Flat terrain.
- Stairs.
- Water simulation.
- Environmental switching.
- Environment-specific fitness evaluation.

Deliverable:

The same population can be evaluated in different environmental conditions.

## Phase 5 — Build the Fossil Museum

Goal: Preserve evolutionary history.

Implement:

- Champion tracking.
- Fossil collection.
- Genome snapshots.
- Evolutionary timeline.
- Creature comparison.
- Ancestry visualization.

Deliverable:

A persistent record of evolutionary development.

## Phase 6 — Build the Learning System

Goal: Teach genetics through simulation.

Implement:

- Contextual learning cards.
- Genetic concept explanations.
- Visual demonstrations.
- Biological examples.
- Interactive explanations.

Deliverable:

Users understand the science behind the changes they observe.

## Phase 7 — Polish the Experience

Goal: Make the application feel like a finished product.

Implement:

- Responsive interface.
- Smooth camera movement.
- Visual effects.
- Simulation controls.
- Persistent storage.
- Performance optimization.
- First-time experience.

---

# 18. Scientific Accuracy and Important Distinctions

Bestiary is an educational artificial-life model, not a complete representation of biological evolution.

Several distinctions must remain clear.

### Evolution is population-level

An individual creature does not evolve during its lifetime.

Heritable characteristics become more or less common across generations.

### Mutation is not goal-oriented

Mutations do not appear because a creature needs a particular ability.

They introduce variation independently of whether that variation is beneficial.

### Selection is environmental

A characteristic is advantageous only relative to particular environmental conditions.

Long limbs might be useful in one environment and disadvantageous in another.

### Fitness is contextual

A creature's fitness is determined by the simulation's reproductive or survival criteria.

It does not represent a universal biological measure of superiority.

### Evolution has no predetermined destination

There is no perfect creature that every population must eventually produce.

Evolution explores possibilities under particular environmental conditions and constraints.

These distinctions should be incorporated into the learning cards.

---

# 19. What Bestiary Must NOT Become

Avoid these implementation shortcuts:

- Do not use predefined walking animations.
- Do not assign movement scripts to individual creatures.
- Do not manually draw creature silhouettes and pretend they are evolving.
- Do not generate random offspring without genetic inheritance.
- Do not make mutations purely cosmetic.
- Do not reward movement without considering direction and environmental objectives.
- Do not make every generation automatically better than the previous one.
- Do not present simulation outcomes as scientifically guaranteed biological predictions.
- Do not hide the genetic representation from the user.
- Do not make the educational cards disconnected textbook paragraphs.

Most importantly:

**Do not turn Bestiary into a conventional genetic algorithm dashboard.**

The physical creatures are the experience.

The genetic algorithm is not the product.

The user should be able to watch a physical organism struggle, reproduce, and gradually develop more effective movement.

---

# 20. Definition of Done

Bestiary is considered functionally complete when:

- Creatures are generated from valid genetic blueprints.
- Every creature has a physically simulated body.
- Muscles produce movement through physical constraints.
- Creatures interact with food.
- Fitness is calculated from actual simulation outcomes.
- Two selected parents can produce offspring.
- Offspring inherit genetic information.
- Mutation produces observable variation.
- Multiple generations can evolve.
- Users can switch between flat terrain, stairs, and water.
- Different environmental conditions produce different selection pressures.
- Champions are preserved in a fossil collection.
- Historical generations can be inspected.
- Genetic concepts are explained through contextual learning cards.
- The simulation can be paused, resumed, accelerated, and reset.
- Important simulation data persists between sessions.

---

# 21. The Bigger Picture

Bestiary explores a fascinating idea:

Nature does not need to know what a successful creature looks like in advance.

It does not need an engineer to design every limb, prescribe every movement, or specify every successful strategy.

It needs heritable variation, reproduction, environmental interaction, and differences in reproductive success.

Over time, surprisingly sophisticated structures and behaviors can emerge from comparatively simple processes.

This is one of the most beautiful ideas in biology and computational science.

Bestiary makes that idea something you can see, manipulate, and experiment with.

You are not designing the champion.

You are designing the conditions under which champions can emerge.

---

**Bestiary**

*An artificial-life laboratory.*

*Where physics gives creatures a body, genetics gives them variation, and evolution writes their history.*

---

# Appendix: Running the implementation

The app described above is implemented in this repository (React + TypeScript + Vite, custom Verlet physics, Canvas rendering, Zustand museum store).

```bash
npm install
npm run dev        # development server (default http://localhost:5173)
npm test           # Vitest: physics, genetics, evolution loop
npm run typecheck
npm run build      # production build into dist/
```

Implemented:

- Verlet particles, distance/brace constraints, oscillating muscle constraints, ground collision with friction, fixed-timestep loop decoupled from rendering (1×/2×/5×/10×, pause, reset).
- Genome-directed procedural anatomy (limb count/lengths, segments, symmetry, muscle frequency/amplitude/strength, phase spread, sensor & ground-response behavioural genes) — no walking animations or movement scripts.
- Crossover, parameter/structural/regulatory mutation with recorded mutation history, genetic distance & diversity tracking.
- Manual pair, top-3 elites, and fitness-lottery selection; 25-second generations with weighted fitness (signed progress, food, survival, stability, energy penalty — raw backward/jittery movement is not rewarded).
- Flat, Stairs, and Water (buoyancy + drag approximation) environments, switchable mid-generation.
- Energy economy and food respawn (with regrowth cooldown).
- Fossil shelf (generation champion, longest surviving, fastest food collector, most genetically distinct, most unusual morphology), two-specimen comparison, and an evolution timeline (best/average fitness, diversity, limbs, efficiency, survival).
- Ten contextual learning cards (inheritance, mutation, selection, drift, crossover, phenotype/genotype, selection pressure, adaptation, diversity, convergent evolution) that react to events in the simulation.
- Fossils, timeline, generation, and settings persist in `localStorage`.
